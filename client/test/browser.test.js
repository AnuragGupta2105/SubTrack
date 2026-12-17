import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { createServer } from 'vite'
import startDatabase from '../../server/test/database.js'

const requireServer = createRequire(resolve('../server/package.json'))
const pause = ms => new Promise(r => setTimeout(r, ms))

async function browser(t) {
  const folder = await mkdtemp(resolve('node_modules/browser-'))
  const chrome = spawn(process.env.CHROME_BIN || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--disable-gpu', '--no-first-run', '--disable-background-networking', '--disable-extensions',
      '--user-data-dir=' + folder, '--remote-debugging-port=0', 'about:blank'],
    { windowsHide: true, stdio: ['ignore','ignore','pipe'] })
  t.after(async () => {
    if (chrome.pid && chrome.exitCode === null && !chrome.signalCode) {
      const exit = once(chrome, 'exit')
      chrome.kill()
      await exit
    }
    await rm(folder, { recursive: true, force: true, maxRetries: 8 })
  })
  const port = await new Promise((yes,no) => {
    const timer = setTimeout(() => no(Error('Chrome startup timed out')), 15000)
    chrome.on('error', no)
    chrome.stderr.on('data', chunk => {
      const match = chunk.toString().match(/DevTools listening on ws:\/\/127.0.0.1:(\d+)/)
      if (match) { clearTimeout(timer); yes(match[1]) }
    })
  })
  const pages = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()
  const ws = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl)
  await new Promise((yes,no) => { ws.onopen = yes; ws.onerror = () => no(Error('Chrome socket failed')) })
  const pending = new Map()
  let id = 0
  ws.onmessage = event => {
    const msg = JSON.parse(event.data)
    if (msg.method === 'Runtime.exceptionThrown') t.diagnostic(msg.params.exceptionDetails.exception?.description)
    pending.get(msg.id)?.(msg)
    pending.delete(msg.id)
  }
  const send = (method, params = {}) => new Promise((resolve,reject) => {
    const timer = setTimeout(() => reject(Error('Chrome timeout ' + method)), 5000)
    pending.set(++id, msg => { clearTimeout(timer); resolve(msg) })
    ws.send(JSON.stringify({ id, method, params }))
  })
  await send('Runtime.enable')
  t.after(() => ws.close())
  return send
}

test('SubTrack in Chrome with isolated Express and MongoDB', { timeout: 90000 }, async t => {
  process.env.JWT_SECRET = randomBytes(32).toString('hex')
  await startDatabase(t)
  const app = requireServer('./server.js')
  const api = app.listen(0, '127.0.0.1')
  await once(api, 'listening')
  t.after(() => api.close())
  const base = 'http://127.0.0.1:' + api.address().port + '/api'
  process.env.VITE_API_URL = base
  const vite = await createServer({ envDir: false,
    server: { host: '127.0.0.1', port: 0, open: false } })
  t.after(() => { vite.httpServer.closeAllConnections(); return vite.close() })
  await vite.listen()
  const send = await browser(t)
  const evaluate = async expression => {
    const {result} = await send('Runtime.evaluate', { expression, returnByValue: true })
    if (result?.exceptionDetails) throw Error(result.exceptionDetails.text)
    return result?.result.value
  }
  const wait = async (expr, label) => {
    for (let i = 0; i < 100; i++) {
      if (await evaluate(expr)) return
      await pause(100)
    }
    throw Error('Timed out at ' + label + ' on ' + await evaluate('location.pathname') +
      ' ' + await evaluate('document.querySelector("[role=alert]")?.innerText || ""'))
  }
  const has = text => wait('document.body.innerText.includes(' + JSON.stringify(text) + ')', text)
  const element = selector => 'document.querySelector(' + JSON.stringify(selector) + ')'
  const click = async selector => {
    await wait('!!' + element(selector), selector)
    await evaluate(element(selector) + '.click()')
  }
  const fill = async (selector,value) => {
    await wait('!!' + element(selector), selector)
    await evaluate('(()=>{const el=' + element(selector) +
      ';Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),"value").set.call(el,' + JSON.stringify(value) +
      ');el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}))})()')
  }
  const size = async width => {
    await send('Emulation.setDeviceMetricsOverride', {width,height:900,deviceScaleFactor:1,mobile:width<600})
    await pause(200)
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, 'Overflow at ' + width)
  }
  const nav = path => click('nav a[href="' + path + '"]')
  const password = randomBytes(16).toString('hex')
  const email = 'ui@example.test'
  await send('Page.navigate', { url: vite.resolvedUrls.local[0] + 'subscriptions' })
  await has('Sign in')
  await size(375)
  await click('a[href="/register"]')
  await fill('[name=name]', 'Test Account')
  await fill('[name=email]', email)
  await fill('#password', password)
  await fill('#confirm', 'different')
  await click('form .primary')
  await has('Passwords do not match')
  await fill('#confirm',password)
  await click('form .primary')
  await has('No subscriptions to show')
  await size(375)
  t.diagnostic('Protected redirect, confirmation and registration passed')
  await click('header button')
  await fill('dialog [name=name]', 'Integration plan')
  await fill('[name=amount]', '1200')
  await fill('[name=billingCycle]', 'annual')
  await fill('[name=nextRenewalDate]', new Date().toISOString().slice(0,10))
  await fill('[name=notes]', 'Test note')
  await size(375)
  await click('dialog .primary')
  await has('Integration plan')
  await fill('input[type=search]', 'unmatched')
  await has('No subscriptions to show')
  await fill('input[type=search]', '')
  await has('Integration plan')
  await fill('[aria-label=Status]', 'false')
  await has('No subscriptions to show')
  await fill('[aria-label=Status]', 'true')
  await has('Integration plan')
  await nav('/')
  await has('₹100')
  await has('Due today')
  await wait('document.querySelectorAll(".recharts-surface").length >= 2','charts')
  for (const width of [375,768,1440]) await size(width)
  await nav('/renewals')
  await has('Due today')
  await size(375)
  await nav('/subscriptions')
  await click('[aria-label="Edit Integration plan"]')
  assert.equal(await evaluate('document.querySelector("textarea").value'), 'Test note')
  await fill('[name=amount]', '2400')
  await click('dialog .primary')
  await has('₹2,400')
  await nav('/')
  await has('₹200')
  await nav('/subscriptions')
  await click('[aria-label="Delete Integration plan"]')
  await click('dialog .danger')
  await has('No subscriptions to show')
  t.diagnostic('CRUD, search, filtering, renewals, dashboard refresh and viewport checks passed')
  await nav('/profile')
  await has(email)
  await click('main .secondary')
  await has('Sign in')
  await fill('[name=email]',email)
  await fill('#password',password)
  await click('form .primary')
  await wait('location.pathname === "/profile" && !!document.querySelector("nav")','profile after login')
  const expired = requireServer('jsonwebtoken').sign({ id: 'a'.repeat(24) }, process.env.JWT_SECRET, { expiresIn: -1 })
  await evaluate('sessionStorage.setItem("subtrack.jwt",' + JSON.stringify(expired) + ')')
  await nav('/renewals')
  await has('Sign in')
  assert.equal(await evaluate('sessionStorage.getItem("subtrack.jwt")'),null)
  t.diagnostic('Profile, logout, login and expired token passed')
})
