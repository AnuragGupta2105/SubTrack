import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import startDatabase from '../../server/test/database.js'
import http, { authApi, session } from '../src/api/http.js'
import { dashboard, save, list, remove, upcoming } from '../src/api/subscriptions.js'
import { date, money } from '../src/utils/format.js'

test('Axios client with isolated MongoDB and Express', async t => {
  const require = createRequire(import.meta.url)
  process.env.JWT_SECRET = randomBytes(32).toString('hex')
  await startDatabase(t)
  const server = require('../../server/server.js').listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  http.defaults.baseURL = 'http://127.0.0.1:' + server.address().port + '/api'
  globalThis.window = new EventTarget()
  const storage = new Map()
  Object.defineProperty(globalThis, 'sessionStorage', { value: {
    getItem: key => storage.get(key), setItem: (key,value) => storage.set(key,value),
    removeItem: key => storage.delete(key)
  } })
  const account = { email: 'test@example.test', password: randomBytes(16).toString('hex') }
  const { token, user } = await authApi.signIn(true, { ...account, name: 'Tester' })
  session.save(token)
  assert.deepEqual((await authApi.me()).user, user)
  await assert.rejects(authApi.signIn(true, { ...account, name: 'Tester' }), /already registered/)
  session.clear()
  await assert.rejects(list(), /Authentication required/)
  session.save((await authApi.signIn(false, account)).token)
  const today = new Date().toISOString().slice(0,10)
  const sub = await save(null, { name: 'Example', category: 'Cloud', amount: 1200,
    billingCycle: 'annual', isActive: true, notes: 'test', nextRenewalDate: today })
  const { stats, renewals } = await dashboard()
  assert.equal(stats.categoryBreakdown.Cloud.monthly, 100)
  assert.equal(stats.annualTotal, 1200)
  assert.equal(renewals[0].daysUntilRenewal, 0)
  assert.equal(date(renewals[0].nextRenewalDate), date(today))
  assert.equal(money(1200), '₹1,200')
  const params = { search: 'amp', category: 'Cloud', billingCycle: 'annual', isActive: 'true', sort: 'amount:asc' }
  assert.equal((await list(params))[0]._id, sub._id)
  await save(sub._id, { isActive: false })
  assert.equal((await list(params)).length, 0)
  assert.equal((await dashboard()).stats.monthlyTotal, 0)
  assert.equal((await upcoming(0)).length, 0)
  await remove(sub._id)
  assert.deepEqual(await list(), [])
  const expired = require('../../server/node_modules/jsonwebtoken').sign({id:user.id}, process.env.JWT_SECRET, {expiresIn:-1})
  session.save(expired)
  let expiredEvent = false
  window.addEventListener('session-expired', () => { expiredEvent = true })
  await assert.rejects(authApi.me(), /expired token/)
  assert.ok(expiredEvent)
  assert.equal(storage.size, 0)
})
