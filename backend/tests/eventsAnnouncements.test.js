import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import createApp from '../app.js';
import User from '../models/User.js';
import Event from '../models/Event.js';
import EventRegistration from '../models/EventRegistration.js';
import Announcement from '../models/Announcement.js';
import { seedAdminAccount } from '../scripts/seedAdmin.js';

let mongod;
let server;
let baseUrl;
let adminToken;
let student1Token;
let student2Token;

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

const sampleEvent = (overrides = {}) => ({
  title: 'Full-Stack Campus Bootcamp',
  description: 'Hands-on workshop covering React, Express, and MongoDB Atlas.',
  category: 'Workshop',
  venue: 'Seminar Hall B',
  eventDate: daysFromNow(10),
  startTime: '10:00',
  endTime: '13:00',
  registrationDeadline: daysFromNow(7),
  maxParticipants: 50,
  organizer: 'Coding Club',
  status: 'Upcoming',
  ...overrides,
});

const sampleAnnouncement = (overrides = {}) => ({
  title: 'Orientation Schedule Released',
  description: 'Please arrive 15 minutes early at the Main Auditorium.',
  category: 'Event',
  priority: 'Important',
  expiryDate: daysFromNow(10),
  ...overrides,
});

describe('CampusConnect Phase 4 — Events, Registrations & Announcements', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'phase4_test_jwt_secret_minimum_32_characters';
    process.env.JWT_EXPIRES_IN = '1h';

    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());

    await User.syncIndexes();
    await Event.syncIndexes();
    await EventRegistration.syncIndexes();
    await Announcement.syncIndexes();

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Event.deleteMany({});
    await EventRegistration.deleteMany({});
    await Announcement.deleteMany({});

    await seedAdminAccount({
      name: 'Event Admin',
      email: 'admin@campus.edu',
      password: 'AdminPassword123!',
      manageConnection: false,
    });

    const adminLogin = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@campus.edu', password: 'AdminPassword123!' },
    });
    adminToken = adminLogin.data.token;

    const s1 = await jsonRequest('/api/auth/register', {
      method: 'POST',
      body: { name: 'Student One', email: 's1@campus.edu', password: 'Password123!' },
    });
    student1Token = s1.data.token;

    const s2 = await jsonRequest('/api/auth/register', {
      method: 'POST',
      body: { name: 'Student Two', email: 's2@campus.edu', password: 'Password123!' },
    });
    student2Token = s2.data.token;
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('supports admin event CRUD and blocks students from managing events', async () => {
    const studentCreate = await jsonRequest('/api/events', {
      method: 'POST',
      token: student1Token,
      body: sampleEvent(),
    });
    assert.equal(studentCreate.status, 403);

    const created = await jsonRequest('/api/events', {
      method: 'POST',
      token: adminToken,
      body: sampleEvent(),
    });
    assert.equal(created.status, 201);
    const id = created.data.event._id;

    // Deadline after eventDate rejected
    const badDates = await jsonRequest('/api/events', {
      method: 'POST',
      token: adminToken,
      body: sampleEvent({
        eventDate: daysFromNow(3),
        registrationDeadline: daysFromNow(6),
      }),
    });
    assert.equal(badDates.status, 400);

    const updated = await jsonRequest(`/api/events/${id}`, {
      method: 'PUT',
      token: adminToken,
      body: { venue: 'Main Auditorium', maxParticipants: 120 },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.event.venue, 'Main Auditorium');
    assert.equal(updated.data.event.maxParticipants, 120);

    const studentDel = await jsonRequest(`/api/events/${id}`, {
      method: 'DELETE',
      token: student1Token,
    });
    assert.equal(studentDel.status, 403);

    const adminDel = await jsonRequest(`/api/events/${id}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(adminDel.status, 200);

    const afterDel = await jsonRequest(`/api/events/${id}`, { token: adminToken });
    assert.equal(afterDel.status, 404);
  });

  it('handles student registration, duplicate prevention, participant limit, and cancellation', async () => {
    const created = await jsonRequest('/api/events', {
      method: 'POST',
      token: adminToken,
      body: sampleEvent({ maxParticipants: 1 }),
    });
    const eventId = created.data.event._id;

    // Admin cannot register as student
    const adminReg = await jsonRequest(`/api/events/${eventId}/register`, {
      method: 'POST',
      token: adminToken,
    });
    assert.equal(adminReg.status, 403);

    // Student 1 registers
    const reg1 = await jsonRequest(`/api/events/${eventId}/register`, {
      method: 'POST',
      token: student1Token,
    });
    assert.equal(reg1.status, 201);
    assert.equal(reg1.data.spotsLeft, 0);

    // Duplicate registration prevented
    const dup = await jsonRequest(`/api/events/${eventId}/register`, {
      method: 'POST',
      token: student1Token,
    });
    assert.equal(dup.status, 409);

    // Participant limit enforced for Student 2
    const full = await jsonRequest(`/api/events/${eventId}/register`, {
      method: 'POST',
      token: student2Token,
    });
    assert.equal(full.status, 400);

    // Registered list for Student 1
    const myRegs = await jsonRequest('/api/events/registered', { token: student1Token });
    assert.equal(myRegs.status, 200);
    assert.equal(myRegs.data.count, 1);

    // Admin sees registrations
    const adminView = await jsonRequest(`/api/events/${eventId}/registrations`, {
      token: adminToken,
    });
    assert.equal(adminView.status, 200);
    assert.equal(adminView.data.summary.registeredCount, 1);
    assert.equal(adminView.data.registrations[0].student.email, 's1@campus.edu');

    // Student 1 cancels, freeing seat for Student 2
    const cancel = await jsonRequest(`/api/events/${eventId}/register`, {
      method: 'DELETE',
      token: student1Token,
    });
    assert.equal(cancel.status, 200);

    const reg2 = await jsonRequest(`/api/events/${eventId}/register`, {
      method: 'POST',
      token: student2Token,
    });
    assert.equal(reg2.status, 201);

    // Re-cancelling already-cancelled reg returns 404
    const cancelAgain = await jsonRequest(`/api/events/${eventId}/register`, {
      method: 'DELETE',
      token: student1Token,
    });
    assert.equal(cancelAgain.status, 404);
  });

  it('enforces registration deadlines and blocks cancelled or completed events', async () => {
    const pastDeadlineEvent = await jsonRequest('/api/events', {
      method: 'POST',
      token: adminToken,
      body: sampleEvent({
        title: 'Closed Registration Event',
        eventDate: daysFromNow(5),
        registrationDeadline: daysFromNow(-1),
      }),
    });
    const closedRes = await jsonRequest(
      `/api/events/${pastDeadlineEvent.data.event._id}/register`,
      { method: 'POST', token: student1Token }
    );
    assert.equal(closedRes.status, 400);

    const cancelledEvent = await jsonRequest('/api/events', {
      method: 'POST',
      token: adminToken,
      body: sampleEvent({ title: 'Cancelled Meet', status: 'Cancelled' }),
    });
    const cancelledRes = await jsonRequest(
      `/api/events/${cancelledEvent.data.event._id}/register`,
      { method: 'POST', token: student1Token }
    );
    assert.equal(cancelledRes.status, 400);

    const completedEvent = await jsonRequest('/api/events', {
      method: 'POST',
      token: adminToken,
      body: sampleEvent({ title: 'Done Event', status: 'Completed' }),
    });
    const completedRes = await jsonRequest(
      `/api/events/${completedEvent.data.event._id}/register`,
      { method: 'POST', token: student1Token }
    );
    assert.equal(completedRes.status, 400);
  });

  it('supports announcement CRUD, permissions, expired exclusion, and dashboard stats', async () => {
    // Student cannot create announcement
    const studentPost = await jsonRequest('/api/announcements', {
      method: 'POST',
      token: student1Token,
      body: sampleAnnouncement(),
    });
    assert.equal(studentPost.status, 403);

    // Admin creates active and expired announcements
    const active = await jsonRequest('/api/announcements', {
      method: 'POST',
      token: adminToken,
      body: sampleAnnouncement({ title: 'Urgent Exam Notice', priority: 'Urgent' }),
    });
    assert.equal(active.status, 201);

    await jsonRequest('/api/announcements', {
      method: 'POST',
      token: adminToken,
      body: sampleAnnouncement({
        title: 'Old Expired Notice',
        expiryDate: daysFromNow(-3),
      }),
    });

    // Student sees ONLY active announcements
    const studentList = await jsonRequest('/api/announcements?status=all', {
      token: student1Token,
    });
    assert.equal(studentList.status, 200);
    assert.equal(studentList.data.count, 1);
    assert.equal(studentList.data.announcements[0].title, 'Urgent Exam Notice');

    // Admin sees both active & expired
    const adminList = await jsonRequest('/api/announcements?status=all', {
      token: adminToken,
    });
    assert.equal(adminList.data.count, 2);

    // Create one upcoming event & register Student 1
    const event = await jsonRequest('/api/events', {
      method: 'POST',
      token: adminToken,
      body: sampleEvent(),
    });
    await jsonRequest(`/api/events/${event.data.event._id}/register`, {
      method: 'POST',
      token: student1Token,
    });

    // Verify Student & Admin dashboard stats
    const studentDash = await jsonRequest('/api/opportunities/dashboard/student', {
      token: student1Token,
    });
    assert.equal(studentDash.status, 200);
    assert.equal(studentDash.data.stats.upcomingEvents, 1);
    assert.equal(studentDash.data.stats.registeredEvents, 1);
    assert.equal(studentDash.data.latestAnnouncements.length, 1);

    const adminStats = await jsonRequest('/api/admin/stats', { token: adminToken });
    assert.equal(adminStats.status, 200);
    assert.equal(adminStats.data.stats.totalEvents, 1);
    assert.equal(adminStats.data.stats.upcomingEvents, 1);
    assert.equal(adminStats.data.stats.totalRegistrations, 1);
    assert.equal(adminStats.data.stats.totalAnnouncements, 2);
    assert.equal(adminStats.data.stats.activeAnnouncements, 1);

    // Admin updates & deletes announcement
    const annId = active.data.announcement._id;
    const upd = await jsonRequest(`/api/announcements/${annId}`, {
      method: 'PUT',
      token: adminToken,
      body: { priority: 'Normal' },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.announcement.priority, 'Normal');

    const del = await jsonRequest(`/api/announcements/${annId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(del.status, 200);
  });
});
