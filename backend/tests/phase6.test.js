import { describe, it, before, after, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import createApp from '../app.js';
import User from '../models/User.js';
import Opportunity from '../models/Opportunity.js';
import Event from '../models/Event.js';
import SyncLog from '../models/SyncLog.js';
import { seedAdminAccount } from '../scripts/seedAdmin.js';
import { runProviderSync } from '../services/syncService.js';
import { uploadEventImage, signCloudinaryParams } from '../services/cloudinaryService.js';

let mongod;
let server;
let baseUrl;
let adminToken;
let studentToken;
let originalFetch;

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
  return { status: response.status, data };
};

describe('CampusConnect Phase 6 — Year of Study, Image Upload, Admin Students & Sync Preservation', () => {
  before(async () => {
    originalFetch = globalThis.fetch;
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'phase6_test_jwt_secret_minimum_32_characters';
    process.env.JWT_EXPIRES_IN = '1h';

    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await User.syncIndexes();
    await Opportunity.syncIndexes();
    await Event.syncIndexes();
    await SyncLog.syncIndexes();

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  beforeEach(async () => {
    globalThis.fetch = originalFetch;
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;
    delete process.env.BRABBLE_API_KEY;

    await User.deleteMany({});
    await Opportunity.deleteMany({});
    await Event.deleteMany({});
    await SyncLog.deleteMany({});

    await seedAdminAccount({
      name: 'Campus Admin',
      email: 'admin@college.edu',
      password: 'AdminPassword123!',
      manageConnection: false,
    });

    const adminLogin = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@college.edu', password: 'AdminPassword123!' },
    });
    adminToken = adminLogin.data.token;

    const studentReg = await jsonRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Ananya Verma',
        email: 'ananya@college.edu',
        password: 'Password123!',
        college: 'Demo Institute of Technology',
        course: 'B.Tech',
        branch: 'CSE',
        graduationYear: 2028,
        currentYearOfStudy: '2nd Year',
      },
    });
    studentToken = studentReg.data.token;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  after(async () => {
    globalThis.fetch = originalFetch;
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('stores currentYearOfStudy separately from graduationYear and validates enum values', async () => {
    const me = await jsonRequest('/api/auth/me', { token: studentToken });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.currentYearOfStudy, '2nd Year');
    assert.equal(me.data.user.graduationYear, 2028);

    // Reject invalid year
    const bad = await jsonRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Bad Year',
        email: 'bad@college.edu',
        password: 'Password123!',
        currentYearOfStudy: '5th Year',
      },
    });
    assert.equal(bad.status, 400);

    // Existing account without currentYearOfStudy continues working
    const legacy = await jsonRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Legacy Student',
        email: 'legacy@college.edu',
        password: 'Password123!',
        graduationYear: 2026,
      },
    });
    assert.equal(legacy.status, 201);
    assert.equal(legacy.data.user.currentYearOfStudy, '');
    assert.equal(legacy.data.user.graduationYear, 2026);

    // Updating currentYearOfStudy keeps graduationYear unchanged
    const upd = await jsonRequest('/api/auth/profile', {
      method: 'PUT',
      token: studentToken,
      body: { currentYearOfStudy: '3rd Year' },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.user.currentYearOfStudy, '3rd Year');
    assert.equal(upd.data.user.graduationYear, 2028);
  });

  it('exposes admin-only student directory with yearOfStudy filtering and breakdown', async () => {
    await jsonRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Rohan Mehta',
        email: 'rohan@college.edu',
        password: 'Password123!',
        currentYearOfStudy: '4th Year',
        graduationYear: 2026,
      },
    });

    const studentForbidden = await jsonRequest('/api/admin/students', { token: studentToken });
    assert.equal(studentForbidden.status, 403);

    const allStudents = await jsonRequest('/api/admin/students', { token: adminToken });
    assert.equal(allStudents.status, 200);
    assert.equal(allStudents.data.pagination.total, 2);

    const filtered = await jsonRequest(
      `/api/admin/students?yearOfStudy=${encodeURIComponent('2nd Year')}`,
      { token: adminToken }
    );
    assert.equal(filtered.status, 200);
    assert.equal(filtered.data.students.length, 1);
    assert.equal(filtered.data.students[0].email, 'ananya@college.edu');
    assert.equal(filtered.data.students[0].graduationYear, 2028);
  });

  it('supports Cloudinary upload signing, validation, and protects upload endpoints', async () => {
    const sig1 = signCloudinaryParams({ timestamp: 1700000000, folder: 'campusconnect/events' }, 'secret');
    assert.equal(typeof sig1, 'string');
    assert.equal(sig1.length, 40);

    // Status route is admin-only
    const studentStatus = await jsonRequest('/api/events/upload-status', { token: studentToken });
    assert.equal(studentStatus.status, 403);

    const adminStatus = await jsonRequest('/api/events/upload-status', { token: adminToken });
    assert.equal(adminStatus.status, 200);
    assert.equal(adminStatus.data.configured, false);

    // Unconfigured upload returns 503 cleanly
    await assert.rejects(
      () => uploadEventImage(Buffer.from('fake-img'), { mimetype: 'image/png', originalname: 'test.png' }),
      (err) => err.statusCode === 503
    );

    // Mocked Cloudinary SDK upload_stream succeeds
    process.env.CLOUDINARY_CLOUD_NAME = 'demo-cloud';
    process.env.CLOUDINARY_API_KEY = '123456';
    process.env.CLOUDINARY_API_SECRET = 'test-secret';

    const mockUploader = {
      upload_stream: (_options, callback) => ({
        end: () =>
          callback(null, {
            secure_url:
              'https://res.cloudinary.com/demo-cloud/image/upload/v1/campusconnect/events/ws.png',
            public_id: 'campusconnect/events/ws',
            format: 'png',
            width: 1200,
            height: 675,
            bytes: 4096,
          }),
      }),
    };

    const uploaded = await uploadEventImage(
      Buffer.from('fake-img'),
      { mimetype: 'image/png', originalname: 'workshop.png' },
      { uploaderImpl: mockUploader }
    );

    assert.equal(
      uploaded.image,
      'https://res.cloudinary.com/demo-cloud/image/upload/v1/campusconnect/events/ws.png'
    );
    assert.equal(uploaded.imagePublicId, 'campusconnect/events/ws');
    assert.equal(uploaded.imageMeta.format, 'png');
  });

  it('includes upcoming campus workshops in student dashboard stats without duplicating Opportunities', async () => {
    await jsonRequest('/api/events', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Docker & Cloud Lab',
        description: 'Hands-on campus workshop.',
        category: 'Workshop',
        venue: 'CS Lab 3',
        eventDate: futureIso(10),
        startTime: '10:00',
        endTime: '13:00',
        registrationDeadline: futureIso(7),
        maxParticipants: 60,
        organizer: 'Campus Cloud Club',
      },
    });

    // Should NOT create an Opportunity document
    const oppCount = await Opportunity.countDocuments({});
    assert.equal(oppCount, 0);

    const dash = await jsonRequest('/api/opportunities/dashboard/student', { token: studentToken });
    assert.equal(dash.status, 200);
    assert.equal(dash.data.stats.campusWorkshopsCount, 1);
    const workshopCat = dash.data.categories.find((c) => c.category === 'Workshops');
    assert.equal(workshopCat.count, 1);
    assert.equal(workshopCat.campusEventCount, 1);
    assert.equal(workshopCat.opportunityCount, 0);
  });

  it('preserves admin customizations on Brabble-synced opportunities during re-sync', async () => {
    process.env.BRABBLE_API_KEY = 'brbl_test_dummy_key_0000';

    const mockFetch = async (url) => ({
      ok: true,
      status: 200,
      headers: new Headers({ 'x-ratelimit-limit': '1000', 'x-ratelimit-remaining': '990' }),
      json: async () => ({
        listings: url.includes('hub=hackathons')
          ? [
              {
                id: 'brb-keep-1',
                title: 'Original Brabble Title',
                organiser: 'Brabble Org',
                type: 'HACKATHON',
                url: 'https://brabble.ai/s/brb-keep-1',
                deadline: futureIso(20),
                mode: 'ONLINE',
                prize: { label: '₹10,000' },
              },
            ]
          : [],
      }),
    });

    const first = await runProviderSync('brabble', { fetchImpl: mockFetch });
    assert.equal(first.insertedCount, 1);

    const opp = await Opportunity.findOne({ sourceName: 'Brabble', externalId: 'brb-keep-1' });
    assert.ok(opp);

    // Admin customizes the title and stipend
    const editRes = await jsonRequest(`/api/opportunities/${opp._id}`, {
      method: 'PUT',
      token: adminToken,
      body: { title: 'Featured Campus AI Hackathon', stipendOrPrize: '₹15,000 + Certificates' },
    });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.data.opportunity.isManuallyEdited, true);

    // Re-sync must NOT overwrite the admin-edited title or stipend
    const second = await runProviderSync('brabble', { fetchImpl: mockFetch });
    assert.equal(second.skippedDuplicates, 1);
    assert.equal(second.updatedCount, 0);

    const reloaded = await Opportunity.findById(opp._id);
    assert.equal(reloaded.title, 'Featured Campus AI Hackathon');
    assert.equal(reloaded.stipendOrPrize, '₹15,000 + Certificates');
  });
});
