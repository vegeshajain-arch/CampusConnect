import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import createApp from '../app.js';
import User from '../models/User.js';
import Event from '../models/Event.js';
import EventRegistration from '../models/EventRegistration.js';
import { seedAdminAccount } from '../scripts/seedAdmin.js';
import { detectImageSignature } from '../middleware/uploadMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateEnvironment } from '../utils/validateEnv.js';
import { errorHandler } from '../middleware/errorMiddleware.js';
import { startExpiryCheckJob, stopExpiryCheckJob } from '../services/expiryService.js';

let mongod;
let server;
let baseUrl;
let adminToken;

const futureIso = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const jsonRequest = async (path, { method = 'GET', body, token } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

  const data = await response.json();
  return { status: response.status, data, headers: response.headers };
};

const createStudentAndToken = async (idx) => {
  const res = await jsonRequest('/api/auth/register', {
    method: 'POST',
    body: {
      name: `Race Student ${idx}`,
      email: `race${idx}@college.edu`,
      password: 'Password123!',
    },
  });
  assert.equal(res.status, 201);
  return res.data.token;
};

describe('CampusConnect Phase 7 — Concurrency, Security & Deployment Hardening', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'phase7_test_jwt_secret_minimum_32_characters';
    process.env.JWT_EXPIRES_IN = '1h';

    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());

    await User.syncIndexes();
    await Event.syncIndexes();
    await EventRegistration.syncIndexes();

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Event.deleteMany({});
    await EventRegistration.deleteMany({});

    await seedAdminAccount({
      name: 'Hardening Admin',
      email: 'hardening@college.edu',
      password: 'AdminPassword123!',
      manageConnection: false,
    });

    const loginRes = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'hardening@college.edu', password: 'AdminPassword123!' },
    });
    adminToken = loginRes.data.token;
  });

  after(async () => {
    stopExpiryCheckJob();
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('prevents overbooking when 5 students simultaneously race for the last seat', async () => {
    const tokens = await Promise.all([1, 2, 3, 4, 5].map((i) => createStudentAndToken(i)));

    const created = await jsonRequest('/api/events', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Last Seat Workshop',
        description: 'Concurrency test event.',
        category: 'Workshop',
        venue: 'Lab 101',
        eventDate: futureIso(10),
        startTime: '10:00',
        endTime: '12:00',
        registrationDeadline: futureIso(7),
        maxParticipants: 1,
        organizer: 'CS Dept',
      },
    });
    assert.equal(created.status, 201);
    const eventId = created.data.event._id;

    const results = await Promise.all(
      tokens.map((token) =>
        jsonRequest(`/api/events/${eventId}/register`, { method: 'POST', token })
      )
    );

    const successes = results.filter((r) => r.status === 201);
    const failures = results.filter((r) => r.status === 400);

    assert.equal(successes.length, 1, 'Exactly one student should win the last seat');
    assert.equal(failures.length, 4, 'Four students should be cleanly rejected as full');

    const dbEvent = await Event.findById(eventId).lean();
    assert.equal(dbEvent.registeredCount, 1);

    const activeRegs = await EventRegistration.countDocuments({
      event: eventId,
      registrationStatus: 'Registered',
    });
    assert.equal(activeRegs, 1);
  });

  it('prevents duplicate registration and double seat release on simultaneous student requests', async () => {
    const tokenA = await createStudentAndToken(10);
    const tokenB = await createStudentAndToken(11);

    const created = await jsonRequest('/api/events', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Double Click Test Event',
        description: 'Tests idempotent concurrent requests.',
        category: 'Seminar',
        venue: 'Auditorium',
        eventDate: futureIso(10),
        startTime: '14:00',
        endTime: '16:00',
        registrationDeadline: futureIso(7),
        maxParticipants: 2,
        organizer: 'Dean Office',
      },
    });
    const eventId = created.data.event._id;

    // Simultaneous double registration by the same student
    const dupResults = await Promise.all([
      jsonRequest(`/api/events/${eventId}/register`, { method: 'POST', token: tokenA }),
      jsonRequest(`/api/events/${eventId}/register`, { method: 'POST', token: tokenA }),
    ]);
    assert.equal(dupResults.filter((r) => r.status === 201).length, 1);
    assert.equal(dupResults.filter((r) => r.status === 409).length, 1);

    const afterDup = await Event.findById(eventId).lean();
    assert.equal(afterDup.registeredCount, 1);

    // Simultaneous double cancellation by the same student
    const cancelResults = await Promise.all([
      jsonRequest(`/api/events/${eventId}/register`, { method: 'DELETE', token: tokenA }),
      jsonRequest(`/api/events/${eventId}/register`, { method: 'DELETE', token: tokenA }),
    ]);
    assert.equal(cancelResults.filter((r) => r.status === 200).length, 1);
    assert.equal(cancelResults.filter((r) => r.status === 404).length, 1);

    const afterCancel = await Event.findById(eventId).lean();
    assert.equal(afterCancel.registeredCount, 0);

    // Seat is cleanly released so Student B can register
    const regB = await jsonRequest(`/api/events/${eventId}/register`, {
      method: 'POST',
      token: tokenB,
    });
    assert.equal(regB.status, 201);
    assert.equal(regB.data.registeredCount, 1);
  });

  it('validates actual image magic bytes and rejects spoofed files', async () => {
    // Valid signatures
    assert.equal(
      detectImageSignature(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])),
      'image/jpeg'
    );
    assert.equal(
      detectImageSignature(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])),
      'image/png'
    );
    const webpBuf = Buffer.alloc(16);
    webpBuf.write('RIFF', 0, 'ascii');
    webpBuf.write('WEBP', 8, 'ascii');
    assert.equal(detectImageSignature(webpBuf), 'image/webp');

    // Spoofed file
    assert.equal(detectImageSignature(Buffer.from('<script>alert(1)</script>')), null);

    // Reject spoofed multipart upload via HTTP endpoint
    const form = new FormData();
    const fakePng = new Blob(['<script>alert(1)</script>'], { type: 'image/png' });
    form.append('image', fakePng, 'spoofed.png');

    const res = await fetch(`${baseUrl}/api/events/upload-image`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: form,
    });
    const body = await res.json();
    assert.equal(res.status, 400);
    assert.match(body.message, /signature/i);
  });

  it('never deletes Cloudinary images still referenced by another event', async () => {
    await jsonRequest('/api/events', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Shared Image Event',
        description: 'References shared publicId.',
        category: 'Workshop',
        venue: 'Hall A',
        eventDate: futureIso(8),
        startTime: '09:00',
        endTime: '11:00',
        registrationDeadline: futureIso(5),
        maxParticipants: 20,
        organizer: 'Tech Club',
        image: 'https://res.cloudinary.com/demo/image/upload/v1/shared.png',
        imagePublicId: 'campusconnect/events/shared_img',
      },
    });

    const cleanupRes = await jsonRequest('/api/events/upload-image', {
      method: 'DELETE',
      token: adminToken,
      body: { publicId: 'campusconnect/events/shared_img' },
    });

    assert.equal(cleanupRes.status, 200);
    assert.equal(cleanupRes.data.deleted, false);
    assert.equal(cleanupRes.data.skipped, true);
    assert.equal(cleanupRes.data.reason, 'still_referenced');
  });

  it('enforces baseline security headers, rate limiting, and hides stacks in production', async () => {
    const health = await jsonRequest('/api/health');
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('x-frame-options'), 'DENY');
    assert.equal(health.headers.get('x-powered-by'), null);

    // Rate limiter test (force active even when NODE_ENV=test)
    const limiter = createRateLimiter({ windowMs: 10000, max: 2, skipInTest: false });
    const makeRes = () => ({
      headers: {},
      statusCode: 200,
      setHeader(k, v) {
        this.headers[k] = v;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
    });

    const req = { ip: '203.0.113.10' };
    let lastErr = null;
    for (let i = 0; i < 3; i += 1) {
      lastErr = null;
      limiter(req, makeRes(), (err) => {
        lastErr = err || null;
      });
    }
    assert.ok(lastErr, 'Third request must trigger rate limit error');

    // Production error sanitization
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    let capturedJson = null;
    const mockRes = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        capturedJson = payload;
      },
    };
    errorHandler(new Error('Sensitive DB password leaked'), {}, mockRes, () => {});
    process.env.NODE_ENV = prevEnv;

    assert.equal(mockRes.statusCode, 500);
    assert.equal(capturedJson.stack, undefined);
    assert.ok(!capturedJson.message.includes('Sensitive DB'));
  });

  it('validates env safely without exposing secrets and guards duplicate expiry scheduler', () => {
    const prevUri = process.env.MONGODB_URI;
    const prevSecret = process.env.JWT_SECRET;
    process.env.MONGODB_URI = '';
    process.env.JWT_SECRET = 'short';

    const check = validateEnvironment();
    assert.equal(check.warnings.length >= 2 || check.errors.length >= 2, true);
    const combined = [...check.warnings, ...check.errors].join(' ');
    assert.ok(!combined.includes('short'), 'Must never echo secret value');

    process.env.MONGODB_URI = prevUri;
    process.env.JWT_SECRET = prevSecret;

    const timer1 = startExpiryCheckJob(60 * 60 * 1000);
    const timer2 = startExpiryCheckJob(60 * 60 * 1000);
    assert.equal(timer1, timer2, 'Duplicate scheduler registration must return same handle');
    stopExpiryCheckJob();
  });
});
