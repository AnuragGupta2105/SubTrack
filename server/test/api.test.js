const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const startDatabase = require('./database');
const User = require('../src/models/User');

process.env.JWT_SECRET = randomBytes(32).toString('hex');
process.env.NODE_ENV = 'production';
process.env.CLIENT_ORIGIN = 'https://client.example.test';
const app = require('../server');
const base = '/api/subscriptions';
const auth = '/api/auth/';
const password = randomBytes(16).toString('hex');
const credentials = { name: 'Test', email: 'one@example.test', password };

test('SubTrack API', async t => {
  await startDatabase(t);
  await User.init();
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port;
  await t.test('production preflight permits only the configured origin', async () => {
    for (const origin of [process.env.CLIENT_ORIGIN, 'https://other.example.test']) {
      const response = await fetch(url + base, {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'PUT',
          'Access-Control-Request-Headers': 'authorization,content-type'
        }
      });
      const allowed = response.headers.get('access-control-allow-origin');
      if (origin === process.env.CLIENT_ORIGIN) {
        assert.equal(response.status, 204);
        assert.equal(allowed, origin);
        assert.match(response.headers.get('access-control-allow-headers'), /authorization/i);
      } else {
        assert.equal(allowed, null);
      }
    }
  });
  let client;
  try {
    client = require('supertest')(url);
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND' || !error.message.startsWith("Cannot find module 'supertest'")) throw error;
    t.diagnostic('Supertest unavailable. Running HTTP assertions with fetch. Install with npm install --prefix test.');
  }

  async function api(method, path, status, token, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (client) {
      const request = client[method](path).set(headers);
      if (body !== undefined) request.send(body);
      return (await request.expect(status)).body;
    }
    const response = await fetch(url + path, { method, headers, body: JSON.stringify(body) });
    assert.equal(response.status, status, method + ' ' + path);
    return response.json();
  }

  const first = await api('post', auth + 'register', 201, null, credentials);
  const { token } = first;
  const other = await api('post', auth + 'register', 201, null,
    { ...credentials, email: 'other@example.test' });

  await t.test('health, hashing, login, profile and duplicate email', async () => {
    assert.equal((await api('get', '/api/health', 200)).status, 'OK');
    const stored = await User.findById(first.user.id).select('+password');
    assert.ok(await bcrypt.compare(password, stored.password));
    assert.equal((await User.findById(stored.id)).password, undefined);
    const login = await api('post', auth + 'login', 200, null, credentials);
    const profile = await api('get', auth + 'me', 200, login.token);
    assert.deepEqual(profile.user, first.user);
    for (const result of [first, login, profile]) assert.ok(!('password' in result.user));
    await api('post', auth + 'register', 409, null, { ...credentials, email: ' ONE@example.test ' });
    await api('post', auth + 'login', 401, null, { ...credentials, password: 'incorrect' });
  });

  await t.test('invalid credentials and missing, forged or expired tokens', async () => {
    for (const fields of [{ email: 'bad' }, { password: 'a' }, { password: 'x'.repeat(73) }]) {
      await api('post', auth + 'register', 400, null, { ...credentials, ...fields });
    }
    const expired = jwt.sign({ id: first.user.id }, process.env.JWT_SECRET, { expiresIn: -1 });
    for (const bad of [undefined, token + 'x', expired]) {
      await api('get', base, 401, bad);
      await api('get', auth + 'me', 401, bad);
    }
  });

  const day = n => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
  const data = { name: 'Cloud+', category: 'Cloud', amount: 10.25,
    billingCycle: 'monthly', nextRenewalDate: day(0) };
  const create = fields => api('post', base, 201, token, { ...data, ...fields });
  const sub = await create({});
  const path = base + '/' + sub._id;
  await t.test('owner isolation across every subscription route', async () => {
    const second = other.token;
    await api('get', path, 404, second);
    await api('put', path, 404, second, { amount: 50 });
    await api('delete', path, 404, second);
    assert.deepEqual(await api('get', base, 200, second), []);
    assert.deepEqual(await api('get', base + '/upcoming', 200, second), []);
    assert.equal((await api('get', base + '/stats', 200, second)).annualTotal, 0);
    assert.equal((await api('get', path, 200, token)).amount, 10.25);
  });

  await t.test('invalid fields, ownership changes, IDs and filters', async () => {
    for (const fields of [{ amount: -1 }, { amount: 1.234 }, { category: 'bad' },
      { nextRenewalDate: '2026-02-30' }, { billingCycle: 'weekly' }, { isActive: 'false' },
      { user: other.user.id }, { $set: { user: other.user.id } }]) {
      await api('post', base, 400, token, { ...data, ...fields });
      await api('put', path, 400, token, fields);
    }
    for (const suffix of ['/bad', '?category[ne]=x', '?isActive=a', '/upcoming?days=-1']) {
      await api('get', base + suffix, 400, token);
    }
  });

  await t.test('active spending, category rounding and literal search', async () => {
    assert.equal(sub.annualEquivalent, 123);
    const annual = await create({ name: 'Storage', billingCycle: 'yearly', amount: 100,
      nextRenewalDate: day(30) + 'T23:59:59Z' });
    assert.equal(annual.monthlyEquivalent, 8.33);
    await create({ isActive: false, amount: 999 });
    const stats = await api('get', base + '/stats', 200, token);
    assert.deepEqual(stats, { annualTotal: 223, monthlyTotal: 18.58, totalSubscriptions: 2,
      categoryBreakdown: { Cloud: { annual: 223, monthly: 18.58, count: 2 } } });
    const list = await api('get', base + '?search=%2B&isActive=true&category=Cloud', 200, token);
    assert.deepEqual(list.map(s => s._id), [sub._id]);
  });

  await t.test('UTC renewals include today and day 30, exclude overdue and inactive', async () => {
    await create({ nextRenewalDate: day(-1) });
    await create({ nextRenewalDate: day(31) });
    for (const [query, expected] of [['', [0, 30]], ['?days=0', [0]]]) {
      const rows = await api('get', base + '/upcoming' + query, 200, token);
      assert.deepEqual(rows.map(s => s.daysUntilRenewal), expected);
    }
  });

  await t.test('owner can update and delete', async () => {
    assert.equal((await api('put', path, 200, token, { amount: 5 })).annualEquivalent, 60);
    await api('delete', path, 200, token);
    await api('get', path, 404, token);
  });
});
