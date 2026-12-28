import { describe, it, before, after, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import createApp from '../app.js';
import User from '../models/User.js';
import Opportunity from '../models/Opportunity.js';
import SyncLog from '../models/SyncLog.js';
import { seedAdminAccount } from '../scripts/seedAdmin.js';
import { normalizeBrabbleListing } from '../services/providers/brabbleProvider.js';
import { getProviders, registerProvider } from '../services/providers/index.js';
import { runProviderSync } from '../services/syncService.js';

let mongod;
let server;
let baseUrl;
let adminToken;
let studentToken;
let originalFetch;
let originalBrabbleKey;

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

const makeMockResponse = (body, { status = 200, limit = '1000', remaining = '997' } = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: new Headers({
    'content-type': 'application/json',
    'x-ratelimit-limit': limit,
    'x-ratelimit-remaining': remaining,
  }),
  json: async () => body,
});

describe('CampusConnect Phase 5 — External Providers, Brabble Sync & SyncLog', () => {
  before(async () => {
    originalFetch = globalThis.fetch;
    originalBrabbleKey = process.env.BRABBLE_API_KEY;

    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'phase5_test_jwt_secret_minimum_32_characters';
    process.env.JWT_EXPIRES_IN = '1h';
    process.env.BRABBLE_API_BASE_URL = 'https://brabble.ai';

    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());

    await User.syncIndexes();
    await Opportunity.syncIndexes();
    await SyncLog.syncIndexes();

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  beforeEach(async () => {
    globalThis.fetch = originalFetch;
    delete process.env.BRABBLE_API_KEY;

    await User.deleteMany({});
    await Opportunity.deleteMany({});
    await SyncLog.deleteMany({});

    await seedAdminAccount({
      name: 'Sync Admin',
      email: 'syncadmin@campus.edu',
      password: 'AdminPassword123!',
      manageConnection: false,
    });

    const adminLogin = await jsonRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'syncadmin@campus.edu', password: 'AdminPassword123!' },
    });
    adminToken = adminLogin.data.token;

    const studentReg = await jsonRequest('/api/auth/register', {
      method: 'POST',
      body: { name: 'Sync Student', email: 'syncstudent@campus.edu', password: 'Password123!' },
    });
    studentToken = studentReg.data.token;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  after(async () => {
    globalThis.fetch = originalFetch;
    if (originalBrabbleKey !== undefined) {
      process.env.BRABBLE_API_KEY = originalBrabbleKey;
    } else {
      delete process.env.BRABBLE_API_KEY;
    }

    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('normalizes Brabble listings and rejects invalid provider registration', () => {
    const normalized = normalizeBrabbleListing(
      {
        id: 'brb-101',
        title: 'A'.repeat(220),
        organiser: 'TechFest Org',
        type: 'HACKATHON',
        platform: 'Unstop',
        url: 'https://brabble.ai/s/brb-101',
        deadline: futureIso(10),
        mode: 'HYBRID',
        city: 'Bengaluru',
        prize: { label: '₹1,00,000', inr: 100000 },
        team: '1-4',
        fee: 'Free',
        eligibility: ['Open to engineering students'],
        registered: 245,
      },
      'hackathons'
    );

    assert.equal(normalized.sourceName, 'Brabble');
    assert.equal(normalized.externalId, 'brb-101');
    assert.equal(normalized.category, 'Hackathons');
    assert.equal(normalized.mode, 'Hybrid');
    assert.equal(normalized.location, 'Bengaluru');
    assert.equal(normalized.stipendOrPrize, '₹1,00,000');
    assert.ok(normalized.title.length <= 180);
    assert.ok(normalized.description.includes('Unstop'));
    assert.ok(normalized.description.includes('Team size: 1-4'));
    assert.ok(normalized.description.includes('Open to engineering students'));

    assert.throws(() => registerProvider({ id: 'bad', name: 'Bad' }));
    assert.ok(getProviders().some((p) => p.id === 'brabble'));
  });

  it('protects sync endpoints for admins only and handles unconfigured/unknown providers', async () => {
    const unauth = await jsonRequest('/api/admin/sync/status');
    assert.equal(unauth.status, 401);

    const studentStatus = await jsonRequest('/api/admin/sync/status', { token: studentToken });
    assert.equal(studentStatus.status, 403);

    const studentTrigger = await jsonRequest('/api/admin/sync/brabble', {
      method: 'POST',
      token: studentToken,
    });
    assert.equal(studentTrigger.status, 403);

    const status = await jsonRequest('/api/admin/sync/status', { token: adminToken });
    assert.equal(status.status, 200);
    const brabble = status.data.sources.find((s) => s.id === 'brabble');
    assert.ok(brabble);
    assert.equal(brabble.configured, false);
    assert.equal(brabble.health, 'not_configured');

    const unconfiguredSync = await jsonRequest('/api/admin/sync/brabble', {
      method: 'POST',
      token: adminToken,
    });
    assert.equal(unconfiguredSync.status, 400);

    const unknownSync = await jsonRequest('/api/admin/sync/nonexistent', {
      method: 'POST',
      token: adminToken,
    });
    assert.equal(unknownSync.status, 404);
  });

  it('syncs Brabble items, skips invalid records, upserts duplicates, and logs history', async () => {
    process.env.BRABBLE_API_KEY = 'brbl_test_dummy_key_0000';

    const mockFetch = async (url) => {
      const parsed = new URL(url);
      const hub = parsed.searchParams.get('hub');

      if (hub === 'hackathons') {
        return makeMockResponse({
          listings: [
            {
              id: 'hack-1',
              title: 'Campus AI Hackathon',
              organiser: 'InnovateClub',
              type: 'HACKATHON',
              platform: 'Devfolio',
              url: 'https://brabble.ai/s/hack-1',
              deadline: futureIso(12),
              mode: 'ONLINE',
              city: '',
              prize: { label: 'See listing', inr: null },
              team: '2-4',
              fee: 'Free',
              eligibility: ['Open to all college students'],
              registered: 150,
            },
            {
              id: 'hack-bad-url',
              title: 'Invalid URL Hackathon',
              organiser: 'BadOrg',
              type: 'HACKATHON',
              url: 'javascript:alert(1)',
              deadline: futureIso(12),
              mode: 'ONLINE',
            },
            {
              id: 'hack-expired',
              title: 'Expired Hackathon',
              organiser: 'OldOrg',
              type: 'HACKATHON',
              url: 'https://brabble.ai/s/old',
              deadline: futureIso(-2),
              mode: 'ONLINE',
            },
          ],
        });
      }

      if (hub === 'coding-contests') {
        return makeMockResponse({
          listings: [
            {
              id: 'code-1',
              title: 'National Algo Cup',
              organiser: 'CodeArena',
              type: 'CODING_CONTEST',
              platform: 'Unstop',
              url: 'https://brabble.ai/s/code-1',
              deadline: futureIso(7),
              mode: 'ONLINE',
              city: '',
              prize: { label: '₹50,000', inr: 50000 },
            },
            // Duplicate external ID across hubs should be deduplicated
            {
              id: 'hack-1',
              title: 'Campus AI Hackathon',
              organiser: 'InnovateClub',
              type: 'HACKATHON',
              url: 'https://brabble.ai/s/hack-1',
              deadline: futureIso(12),
              mode: 'ONLINE',
            },
          ],
        });
      }

      return makeMockResponse({ listings: [] });
    };

    // First sync
    const firstLog = await runProviderSync('brabble', {
      trigger: 'manual',
      fetchImpl: mockFetch,
    });
    assert.equal(firstLog.status, 'success');
    assert.equal(firstLog.fetchedCount, 4);
    assert.equal(firstLog.insertedCount, 2);
    assert.equal(firstLog.updatedCount, 0);
    assert.equal(firstLog.invalidCount, 2);
    assert.equal(firstLog.rateLimit.limit, 1000);
    assert.equal(firstLog.rateLimit.remaining, 997);

    // Second sync must upsert instead of creating duplicates
    const secondLog = await runProviderSync('brabble', {
      trigger: 'scheduled',
      fetchImpl: mockFetch,
    });
    assert.equal(secondLog.status, 'success');
    assert.equal(secondLog.insertedCount, 0);
    assert.equal(secondLog.updatedCount, 2);

    const totalBrabble = await Opportunity.countDocuments({ sourceName: 'Brabble' });
    assert.equal(totalBrabble, 2);

    // Verify status & paginated logs endpoints
    const statusRes = await jsonRequest('/api/admin/sync/status', { token: adminToken });
    assert.equal(statusRes.status, 200);
    const brabbleSource = statusRes.data.sources.find((s) => s.id === 'brabble');
    assert.equal(brabbleSource.health, 'healthy');
    assert.equal(brabbleSource.records.active, 2);

    const logsRes = await jsonRequest('/api/admin/sync/logs?page=1&limit=1', {
      token: adminToken,
    });
    assert.equal(logsRes.status, 200);
    assert.equal(logsRes.data.logs.length, 1);
    assert.equal(logsRes.data.pagination.total, 2);
    assert.equal(logsRes.data.pagination.hasNextPage, true);
  });

  it('preserves existing opportunities on partial and full upstream API failures', async () => {
    process.env.BRABBLE_API_KEY = 'brbl_test_dummy_key_0000';

    const existing = await Opportunity.create({
      title: 'Existing Brabble Hackathon',
      organisation: 'SafeOrg',
      description: 'Must never be deleted on external failure.',
      category: 'Hackathons',
      location: 'Remote',
      mode: 'Online',
      deadline: new Date(futureIso(15)),
      applicationUrl: 'https://brabble.ai/s/existing',
      sourceName: 'Brabble',
      externalId: 'existing-1',
      status: 'Active',
    });

    // Partial failure: 1 hub fails (500), 1 succeeds with 1 listing
    const partialLog = await runProviderSync('brabble', {
      fetchImpl: async (url) => {
        if (url.includes('hub=hackathons')) {
          return makeMockResponse({ error: 'Upstream unavailable' }, { status: 500 });
        }
        if (url.includes('hub=case-competitions')) {
          return makeMockResponse({
            listings: [
              {
                id: 'case-1',
                title: 'Strategy Case Challenge',
                organiser: 'BizClub',
                type: 'CASE_COMPETITION',
                url: 'https://brabble.ai/s/case-1',
                deadline: futureIso(9),
                mode: 'OFFLINE',
                city: 'Mumbai',
              },
            ],
          });
        }
        return makeMockResponse({ listings: [] });
      },
    });

    assert.equal(partialLog.status, 'partial');
    assert.equal(partialLog.insertedCount, 1);
    assert.ok(partialLog.errorMessage.includes('hackathons'));

    // Full failure across all hubs
    const failedLog = await runProviderSync('brabble', {
      fetchImpl: async () => {
        throw new Error('Network timeout');
      },
    });
    assert.equal(failedLog.status, 'failed');
    assert.ok(failedLog.errorMessage.includes('Network timeout'));

    // Existing records must remain intact
    const stillExists = await Opportunity.findById(existing._id);
    assert.ok(stillExists);
    const totalCount = await Opportunity.countDocuments({ sourceName: 'Brabble' });
    assert.equal(totalCount, 2);
  });

  it('prevents concurrent overlapping sync runs for the same provider', async () => {
    process.env.BRABBLE_API_KEY = 'brbl_test_dummy_key_0000';

    let releaseFirst;
    const gate = new Promise((resolve) => {
      releaseFirst = resolve;
    });

    const slowFetch = async () => {
      await gate;
      return makeMockResponse({ listings: [] });
    };

    const firstRunPromise = runProviderSync('brabble', { fetchImpl: slowFetch });

    // Brief yield to ensure the first sync acquires the lock
    await new Promise((resolve) => setTimeout(resolve, 25));

    await assert.rejects(
      () => runProviderSync('brabble', { fetchImpl: slowFetch }),
      (err) => err.statusCode === 409
    );

    releaseFirst();
    const firstResult = await firstRunPromise;
    assert.equal(firstResult.status, 'success');
  });
});
