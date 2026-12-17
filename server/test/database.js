const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createServer } = require('node:net');
const { mkdtemp, rm } = require('node:fs/promises');
const { join } = require('node:path');
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');

module.exports = async function startDatabase(t) {
  const binary = process.env.MONGOD_BINARY || (process.platform === 'win32'
    ? 'C:/Program Files/MongoDB/Server/8.3/bin/mongod.exe' : 'mongod');
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  await new Promise(resolve => probe.close(resolve));

  const folder = await mkdtemp(join(__dirname, '../node_modules/subtrack-test-'));
  const db = spawn(binary, ['--bind_ip', '127.0.0.1', '--port', String(port),
    '--dbpath', folder, '--nounixsocket'].filter(arg => process.platform !== 'win32' || arg !== '--nounixsocket'),
    { windowsHide: true, stdio: ['ignore', 'pipe', 'inherit'] });
  t.after(async () => {
    await mongoose.disconnect();
    if (db.pid && db.exitCode === null && !db.signalCode) {
      const closed = once(db, 'close');
      db.kill();
      await closed;
    }
    await rm(folder, { recursive: true, force: true, maxRetries: 5 });
  });

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('MongoDB startup timeout')), 20000);
    db.once('error', err => { clearTimeout(timer); reject(err); });
    db.once('exit', code => { clearTimeout(timer); reject(new Error('mongod exited ' + code)); });
    db.stdout.on('data', chunk => {
      if (chunk.toString().includes('Waiting for connections')) {
        clearTimeout(timer);
        resolve();
      }
    });
  });
  process.env.MONGO_URI = 'mongodb://127.0.0.1:' + port + '/subtrack_test';
  await connectDB();
};
