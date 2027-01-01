import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';

import createApp from '../app.js';
import User from '../models/User.js';
import Event from '../models/Event.js';
import EventRegistration from '../models/EventRegistration.js';
import { seedAdminAccount } from '../scripts/seedAdmin.js';
import { verifyToken } from '../utils/token.js';

let mongod;
let server;
let baseUrl;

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

const sampleEvent = (overrides = {}) => ({
  title: 'Session Security Workshop',
  description: 'Verifies role-based admin event management.',
  category: 'Workshop',
  venue: 'Main Seminar Hall',
  eventDate: futureIso(10),
  startTime: '10:00',
  endTime: '12:00',
  registrationDeadline: futureIso(7),
  maxParticipants: 40,
  organizer: 'Campus Admin',
  status: 'Upcoming',
  ...overrides,
});

describe('CampusConnect — Admin/Student Auth & Session Consistency', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'auth_session_test_secret_minimum_32_characters';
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
      name: 'Portal Admin',
      email: 'admin@campus.edu',
      password: 'AdminPassword123!',
      manageConnection: false,
    });

    await jsonRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Portal Student',
        email: 'student@campus.edu',
        password: 'StudentPassword123!',
        role: 'admin', // Attempted escalation must be ignored
      },
    });
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('issues role="admin" JWT for admin login and role="student" JWT for student login', async () => {
    const adminLogin = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@campus.edu', password: 'AdminPassword123!', role: 'student' },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, 'admin');
    const adminPayload = verifyToken(adminLogin.data.token);
    assert.equal(adminPayload.role, 'admin');

    const studentLogin = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'student@campus.edu', password: 'StudentPassword123!', role: 'admin' },
    });
    assert.equal(studentLogin.status, 200);
    assert.equal(studentLogin.data.user.role, 'student');
    const studentPayload = verifyToken(studentLogin.data.token);
    assert.equal(studentPayload.role, 'student');
  });

  it('allows admin to create, update, and delete events while rejecting student tokens with 403', async () => {
    const adminLogin = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@campus.edu', password: 'AdminPassword123!' },
    });
    const studentLogin = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'student@campus.edu', password: 'StudentPassword123!' },
    });
    const adminToken = adminLogin.data.token;
    const studentToken = studentLogin.data.token;

    // Student cannot create
    const sCreate = await jsonRequest('/api/events', {
      method: 'POST',
      token: studentToken,
      body: sampleEvent(),
    });
    assert.equal(sCreate.status, 403);

    // Admin creates
    const aCreate = await jsonRequest('/api/events', {
      method: 'POST',
      token: adminToken,
      body: sampleEvent(),
    });
    assert.equal(aCreate.status, 201);
    const eventId = aCreate.data.event._id;

    // Student cannot update or delete (reproduces the exact 403 failure signature)
    const sUpdate = await jsonRequest(`/api/events/${eventId}`, {
      method: 'PUT',
      token: studentToken,
      body: { title: 'Unauthorized Edit' },
    });
    assert.equal(sUpdate.status, 403);

    const sDelete = await jsonRequest(`/api/events/${eventId}`, {
      method: 'DELETE',
      token: studentToken,
    });
    assert.equal(sDelete.status, 403);
    assert.match(sDelete.data.message, /insufficient permissions/i);

    // Admin updates and deletes
    const aUpdate = await jsonRequest(`/api/events/${eventId}`, {
      method: 'PUT',
      token: adminToken,
      body: { title: 'Updated Workshop Title' },
    });
    assert.equal(aUpdate.status, 200);
    assert.equal(aUpdate.data.event.title, 'Updated Workshop Title');

    const aDelete = await jsonRequest(`/api/events/${eventId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(aDelete.status, 200);
  });

  it('switches accounts cleanly without reusing previous token and rejects stale role claims', async () => {
    // 1. Login as student
    const studentLogin = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'student@campus.edu', password: 'StudentPassword123!' },
    });
    assert.equal(verifyToken(studentLogin.data.token).role, 'student');

    // 2. Logout and login as admin
    await jsonRequest('/api/auth/logout', { method: 'POST', token: studentLogin.data.token });
    const adminLogin = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@campus.edu', password: 'AdminPassword123!' },
    });
    assert.notEqual(adminLogin.data.token, studentLogin.data.token);
    assert.equal(verifyToken(adminLogin.data.token).role, 'admin');

    // 3. Stale JWT whose role claim no longer matches DB role must be rejected with 401
    const studentDb = await User.findOne({ email: 'student@campus.edu' }).lean();
    const forgedStaleRoleJwt = jwt.sign(
      { sub: studentDb._id.toString(), role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    const staleRes = await jsonRequest('/api/auth/me', { token: forgedStaleRoleJwt });
    assert.equal(staleRes.status, 401);
    assert.match(staleRes.data.message, /role has changed/i);
  });

  it('restores the exact admin session on refresh and preserves role across multiple requests', async () => {
    const adminLogin = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@campus.edu', password: 'AdminPassword123!' },
    });
    const adminToken = adminLogin.data.token;

    // Simulate page refresh calling /api/auth/me followed by multiple admin API requests
    const [meRes, accessRes, statsRes, eventsRes] = await Promise.all([
      jsonRequest('/api/auth/me', { token: adminToken }),
      jsonRequest('/api/admin/access-check', { token: adminToken }),
      jsonRequest('/api/admin/stats', { token: adminToken }),
      jsonRequest('/api/events', { token: adminToken }),
    ]);

    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.user.role, 'admin');
    assert.equal(meRes.data.user.email, 'admin@campus.edu');

    assert.equal(accessRes.status, 200);
    assert.equal(accessRes.data.user.role, 'admin');

    assert.equal(statsRes.status, 200);
    assert.equal(eventsRes.status, 200);
  });
});
