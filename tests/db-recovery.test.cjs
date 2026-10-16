const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const { createRequire } = require('node:module');
const ts = createRequire(path.resolve(__dirname, '../server/package.json'))('typescript');

// Exercise the real connection lifecycle without reading .env, opening sockets,
// or waiting for MongoDB's server-selection timeout.
const source = fs.readFileSync(path.resolve(__dirname, '../server/src/config/db.ts'), 'utf8');
const code = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
}).outputText;
const flush = () => new Promise(resolve => setImmediate(resolve));
const fail = () => Promise.reject(new Error('MongoDB is not running'));
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
function fixture(attempts, isProduction = false) {
  const timers = new Set();
  const connection = new EventEmitter();
  connection.readyState = 0;
  const state = { calls: 0, closes: 0, active: 0, peak: 0 };
  connection.close = async () => { state.closes++; connection.readyState = 0; };
  const mongoose = {
    connection,
    set() {},
    async connect(uri, options) {
      assert.equal(uri, 'mongodb://test-only/recovery');
      assert.equal(options.serverSelectionTimeoutMS, 10_000);
      const attempt = attempts[state.calls++];
      assert.ok(attempt, 'unexpected extra connection attempt');
      connection.readyState = 2;
      state.peak = Math.max(state.peak, ++state.active);
      try {
        await attempt();
        connection.readyState = 1;
        return mongoose;
      } catch (error) {
        connection.readyState = 0;
        throw error;
      } finally {
        state.active--;
      }
    },
  };
  const context = {
    exports: {},
    console: { log() {}, warn() {}, error() {} },
    require(name) {
      if (name === 'mongoose') return mongoose;
      if (name === './env') return { mongoUri: 'mongodb://test-only/recovery', isProduction };
      throw new Error(`Unexpected dependency: ${name}`);
    },
    setTimeout(callback, delay) {
      const timer = { callback, delay, unrefed: false, unref() { this.unrefed = true; } };
      timers.add(timer);
      return timer;
    },
    clearTimeout(timer) { timers.delete(timer); },
  };
  vm.runInNewContext(code, context);
  return {
    ...context.exports,
    state, connection, timers,
    runRetry() {
      assert.equal(timers.size, 1, 'only one retry may be scheduled');
      const timer = timers.values().next().value;
      assert.equal(timer.delay, 5_000);
      assert.equal(timer.unrefed, true);
      timers.delete(timer);
      timer.callback();
    },
  };
}

test('a failed development startup recovers when MongoDB becomes available', async () => {
  const db = fixture([fail, async () => {}]);
  await db.default();
  assert.equal(db.isDbConnected(), false);
  assert.equal(db.state.calls, 1);
  db.runRetry();
  await flush();
  assert.equal(db.isDbConnected(), true);
  assert.equal(db.state.calls, 2);
  assert.equal(db.timers.size, 0);
  for (const event of ['disconnected', 'reconnected', 'error']) {
    assert.equal(db.connection.listenerCount(event), 1, 'retries must not duplicate listeners');
  }
  await db.disconnectDB();
});

test('repeated failures retry sequentially and concurrent callers share an attempt', async () => {
  const pending = deferred();
  const db = fixture([fail, fail, () => pending.promise]);
  await db.default();
  db.runRetry();
  await flush();
  assert.equal(db.state.calls, 2);
  db.runRetry();
  const first = db.default();
  const second = db.default();
  assert.equal(first, second);
  assert.equal(db.state.calls, 3);
  assert.equal(db.timers.size, 0);
  pending.resolve();
  await first;
  assert.equal(db.state.peak, 1);
  assert.equal(db.isDbConnected(), true);
  await db.disconnectDB();
});

test('an explicit retry replaces its pending timer without scheduling a second connection', async () => {
  const db = fixture([fail, async () => {}]);
  await db.default();
  assert.equal(db.timers.size, 1);
  await db.default();
  assert.equal(db.state.calls, 2);
  assert.equal(db.timers.size, 0);
  await db.default();
  assert.equal(db.state.calls, 2, 'an established connection should be reused');
  await db.disconnectDB();
});

test('shutdown cancels a pending retry and prevents reconnection', async () => {
  const db = fixture([fail]);
  await db.default();
  await db.disconnectDB();
  assert.equal(db.timers.size, 0);
  await db.default();
  assert.equal(db.state.calls, 1);
  assert.equal(db.isDbConnected(), false);
});

for (const succeeds of [true, false]) {
  test(`shutdown waits for an in-flight retry that ${succeeds ? 'succeeds' : 'fails'}`, async () => {
    const pending = deferred();
    const db = fixture([fail, () => pending.promise]);
    await db.default();
    db.runRetry();
    let stopped = false;
    const shutdown = db.disconnectDB().then(() => { stopped = true; });
    await flush();
    assert.equal(stopped, false);
    if (succeeds) pending.resolve();
    else pending.reject(new Error('still unavailable'));
    await shutdown;
    assert.equal(db.timers.size, 0);
    assert.equal(db.isDbConnected(), false);
    assert.equal(db.state.closes, succeeds ? 1 : 0);
    await db.default();
    assert.equal(db.state.calls, 2);
  });
}

test('production startup fails without scheduling background retries', async () => {
  const db = fixture([fail], true);
  await assert.rejects(db.default(), /Cannot start in production without a database connection/);
  assert.equal(db.state.calls, 1);
  assert.equal(db.timers.size, 0);
  assert.equal(db.isDbConnected(), false);
  await db.disconnectDB();
});
