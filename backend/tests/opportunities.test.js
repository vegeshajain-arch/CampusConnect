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
import { markExpiredOpportunities } from '../services/expiryService.js';

let mongod;
let server;
let baseUrl;
let adminToken;
let studentAToken;
let studentBToken;

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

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

const sampleOpportunity = (overrides = {}) => ({
  title: 'Software Engineering Internship',
  organisation: 'Acme Systems',
  description: 'Work on distributed web applications and APIs with senior mentors.',
  category: 'Internships',
  location: 'Bengaluru',
  mode: 'Hybrid',
  stipendOrPrize: '₹30,000/month',
  deadline: daysFromNow(14),
  applicationUrl: 'https://acme.example.com/careers/swe-intern',
  sourceName: 'CampusConnect Admin',
  ...overrides,
});

describe('CampusConnect Phase 3 — Opportunity Management & Bookmarks', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'phase3_test_jwt_secret_minimum_32_characters';
    process.env.JWT_EXPIRES_IN = '1h';

    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());

    await User.syncIndexes();
    await Opportunity.syncIndexes();
    await Bookmark.syncIndexes();

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Opportunity.deleteMany({});
    await Bookmark.deleteMany({});

    await seedAdminAccount({
      name: 'Admin One',
      email: 'admin@campus.edu',
      password: 'AdminPassword123!',
      manageConnection: false,
    });

    const adminLogin = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@campus.edu', password: 'AdminPassword123!' },
    });
    adminToken = adminLogin.data.token;

    const studentAReg = await jsonRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Student A',
        email: 'studenta@campus.edu',
        password: 'StudentPassword1!',
      },
    });
    studentAToken = studentAReg.data.token;

    const studentBReg = await jsonRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Student B',
        email: 'studentb@campus.edu',
        password: 'StudentPassword1!',
      },
    });
    studentBToken = studentBReg.data.token;
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('allows admin to create, edit, change status, and delete opportunities; blocks students', async () => {
    // Student cannot create
    const forbidden = await jsonRequest('/api/opportunities', {
      method: 'POST',
      token: studentAToken,
      body: sampleOpportunity(),
    });
    assert.equal(forbidden.status, 403);

    // Admin creates
    const created = await jsonRequest('/api/opportunities', {
      method: 'POST',
      token: adminToken,
      body: sampleOpportunity(),
    });
    assert.equal(created.status, 201);
    const id = created.data.opportunity._id;
    assert.equal(created.data.opportunity.status, 'Active');

    // Admin edits
    const updated = await jsonRequest(`/api/opportunities/${id}`, {
      method: 'PUT',
      token: adminToken,
      body: { title: 'Updated SWE Internship', stipendOrPrize: '₹35,000/month' },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.opportunity.title, 'Updated SWE Internship');
    assert.equal(updated.data.opportunity.stipendOrPrize, '₹35,000/month');

    // Admin toggles status to Expired
    const patched = await jsonRequest(`/api/opportunities/${id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'Expired' },
    });
    assert.equal(patched.status, 200);
    assert.equal(patched.data.opportunity.status, 'Expired');

    // Student cannot delete
    const studentDelete = await jsonRequest(`/api/opportunities/${id}`, {
      method: 'DELETE',
      token: studentAToken,
    });
    assert.equal(studentDelete.status, 403);

    // Admin deletes
    const deleted = await jsonRequest(`/api/opportunities/${id}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(deleted.status, 200);

    const afterDelete = await jsonRequest(`/api/opportunities/${id}`, { token: adminToken });
    assert.equal(afterDelete.status, 404);
  });

  it('rejects invalid URLs and duplicate external records while allowing similar manual titles', async () => {
    const badUrl = await jsonRequest('/api/opportunities', {
      method: 'POST',
      token: adminToken,
      body: sampleOpportunity({ applicationUrl: 'ftp://not-http.example.com/apply' }),
    });
    assert.equal(badUrl.status, 400);

    // Two legitimate manual entries with identical/similar titles must succeed
    const manual1 = await jsonRequest('/api/opportunities', {
      method: 'POST',
      token: adminToken,
      body: sampleOpportunity({ title: 'Summer Research Internship' }),
    });
    const manual2 = await jsonRequest('/api/opportunities', {
      method: 'POST',
      token: adminToken,
      body: sampleOpportunity({ title: 'Summer Research Internship' }),
    });
    assert.equal(manual1.status, 201);
    assert.equal(manual2.status, 201);

    // Duplicate external record (same sourceName + externalId) must fail with 409
    const ext1 = await jsonRequest('/api/opportunities', {
      method: 'POST',
      token: adminToken,
      body: sampleOpportunity({
        title: 'HackSprint 2027',
        category: 'Hackathons',
        sourceName: 'ExternalFeed',
        externalId: 'hack-2027-001',
      }),
    });
    assert.equal(ext1.status, 201);

    const extDup = await jsonRequest('/api/opportunities', {
      method: 'POST',
      token: adminToken,
      body: sampleOpportunity({
        title: 'HackSprint 2027 Duplicate',
        category: 'Hackathons',
        sourceName: 'ExternalFeed',
        externalId: 'hack-2027-001',
      }),
    });
    assert.equal(extDup.status, 409);
  });

  it('supports search, category/location/mode filtering, sorting, and pagination', async () => {
    await jsonRequest('/api/opportunities', {
      method: 'POST',
      token: adminToken,
      body: sampleOpportunity({
        title: 'AI Build Hackathon',
        organisation: 'DeepCompute',
        category: 'Hackathons',
        location: 'Remote',
        mode: 'Online',
        deadline: daysFromNow(5),
      }),
    });
    await jsonRequest('/api/opportunities', {
      method: 'POST',
      token: adminToken,
      body: sampleOpportunity({
        title: 'Backend Engineering Intern',
        organisation: 'NovaTech',
        category: 'Internships',
        location: 'Hyderabad',
        mode: 'Offline',
        deadline: daysFromNow(20),
      }),
    });
    await jsonRequest('/api/opportunities', {
      method: 'POST',
      token: adminToken,
      body: sampleOpportunity({
        title: 'Merit Fellowship Scholarship',
        organisation: 'EduTrust',
        category: 'Scholarships',
        location: 'Mumbai',
        mode: 'Online',
        deadline: daysFromNow(10),
      }),
    });

    // Search by organisation
    const searchRes = await jsonRequest('/api/opportunities?search=NovaTech', {
      token: studentAToken,
    });
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.opportunities.length, 1);
    assert.equal(searchRes.data.opportunities[0].title, 'Backend Engineering Intern');

    // Filter by category + mode
    const filterRes = await jsonRequest('/api/opportunities?category=Hackathons&mode=Online', {
      token: studentAToken,
    });
    assert.equal(filterRes.data.opportunities.length, 1);
    assert.equal(filterRes.data.opportunities[0].organisation, 'DeepCompute');

    // Filter by location
    const locRes = await jsonRequest('/api/opportunities?location=Mumbai', {
      token: studentAToken,
    });
    assert.equal(locRes.data.opportunities.length, 1);
    assert.equal(locRes.data.opportunities[0].category, 'Scholarships');

    // Sort by deadline ascending
    const sortRes = await jsonRequest('/api/opportunities?sort=deadline', {
      token: studentAToken,
    });
    assert.equal(sortRes.data.opportunities[0].title, 'AI Build Hackathon');
    assert.equal(sortRes.data.opportunities[2].title, 'Backend Engineering Intern');

    // Pagination (limit 2)
    const page1 = await jsonRequest('/api/opportunities?page=1&limit=2', { token: studentAToken });
    assert.equal(page1.data.opportunities.length, 2);
    assert.equal(page1.data.pagination.total, 3);
    assert.equal(page1.data.pagination.totalPages, 2);
    assert.equal(page1.data.pagination.hasNextPage, true);

    const page2 = await jsonRequest('/api/opportunities?page=2&limit=2', { token: studentAToken });
    assert.equal(page2.data.opportunities.length, 1);
    assert.equal(page2.data.pagination.hasNextPage, false);
  });

  it('excludes expired opportunities from active listings while preserving them for detail/admin views', async () => {
    const active = await jsonRequest('/api/opportunities', {
      method: 'POST',
      token: adminToken,
      body: sampleOpportunity({ title: 'Active Listing', deadline: daysFromNow(12) }),
    });
    assert.equal(active.status, 201);

    // Insert an expired opportunity directly (past deadline)
    const expiredDoc = await Opportunity.create(
      sampleOpportunity({
        title: 'Past Hackathon 2025',
        deadline: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        status: 'Active',
      })
    );

    const marked = await markExpiredOpportunities();
    assert.equal(marked, 1);

    // Student listing must exclude expired even if status=all is requested
    const studentList = await jsonRequest('/api/opportunities?status=all', {
      token: studentAToken,
    });
    assert.equal(studentList.data.opportunities.length, 1);
    assert.equal(studentList.data.opportunities[0].title, 'Active Listing');

    // Detail page preserves expired record and flags isExpired
    const detail = await jsonRequest(`/api/opportunities/${expiredDoc._id}`, {
      token: studentAToken,
    });
    assert.equal(detail.status, 200);
    assert.equal(detail.data.opportunity.status, 'Expired');
    assert.equal(detail.data.opportunity.isExpired, true);

    // Admin sees both active and expired
    const adminList = await jsonRequest('/api/opportunities?status=all', { token: adminToken });
    assert.equal(adminList.data.pagination.total, 2);
  });

  it('handles student bookmarks, prevents duplicates, enforces ownership, and handles deletes', async () => {
    const oppRes = await jsonRequest('/api/opportunities', {
      method: 'POST',
      token: adminToken,
      body: sampleOpportunity({ title: 'Cloud Workshop', category: 'Workshops' }),
    });
    const oppId = oppRes.data.opportunity._id;

    // Admin cannot bookmark
    const adminBookmark = await jsonRequest(`/api/bookmarks/${oppId}`, {
      method: 'POST',
      token: adminToken,
    });
    assert.equal(adminBookmark.status, 403);

    // Student A bookmarks
    const addA = await jsonRequest(`/api/bookmarks/${oppId}`, {
      method: 'POST',
      token: studentAToken,
    });
    assert.equal(addA.status, 201);

    // Duplicate bookmark rejected
    const dupA = await jsonRequest(`/api/bookmarks/${oppId}`, {
      method: 'POST',
      token: studentAToken,
    });
    assert.equal(dupA.status, 409);

    // Student B cannot see or delete Student A's bookmark
    const listB = await jsonRequest('/api/bookmarks', { token: studentBToken });
    assert.equal(listB.status, 200);
    assert.equal(listB.data.count, 0);

    const deleteB = await jsonRequest(`/api/bookmarks/${oppId}`, {
      method: 'DELETE',
      token: studentBToken,
    });
    assert.equal(deleteB.status, 404);

    // Student A sees bookmark with populated opportunity
    const listA = await jsonRequest('/api/bookmarks', { token: studentAToken });
    assert.equal(listA.data.count, 1);
    assert.equal(listA.data.bookmarks[0].opportunity.title, 'Cloud Workshop');

    // Dashboard stats match real DB records
    const studentDash = await jsonRequest('/api/opportunities/dashboard/student', {
      token: studentAToken,
    });
    assert.equal(studentDash.status, 200);
    assert.equal(studentDash.data.stats.activeOpportunities, 1);
    assert.equal(studentDash.data.stats.bookmarkedCount, 1);

    const adminStats = await jsonRequest('/api/admin/stats', { token: adminToken });
    assert.equal(adminStats.status, 200);
    assert.equal(adminStats.data.stats.totalOpportunities, 1);
    assert.equal(adminStats.data.stats.activeOpportunities, 1);
    assert.equal(adminStats.data.stats.totalStudents, 2);

    // Student A removes bookmark
    const remA = await jsonRequest(`/api/bookmarks/${oppId}`, {
      method: 'DELETE',
      token: studentAToken,
    });
    assert.equal(remA.status, 200);

    const listAAfter = await jsonRequest('/api/bookmarks', { token: studentAToken });
    assert.equal(listAAfter.data.count, 0);
  });
});
