import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import createApp from '../app.js';
import User from '../models/User.js';
import Opportunity from '../models/Opportunity.js';
import Bookmark from '../models/Bookmark.js';
import { seedAdminAccount } from '../scripts/seedAdmin.js';

let mongod;
let server;
let baseUrl;

const jsonRequest = async (path, { method = 'GET', body, token } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

  const data = await response.json();
  return { status: response.status, data };
};

describe('CampusConnect Phase 2 — Auth, Models, Seed & Route Protection', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test_only_jwt_secret_key_minimum_32_chars';
    process.env.JWT_EXPIRES_IN = '1h';

    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    await mongoose.connect(uri);

    await User.syncIndexes();
    await Opportunity.syncIndexes();
    await Bookmark.syncIndexes();

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Opportunity.deleteMany({});
    await Bookmark.deleteMany({});
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (mongod) {
      await mongod.stop();
    }
  });

  it('connects to MongoDB and exposes healthy DB status via /api/health', async () => {
    const { status, data } = await jsonRequest('/api/health');
    assert.equal(status, 200);
    assert.equal(data.success, true);
    assert.equal(data.database, 'connected');
  });

  it('registers a student, hashes password, and ignores any attempted role=admin', async () => {
    const { status, data } = await jsonRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Aarav Sharma',
        email: 'AARAV@college.edu',
        password: 'StrongPassword123!',
        role: 'admin', // Must be ignored!
        college: 'NIT Surathkal',
        course: 'B.Tech',
        branch: 'Computer Science',
        graduationYear: 2027,
        interests: ['Web Development', 'Hackathons'],
      },
    });

    assert.equal(status, 201);
    assert.equal(data.success, true);
    assert.ok(data.token);
    assert.equal(data.user.email, 'aarav@college.edu');
    assert.equal(data.user.role, 'student');
    assert.equal(data.user.password, undefined);

    const dbUser = await User.findOne({ email: 'aarav@college.edu' }).select('+password');
    assert.ok(dbUser.password);
    assert.notEqual(dbUser.password, 'StrongPassword123!');
    assert.ok(dbUser.password.startsWith('$2'));
  });

  it('rejects duplicate student email registration with 409', async () => {
    const payload = {
      name: 'Priya Patel',
      email: 'priya@college.edu',
      password: 'Password1234!',
    };

    const first = await jsonRequest('/api/auth/register', { method: 'POST', body: payload });
    assert.equal(first.status, 201);

    const second = await jsonRequest('/api/auth/register', { method: 'POST', body: payload });
    assert.equal(second.status, 409);
    assert.equal(second.data.success, false);
  });

  it('logs in with valid credentials and rejects invalid password', async () => {
    await jsonRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Kiran Rao',
        email: 'kiran@college.edu',
        password: 'CorrectPassword99',
      },
    });

    const badLogin = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'kiran@college.edu', password: 'WrongPassword00' },
    });
    assert.equal(badLogin.status, 401);
    assert.equal(badLogin.data.success, false);

    const goodLogin = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'kiran@college.edu', password: 'CorrectPassword99' },
    });
    assert.equal(goodLogin.status, 200);
    assert.equal(goodLogin.data.success, true);
    assert.ok(goodLogin.data.token);
    assert.equal(goodLogin.data.user.password, undefined);
  });

  it('protects /api/auth/me and /api/auth/profile and blocks role escalation', async () => {
    const unauthMe = await jsonRequest('/api/auth/me');
    assert.equal(unauthMe.status, 401);

    const badTokenMe = await jsonRequest('/api/auth/me', { token: 'invalid.jwt.token' });
    assert.equal(badTokenMe.status, 401);

    const reg = await jsonRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Meera Nair',
        email: 'meera@college.edu',
        password: 'SafePassword123',
      },
    });
    const token = reg.data.token;

    const meRes = await jsonRequest('/api/auth/me', { token });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.user.email, 'meera@college.edu');

    const updateRes = await jsonRequest('/api/auth/profile', {
      method: 'PUT',
      token,
      body: {
        college: 'IIIT Hyderabad',
        course: 'B.Tech',
        branch: 'ECE',
        graduationYear: 2028,
        interests: ['Data Science & AI'],
        role: 'admin', // Must be ignored
      },
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.data.user.college, 'IIIT Hyderabad');
    assert.equal(updateRes.data.user.role, 'student');

    const logoutRes = await jsonRequest('/api/auth/logout', { method: 'POST', token });
    assert.equal(logoutRes.status, 200);
    assert.equal(logoutRes.data.success, true);
  });

  it('enforces admin-only protection and prevents duplicate admin seeding', async () => {
    // Student cannot access admin endpoint
    const studentReg = await jsonRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Student User',
        email: 'student@college.edu',
        password: 'StudentPassword1!',
      },
    });
    const studentAdminCheck = await jsonRequest('/api/admin/access-check', {
      token: studentReg.data.token,
    });
    assert.equal(studentAdminCheck.status, 403);

    // Seed first admin
    const firstSeed = await seedAdminAccount({
      name: 'Campus Admin',
      email: 'admin@campusconnect.edu',
      password: 'AdminStrongPassword1!',
      manageConnection: false,
    });
    assert.equal(firstSeed.created, true);

    // Running seed again must skip duplicate creation
    const secondSeed = await seedAdminAccount({
      name: 'Campus Admin',
      email: 'admin@campusconnect.edu',
      password: 'AdminStrongPassword1!',
      manageConnection: false,
    });
    assert.equal(secondSeed.created, false);
    assert.equal(secondSeed.skipped, true);

    // Admin login succeeds and accesses admin-only endpoint
    const adminLogin = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: {
        email: 'admin@campusconnect.edu',
        password: 'AdminStrongPassword1!',
      },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, 'admin');

    const adminCheck = await jsonRequest('/api/admin/access-check', {
      token: adminLogin.data.token,
    });
    assert.equal(adminCheck.status, 200);
    assert.equal(adminCheck.data.user.role, 'admin');
  });

  it('enforces Opportunity schema URL validation and unique Bookmark constraint', async () => {
    const student = await User.create({
      name: 'Bookmark Tester',
      email: 'bookmark@college.edu',
      password: 'Password1234!',
    });

    await assert.rejects(() =>
      Opportunity.create({
        title: 'Invalid URL Test',
        organisation: 'Test Org',
        description: 'Should fail URL validation',
        category: 'Internships',
        mode: 'Online',
        deadline: new Date(Date.now() + 86400000),
        applicationUrl: 'javascript:alert(1)',
      })
    );

    const opp = await Opportunity.create({
      title: 'Test Internship Schema',
      organisation: 'Example Org',
      description: 'Valid schema test record',
      category: 'Internships',
      mode: 'Online',
      deadline: new Date(Date.now() + 86400000),
      applicationUrl: 'https://example.org/apply',
    });

    await Bookmark.create({ user: student._id, opportunity: opp._id });

    await assert.rejects(
      () => Bookmark.create({ user: student._id, opportunity: opp._id }),
      (err) => err.code === 11000
    );
  });

  it('protects /api/opportunities, /api/events, and /api/announcements', async () => {
    const eventsRes = await jsonRequest('/api/events');
    assert.equal(eventsRes.status, 401);

    const annRes = await jsonRequest('/api/announcements');
    assert.equal(annRes.status, 401);

    const unauthOppRes = await jsonRequest('/api/opportunities');
    assert.equal(unauthOppRes.status, 401);
  });
});
