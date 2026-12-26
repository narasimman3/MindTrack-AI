const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const mysql = require('mysql2/promise');
require('dotenv').config();

const authenticateToken = require('../middleware/authMiddleware');
const { createRateLimiter } = require('../middleware/rateLimitMiddleware');

function mockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    set(k, v) {
      this.headers[k] = v;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe('Unit: JWT Authentication Middleware', () => {
  const secret = process.env.JWT_SECRET;

  it('rejects request with missing Authorization header (401)', () => {
    const req = { headers: {} };
    const res = mockRes();
    let calledNext = false;
    authenticateToken(req, res, () => {
      calledNext = true;
    });
    assert.equal(calledNext, false);
    assert.equal(res.statusCode, 401);
  });

  it('rejects invalid token (401 INVALID_TOKEN)', () => {
    const req = { headers: { authorization: 'Bearer not.a.valid.jwt' } };
    const res = mockRes();
    authenticateToken(req, res, () => {});
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.code, 'INVALID_TOKEN');
  });

  it('rejects expired JWT token (401 TOKEN_EXPIRED)', () => {
    const expiredToken = jwt.sign({ id: 99, email: 'exp@test.com' }, secret, {
      algorithm: 'HS256',
      expiresIn: -10,
    });
    const req = { headers: { authorization: `Bearer ${expiredToken}` } };
    const res = mockRes();
    authenticateToken(req, res, () => {});
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.code, 'TOKEN_EXPIRED');
  });

  it('accepts valid HS256 token and populates req.user', () => {
    const valid = jwt.sign({ id: 42, email: 'ok@test.com' }, secret, {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
    const req = { headers: { authorization: `Bearer ${valid}` } };
    const res = mockRes();
    let calledNext = false;
    authenticateToken(req, res, () => {
      calledNext = true;
    });
    assert.equal(calledNext, true);
    assert.equal(req.user.id, 42);
    assert.equal(req.user.email, 'ok@test.com');
  });
});

describe('Unit: Rate Limiter Middleware', () => {
  it('allows up to max requests and returns 429 with Retry-After after limit', () => {
    const limiter = createRateLimiter({ windowMs: 60000, max: 2, prefix: 'unit', keyBy: 'ip' });
    const req = { ip: '10.0.0.1', headers: {} };

    let nextCount = 0;
    limiter(req, mockRes(), () => { nextCount += 1; });
    limiter(req, mockRes(), () => { nextCount += 1; });
    const blockedRes = mockRes();
    limiter(req, blockedRes, () => { nextCount += 1; });

    assert.equal(nextCount, 2);
    assert.equal(blockedRes.statusCode, 429);
    assert.equal(blockedRes.body.code, 'RATE_LIMITED');
    assert.ok(Number(blockedRes.headers['Retry-After']) >= 1);
  });
});

describe('Unit: Gemini AI Service (Mocked SDK)', () => {
  const genai = require('@google/genai');
  const origCtor = genai.GoogleGenAI;
  const prevKey = process.env.GEMINI_API_KEY;
  const prevModel = process.env.GEMINI_MODEL;

  after(() => {
    genai.GoogleGenAI = origCtor;
    process.env.GEMINI_API_KEY = prevKey;
    process.env.GEMINI_MODEL = prevModel;
  });

  it('returns validated structured analysis and passes store:false', async () => {
    let seenParams = null;
    genai.GoogleGenAI = function MockGenAI() {
      this.interactions = {
        create: async (params) => {
          seenParams = params;
          return {
            output_text: JSON.stringify({
              summary: 'Productive synthetic day.',
              emotionalTone: 'Positive',
              themes: ['Focus', 'Growth'],
              positiveObservations: ['Completed key goal.'],
              reflection: 'You appreciated steady effort today.',
              suggestions: ['Take a short break.', 'Write again tomorrow.'],
            }),
          };
        },
      };
    };
    process.env.GEMINI_API_KEY = 'unit-mock-key';
    process.env.GEMINI_MODEL = 'gemini-mock-model';
    delete require.cache[require.resolve('../services/aiService')];
    const aiService = require('../services/aiService');

    const result = await aiService.analyzeJournal({
      title: 'Test',
      content: 'Synthetic test entry content.',
      mood: 'Happy',
    });

    assert.equal(result.emotionalTone, 'Positive');
    assert.equal(result.themes.length, 2);
    assert.equal(result.suggestions.length, 2);
    assert.equal(seenParams.store, false);
    assert.equal(seenParams.model, 'gemini-mock-model');
  });

  it('rejects empty journal content safely', async () => {
    process.env.GEMINI_API_KEY = 'unit-mock-key';
    process.env.GEMINI_MODEL = 'gemini-mock-model';
    const aiService = require('../services/aiService');
    await assert.rejects(
      () => aiService.analyzeJournal({ title: 'Empty', content: '   ', mood: 'Neutral' }),
      (err) => err.status === 400 && err.code === 'EMPTY_JOURNAL_CONTENT'
    );
  });

  it('handles malformed AI JSON safely (502 AI_INVALID_RESPONSE)', async () => {
    genai.GoogleGenAI = function BadMock() {
      this.interactions = { create: async () => ({ output_text: 'not valid json at all' }) };
    };
    process.env.GEMINI_API_KEY = 'unit-mock-key';
    process.env.GEMINI_MODEL = 'gemini-mock-model';
    delete require.cache[require.resolve('../services/aiService')];
    const aiService = require('../services/aiService');

    await assert.rejects(
      () => aiService.summarizeJournal({ title: 'T', content: 'Valid entry text.', mood: 'Calm' }),
      (err) => err.status === 502 && err.code === 'AI_INVALID_RESPONSE'
    );
  });
});

describe('Integration: MindTrack AI Full API & Security Suite', () => {
  const { app } = require('../server');
  const { pool, initDatabase } = require('../config/database');
  let server;
  let http;
  let conn;
  const stamp = Date.now();
  const emailA = `p9.a.${stamp}@mindtrack.test`;
  const emailB = `p9.b.${stamp}@mindtrack.test`;
  const pass = 'StrongTestPass123!';
  let authA;
  let authB;
  let idB;
  let journalIdA;
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const todayKey = `${year}-${String(month).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  before(async () => {
    await initDatabase();
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    const { port } = server.address();
    http = axios.create({
      baseURL: `http://127.0.0.1:${port}`,
      validateStatus: () => true,
    });
    conn = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });
  });

  after(async () => {
    if (conn) {
      await conn.execute('DELETE FROM users WHERE email IN (?, ?)', [emailA, emailB]);
      await conn.end();
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await pool.end();
  });

  it('sets Helmet security headers and removes X-Powered-By', async () => {
    const res = await http.get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['x-powered-by'], undefined);
  });

  it('rejects oversized JSON payload (>256kb) with 413', async () => {
    const huge = 'a'.repeat(300 * 1024);
    const res = await http.post('/api/auth/login', { email: 'a@b.com', password: huge });
    assert.equal(res.status, 413);
  });

  it('registers two users, prevents duplicate email, logs in, and protects profile', async () => {
    const rA = await http.post('/api/auth/register', { full_name: 'Audit Alpha', email: emailA, password: pass });
    assert.equal(rA.status, 201);
    assert.equal(rA.data.user.password, undefined);
    authA = { Authorization: `Bearer ${rA.data.token}` };

    const rB = await http.post('/api/auth/register', { full_name: 'Audit Beta', email: emailB, password: pass });
    assert.equal(rB.status, 201);
    idB = rB.data.user.id;
    authB = { Authorization: `Bearer ${rB.data.token}` };

    const dup = await http.post('/api/auth/register', { full_name: 'Dup', email: emailA, password: pass });
    assert.equal(dup.status, 409);

    const badLogin = await http.post('/api/auth/login', { email: emailA, password: 'WrongPassword!' });
    assert.equal(badLogin.status, 401);

    const okLogin = await http.post('/api/auth/login', { email: emailA, password: pass });
    assert.equal(okLogin.status, 200);
    assert.ok(okLogin.data.token);

    const noJwtProfile = await http.get('/api/auth/profile');
    assert.equal(noJwtProfile.status, 401);

    const profileA = await http.get('/api/auth/profile', { headers: authA });
    assert.equal(profileA.status, 200);
    assert.equal(profileA.data.user.email, emailA);
    assert.equal(profileA.data.user.password, undefined);
  });

  it('enforces Journal CRUD, SQL injection safety, search, and cross-user isolation', async () => {
    const c = await http.post(
      '/api/journals',
      { user_id: idB, title: 'Synthetic Audit Entry', content: 'Walking in the calm morning sun.', mood: 'Calm' },
      { headers: authA }
    );
    assert.equal(c.status, 201);
    journalIdA = c.data.journal.id;
    assert.notEqual(c.data.journal.user_id, idB);

    // SQL injection string in search is safely treated as literal text
    const sqli = await http.get("/api/journals/search?q=' OR '1'='1", { headers: authA });
    assert.equal(sqli.status, 200);
    assert.equal(sqli.data.journals.length, 0);

    const searchOk = await http.get('/api/journals/search?q=morning', { headers: authA });
    assert.equal(searchOk.status, 200);
    assert.equal(searchOk.data.journals.length, 1);

    // Cross-user isolation
    assert.equal((await http.get(`/api/journals/${journalIdA}`, { headers: authB })).status, 404);
    assert.equal((await http.put(`/api/journals/${journalIdA}`, { title: 'x', content: 'y' }, { headers: authB })).status, 404);
    assert.equal((await http.delete(`/api/journals/${journalIdA}`, { headers: authB })).status, 404);

    // Owner update
    const upd = await http.put(
      `/api/journals/${journalIdA}`,
      { title: 'Updated Audit Entry', content: 'Updated calm morning reflection.', mood: 'Happy' },
      { headers: authA }
    );
    assert.equal(upd.status, 200);
    assert.equal(upd.data.journal.title, 'Updated Audit Entry');
  });

  it('enforces Mood CRUD, duplicate daily check, stats, and isolation', async () => {
    assert.equal((await http.post('/api/moods', { mood: 'Happy', note: 'Great' }, { headers: authA })).status, 201);
    assert.equal((await http.post('/api/moods', { mood: 'Sad' }, { headers: authA })).status, 409);
    assert.equal((await http.put(`/api/moods/${todayKey}`, { mood: 'Calm', note: 'Steady' }, { headers: authA })).status, 200);
    assert.equal((await http.get(`/api/moods/${todayKey}`, { headers: authB })).status, 404);

    const wkStats = await http.get('/api/moods/stats?period=week', { headers: authA });
    assert.equal(wkStats.status, 200);
    assert.equal(wkStats.data.totalRecords, 1);
    assert.equal(wkStats.data.mostFrequentMood, 'Calm');
  });

  it('enforces Calendar & Reports protection, validation, and isolation', async () => {
    assert.equal((await http.get(`/api/calendar/month?month=${month}&year=${year}`)).status, 401);
    assert.equal((await http.get('/api/calendar/month?month=99&year=2026', { headers: authA })).status, 400);

    const calA = await http.get(`/api/calendar/month?month=${month}&year=${year}`, { headers: authA });
    const calB = await http.get(`/api/calendar/month?month=${month}&year=${year}`, { headers: authB });
    assert.equal(calA.data.totals.journals, 1);
    assert.equal(calA.data.totals.moods, 1);
    assert.equal(calB.data.totals.journals, 0);

    const wk = await http.get('/api/reports/weekly', { headers: authA });
    const mo = await http.get(`/api/reports/monthly?month=${month}&year=${year}`, { headers: authA });
    assert.equal(wk.data.totalJournals, 1);
    assert.equal(mo.data.totalMoods, 1);
  });

  it('protects AI endpoints from unauthenticated and cross-user requests', async () => {
    assert.equal((await http.post(`/api/ai/analyze/${journalIdA}`)).status, 401);
    assert.equal((await http.post(`/api/ai/analyze/${journalIdA}`, {}, { headers: authB })).status, 404);
    assert.equal((await http.post('/api/ai/analyze/invalid', {}, { headers: authA })).status, 400);
  });

  it('persists and isolates reminder settings per user', async () => {
    assert.equal((await http.get('/api/reminders/settings')).status, 401);
    const put = await http.put(
      '/api/reminders/settings',
      {
        journal_reminder_enabled: true,
        journal_reminder_time: '20:30',
        mood_reminder_enabled: true,
        mood_reminder_time: '14:00',
        reminder_days: [1, 2, 3, 4, 5],
        timezone: 'Asia/Kolkata',
      },
      { headers: authA }
    );
    assert.equal(put.status, 200);
    const getB = await http.get('/api/reminders/settings', { headers: authB });
    assert.equal(getB.data.isDefault, true);
  });

  it('deletes journal and mood cleanly for owner', async () => {
    assert.equal((await http.delete(`/api/journals/${journalIdA}`, { headers: authA })).status, 200);
    assert.equal((await http.delete(`/api/moods/${todayKey}`, { headers: authA })).status, 200);
  });
});
