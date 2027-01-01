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
import { computeEventStatus, isPastEventDate } from '../utils/eventStatus.js';

let mongod;
let server;
let baseUrl;
let adminToken;
let studentToken;

const daysFromNowIso = (days, time = '12:00:00.000Z') => {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const key = date.toISOString().slice(0, 10);
  return `${key}T${time}`;
};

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
  title: 'Dynamic Status Workshop',
  description: 'Tests date validation and automatic status transitions.',
  category: 'Workshop',
  venue: 'Hall B',
  eventDate: daysFromNowIso(5),
  startTime: '10:00',
  endTime: '12:00',
  registrationDeadline: daysFromNowIso(4, '23:59:59.000Z'),
  maxParticipants: 30,
  organizer: 'Campus Tech',
  status: 'Upcoming',
  ...overrides,
});

describe('CampusConnect — Event Date Validation & Automatic Status Handling', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'event_status_test_secret_minimum_32_characters';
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
      name: 'Event Admin',
      email: 'eventadmin@campus.edu',
      password: 'AdminPassword123!',
      manageConnection: false,
    });

    const adminLogin = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'eventadmin@campus.edu', password: 'AdminPassword123!' },
    });
    adminToken = adminLogin.data.token;

    const studentReg = await jsonRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Event Student',
        email: 'eventstudent@campus.edu',
        password: 'StudentPassword123!',
      },
    });
    studentToken = studentReg.data.token;
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('computes Upcoming, Ongoing, Completed, and Cancelled statuses accurately from date & time', () => {
    const fixedNow = new Date('2027-01-10T11:00:00.000Z');

    assert.equal(
      computeEventStatus(
        { eventDate: '2027-01-12T12:00:00.000Z', startTime: '10:00', endTime: '12:00', status: 'Upcoming' },
        fixedNow
      ),
      'Upcoming'
    );
    assert.equal(
      computeEventStatus(
        { eventDate: '2027-01-10T12:00:00.000Z', startTime: '10:00', endTime: '12:00', status: 'Upcoming' },
        fixedNow
      ),
      'Ongoing'
    );
    assert.equal(
      computeEventStatus(
        { eventDate: '2027-01-10T12:00:00.000Z', startTime: '08:00', endTime: '10:30', status: 'Upcoming' },
        fixedNow
      ),
      'Completed'
    );
    assert.equal(
      computeEventStatus(
        { eventDate: '2027-01-12T12:00:00.000Z', startTime: '10:00', endTime: '12:00', status: 'Cancelled' },
        fixedNow
      ),
      'Cancelled'
    );

    assert.equal(isPastEventDate('2027-01-09T12:00:00.000Z', fixedNow), true);
    assert.equal(isPastEventDate('2027-01-10T12:00:00.000Z', fixedNow), false);
    assert.equal(isPastEventDate('2027-01-11T12:00:00.000Z', fixedNow), false);
  });

  it('rejects creating a new event with a past date', async () => {
    const res = await jsonRequest('/api/events', {
      method: 'POST',
      token: adminToken,
      body: sampleEvent({
        eventDate: daysFromNowIso(-2),
        registrationDeadline: daysFromNowIso(-3, '23:59:59.000Z'),
      }),
    });
    assert.equal(res.status, 400);
    assert.match(res.data.message, /past/i);
  });

  it('allows editing other fields of an existing past event, preserves registeredCount, and blocks changing date to a past date', async () => {
    // Seed a legacy past event directly in MongoDB (still marked Upcoming in DB)
    const pastEvent = await Event.create(
      sampleEvent({
        title: 'Legacy Past Event',
        eventDate: new Date(daysFromNowIso(-5)),
        registrationDeadline: new Date(daysFromNowIso(-6, '23:59:59.000Z')),
        status: 'Upcoming',
        registeredCount: 1,
      })
    );

    const student = await User.findOne({ email: 'eventstudent@campus.edu' }).lean();
    await EventRegistration.create({
      event: pastEvent._id,
      student: student._id,
      registrationStatus: 'Registered',
    });

    // Editing venue/title WITHOUT changing date must succeed and preserve registeredCount
    const editOtherFields = await jsonRequest(`/api/events/${pastEvent._id}`, {
      method: 'PUT',
      token: adminToken,
      body: {
        title: 'Legacy Past Event (Updated)',
        venue: 'Archived Hall',
        eventDate: pastEvent.eventDate.toISOString(),
      },
    });
    assert.equal(editOtherFields.status, 200);
    assert.equal(editOtherFields.data.event.title, 'Legacy Past Event (Updated)');
    assert.equal(editOtherFields.data.event.status, 'Completed');
    assert.equal(editOtherFields.data.event.registeredCount, 1);

    // Changing date to a DIFFERENT past date must be rejected
    const moveToPast = await jsonRequest(`/api/events/${pastEvent._id}`, {
      method: 'PUT',
      token: adminToken,
      body: { eventDate: daysFromNowIso(-3) },
    });
    assert.equal(moveToPast.status, 400);
    assert.match(moveToPast.data.message, /past/i);
  });

  it('filters API listings and dashboard stats by dynamically computed status', async () => {
    // Past event stored with stale DB status 'Upcoming'
    const pastDoc = await Event.create(
      sampleEvent({
        title: 'Auto-Completed Event',
        eventDate: new Date(daysFromNowIso(-2)),
        registrationDeadline: new Date(daysFromNowIso(-3, '23:59:59.000Z')),
        status: 'Upcoming',
      })
    );

    // Currently ongoing event (today, 00:00 -> 23:59 UTC)
    const todayKey = new Date().toISOString().slice(0, 10);
    const ongoingDoc = await Event.create(
      sampleEvent({
        title: 'Live Ongoing Event',
        eventDate: new Date(`${todayKey}T12:00:00.000Z`),
        startTime: '00:00',
        endTime: '23:59',
        registrationDeadline: new Date(`${todayKey}T23:59:59.000Z`),
        status: 'Upcoming',
      })
    );

    // Future upcoming event
    await jsonRequest('/api/events', {
      method: 'POST',
      token: adminToken,
      body: sampleEvent({ title: 'Future Upcoming Event' }),
    });

    const completedList = await jsonRequest('/api/events?status=Completed', { token: studentToken });
    assert.equal(completedList.status, 200);
    assert.equal(completedList.data.events.length, 1);
    assert.equal(completedList.data.events[0].title, 'Auto-Completed Event');
    assert.equal(completedList.data.events[0].status, 'Completed');

    const ongoingList = await jsonRequest('/api/events?status=Ongoing', { token: studentToken });
    assert.equal(ongoingList.status, 200);
    assert.equal(ongoingList.data.events.length, 1);
    assert.equal(ongoingList.data.events[0].title, 'Live Ongoing Event');
    assert.equal(ongoingList.data.events[0].status, 'Ongoing');

    const upcomingList = await jsonRequest('/api/events?status=Upcoming', { token: studentToken });
    assert.equal(upcomingList.status, 200);
    assert.equal(upcomingList.data.events.length, 1);
    assert.equal(upcomingList.data.events[0].title, 'Future Upcoming Event');

    // Registration blocked for Completed and Ongoing events
    const regPast = await jsonRequest(`/api/events/${pastDoc._id}/register`, {
      method: 'POST',
      token: studentToken,
    });
    assert.equal(regPast.status, 400);

    const regOngoing = await jsonRequest(`/api/events/${ongoingDoc._id}/register`, {
      method: 'POST',
      token: studentToken,
    });
    assert.equal(regOngoing.status, 400);

    // Dashboard stats count only dynamically Upcoming events
    const adminStats = await jsonRequest('/api/admin/stats', { token: adminToken });
    assert.equal(adminStats.data.stats.totalEvents, 3);
    assert.equal(adminStats.data.stats.upcomingEvents, 1);

    const studentDash = await jsonRequest('/api/opportunities/dashboard/student', {
      token: studentToken,
    });
    assert.equal(studentDash.data.stats.upcomingEvents, 1);
  });
});
