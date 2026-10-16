const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('../client/node_modules/typescript');

const tick = () => new Promise(resolve => setImmediate(resolve));
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };
const response = (data, status = 200) => ({ ok: status < 400, status, json: async () => data });
const staleUser = { _id: 'old-user', fullname: 'Old session', email: 'old@example.test', role: 'admin', picture: '' };
const newUser = { ...staleUser, _id: 'new-user', fullname: 'New session', email: 'new@example.test' };

function contextHarness(fetch) {
  let cursor = 0, tree;
  const slots = [], effects = [], cleanups = [], updates = [], calls = [], errors = [];
  const listeners = new Map();
  const hooks = {
    createContext: () => ({ Provider: 'Provider' }),
    useContext: () => tree.props.value,
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], next => { slots[index] = typeof next === 'function' ? next(slots[index]) : next; updates.push({ index, value: slots[index] }); }];
    },
    useRef(initial) { const index = cursor++; return slots[index] ||= { current: initial }; },
    useCallback(fn) { const index = cursor++; return slots[index] ||= fn; },
    useEffect(fn) { const index = cursor++; if (!(index in slots)) { slots[index] = true; effects.push(fn); } },
  };
  const jsx = (type, props) => ({ type, props });
  const module = { exports: {} };
  const requireMock = name => {
    if (name === 'react') return { __esModule: true, default: hooks, ...hooks };
    if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx };
    if (name.endsWith('/config')) return { API_BASE: '/api' };
    if (name.endsWith('/apiFetch')) return { apiFetch: (url, init) => { calls.push({ url, ...init }); return fetch(url, init); } };
    if (name === 'react-hot-toast') return { toast: { error: message => errors.push(message) } };
    throw new Error(`Unexpected dependency: ${name}`);
  };
  const source = fs.readFileSync(path.resolve(__dirname, '../client/src/context/userContext.tsx'), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  vm.runInNewContext(compiled, { require: requireMock, exports: module.exports, module,
    console: { error() {} },
    window: { addEventListener: (name, listener) => listeners.set(name, listener), removeEventListener: (name, listener) => { if (listeners.get(name) === listener) listeners.delete(name); } },
  });
  const render = () => { cursor = 0; tree = module.exports.ContextProvider({ children: 'app' }); return tree.props.value; };
  const mount = () => { render(); while (effects.length) cleanups.push(effects.shift()()); };
  const settle = async () => { await tick(); return render(); };
  mount();
  return { render, settle, calls, errors, updates, listeners, expire: () => listeners.get('auth:expired')?.(), unmount: () => cleanups.forEach(fn => fn?.()) };
}

test('AUTH-CONTEXT-01: initial session lookup sets the user and completes loading', async () => {
  const pending = deferred();
  const h = contextHarness(() => pending.promise);
  assert.equal(h.render().isLoading, true);
  pending.resolve(response({ success: true, user: staleUser }));
  const context = await h.settle();
  assert.equal(context.user, staleUser);
  assert.equal(context.isLoading, false);
  assert.equal(h.calls[0].url, '/api/auth/session');
});

test('AUTH-CONTEXT-02: an unavailable initial lookup ends loading without inventing a session', async () => {
  const h = contextHarness(() => Promise.reject(new Error('offline')));
  const context = await h.settle();
  assert.equal(context.user, undefined);
  assert.equal(context.isLoading, false);
});

test('AUTH-CONTEXT-03: a delayed initial lookup cannot overwrite a later successful login', async () => {
  const pending = deferred();
  const h = contextHarness(() => pending.promise);
  const setUser = h.render().setUser;
  setUser(newUser);
  assert.equal(h.render().isLoading, false);
  assert.equal(h.render().setUser, setUser, 'The public dispatcher stays stable between renders');
  pending.resolve(response({ success: true, user: staleUser }));
  assert.equal((await h.settle()).user, newUser);
});

test('AUTH-CONTEXT-04: password reset or an expired-session event prevents late session restoration', async () => {
  for (const action of ['reset', 'expired']) {
    const pendingBody = deferred();
    const h = contextHarness(() => Promise.resolve({ ok: true, json: () => pendingBody.promise }));
    await h.settle();
    if (action === 'reset') h.render().setUser(undefined);
    else h.expire();
    pendingBody.resolve({ success: true, user: staleUser });
    const context = await h.settle();
    assert.equal(context.user, undefined);
    assert.equal(context.isLoading, false);
  }
});

test('AUTH-CONTEXT-05: successful logout is not undone by an older session lookup', async () => {
  const pending = deferred();
  const h = contextHarness(url => url.endsWith('/logout') ? Promise.resolve(response({ success: true })) : pending.promise);
  await h.render().logout();
  pending.resolve(response({ success: true, user: staleUser }));
  const context = await h.settle();
  assert.equal(context.user, undefined);
  assert.equal(context.isLoading, false);
  assert.equal(h.calls[1].method, 'POST');
});

test('AUTH-CONTEXT-06: setUser functional updates still use the current user and invalidate old lookups', async () => {
  const pending = deferred();
  const h = contextHarness(() => pending.promise);
  h.render().setUser(newUser);
  h.render().setUser(user => ({ ...user, fullname: 'Updated name' }));
  pending.resolve(response({ success: true, user: staleUser }));
  const context = await h.settle();
  assert.equal(context.user._id, newUser._id);
  assert.equal(context.user.fullname, 'Updated name');
});

test('AUTH-CONTEXT-07: unmount removes the expiry listener and ignores both late user and loading updates', async () => {
  const pending = deferred();
  const h = contextHarness(() => pending.promise);
  h.unmount();
  const before = h.updates.length;
  pending.resolve(response({ success: true, user: staleUser }));
  await h.settle();
  assert.equal(h.listeners.size, 0);
  assert.equal(h.updates.length, before);
});

test('AUTH-CONTEXT-08: failed logout preserves the signed-in user and reports the failure', async () => {
  const h = contextHarness(url => Promise.resolve(url.endsWith('/logout') ? response({}, 503) : response({ success: true, user: staleUser })));
  await h.settle();
  await h.render().logout();
  assert.equal(h.render().user, staleUser);
  assert.equal(h.errors.length, 1);
});
