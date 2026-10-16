const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const ts = createRequire(path.resolve(__dirname, '../server/package.json'))('typescript');

function browser({ visibility = 'visible', supportsFrames = true } = {}) {
  const source = fs.readFileSync(path.resolve(__dirname, '../client/src/utils/startAfterInitialPaint.ts'), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const frames = new Map();
  const listeners = new Set();
  let nextId = 0;
  const document = {
    visibilityState: visibility,
    addEventListener(name, listener) { assert.equal(name, 'visibilitychange'); listeners.add(listener); },
    removeEventListener(name, listener) { assert.equal(name, 'visibilitychange'); listeners.delete(listener); },
  };
  const context = {
    exports: {}, document,
    requestAnimationFrame: supportsFrames ? callback => { frames.set(++nextId, callback); return nextId; } : undefined,
    cancelAnimationFrame: id => frames.delete(id),
  };
  vm.runInNewContext(code, context);
  return {
    start: context.exports.startAfterInitialPaint,
    frame() {
      const pending = [...frames.values()];
      frames.clear();
      pending.forEach(callback => callback());
    },
    hide() {
      document.visibilityState = 'hidden';
      [...listeners].forEach(listener => listener());
    },
    frames, listeners,
  };
}

test('BOOT-01: an empty client-only shell starts immediately', () => {
  const page = browser();
  let starts = 0;
  page.start(false, () => starts++);
  assert.equal(starts, 1);
  assert.equal(page.frames.size, 0);
  assert.equal(page.listeners.size, 0);
});

test('BOOT-02: real visible HTML gets one paint opportunity before bootstrapping once', () => {
  const page = browser();
  let starts = 0;
  page.start(true, () => starts++);
  assert.equal(starts, 0);
  page.frame();
  assert.equal(starts, 0, 'The first frame leaves a browser paint opportunity');
  page.frame();
  assert.equal(starts, 1, 'The next frame starts hydration without an arbitrary timer');
  assert.equal(page.frames.size, 0);
  assert.equal(page.listeners.size, 0);
  page.frame();
  page.hide();
  assert.equal(starts, 1);
});

test('BOOT-03: an initially hidden page starts without waiting for paused animation frames', () => {
  const page = browser({ visibility: 'hidden' });
  let starts = 0;
  page.start(true, () => starts++);
  assert.equal(starts, 1);
  assert.equal(page.frames.size, 0);
});

test('BOOT-04: hiding before either scheduled frame releases the wait and cancels pending callbacks', () => {
  for (const elapsedFrames of [0, 1]) {
    const page = browser();
    let starts = 0;
    page.start(true, () => starts++);
    for (let index = 0; index < elapsedFrames; index++) page.frame();
    page.hide();
    assert.equal(starts, 1);
    assert.equal(page.frames.size, 0);
    assert.equal(page.listeners.size, 0);
    page.frame();
    assert.equal(starts, 1);
  }
});

test('BOOT-05: unsupported animation scheduling falls back to immediate startup', () => {
  const page = browser({ supportsFrames: false });
  let starts = 0;
  page.start(true, () => starts++);
  assert.equal(starts, 1);
  assert.equal(page.listeners.size, 0);
});
