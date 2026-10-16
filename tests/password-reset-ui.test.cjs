const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('../client/node_modules/typescript');

// Test real recovery component handlers with isolated React state and network
// responses. Browser acceptance separately verifies layout and email-link flow.
const response = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
const validToken = 'a'.repeat(64);
const waitable = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };

function harness(page, options = {}) {
  let cursor = 0;
  const slots = [], effects = [], calls = [], historyCalls = [], navigations = [], userUpdates = [];
  const hooks = {
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial;
      return [slots[index], value => { slots[index] = typeof value === 'function' ? value(slots[index]) : value; }];
    },
    useRef(initial) { const index = cursor++; return slots[index] ||= { current: initial }; },
    useEffect(fn) { const index = cursor++; if (!(index in slots)) { slots[index] = true; effects.push(fn); } },
  };
  const jsx = (type, props) => ({ type, props: props || {} });
  const module = { exports: {} };
  const location = { hash: options.hash ?? `#token=${validToken}`, pathname: '/reset-password', search: '?from=email' };
  const savedHistoryState = { idx: 2, usr: null, key: 'router-key' };
  const requireMock = name => {
    if (name === 'react') return hooks;
    if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'fragment' };
    if (name === 'react-router-dom') return { Link: 'a', useNavigate: () => (...args) => navigations.push(args) };
    if (name === 'lucide-react') return new Proxy({}, { get: (_, key) => `icon-${String(key)}` });
    if (name.endsWith('/PasswordRecoveryLayout')) return { __esModule: true, default: 'RecoveryLayout', recoveryInputClass: 'input', recoveryButtonClass: 'button' };
    if (name.endsWith('/apiFetch')) return { apiFetch: async (url, init) => {
      calls.push({ url, ...init });
      return options.fetch ? options.fetch(url, init) : response({ success: true });
    } };
    if (name.endsWith('/config')) return { API_BASE: '/api' };
    if (name.endsWith('/userContext')) return { useUser: () => ({ user: options.user, setUser: value => userUpdates.push(value) }) };
    throw new Error(`Unexpected dependency: ${name}`);
  };
  const source = fs.readFileSync(path.resolve(__dirname, `../client/src/pages/${page}.tsx`), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  vm.runInNewContext(compiled, { require: requireMock, exports: module.exports, module, URLSearchParams, TextEncoder,
    window: { location, history: { state: savedHistoryState, replaceState: (...args) => { historyCalls.push(args); location.hash = ''; } } },
  });
  let tree;
  const render = () => { cursor = 0; tree = module.exports.default(); return tree; };
  const nodes = () => {
    const found = [];
    function visit(node) {
      if (Array.isArray(node)) node.forEach(visit);
      else if (node?.props) { found.push(node); visit(node.props.children); }
    }
    visit(tree);
    return found;
  };
  const text = node => Array.isArray(node) ? node.map(text).join('') : node?.props ? `${node.props.title || ''}${node.props.description || ''}${text(node.props.children)}` : typeof node === 'string' ? node : '';
  const find = predicate => { const node = nodes().find(predicate); assert.ok(node, 'Expected control exists'); return node; };
  const change = (id, value) => { find(node => node.props.id === id).props.onChange({ target: { value } }); render(); };
  const submit = () => find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
  const effect = () => { while (effects.length) effects.shift()(); render(); };
  render();
  return { render, effect, calls, historyCalls, navigations, userUpdates, location, savedHistoryState, nodes, find, change, submit, text: () => text(tree) };
}

function passwords(h, password = 'new-password-123', confirm = password) {
  h.change('new-password', password);
  h.change('confirm-password', confirm);
}

test('RECOVERY-UI-01: invalid email is rejected before sending a reset request', async () => {
  const h = harness('ForgotPassword');
  for (const email of ['', 'wrong@', 'a'.repeat(255) + '@example.test']) {
    h.change('recovery-email', email); await h.submit(); h.render();
    assert.match(h.text(), /valid email/);
  }
  assert.equal(h.calls.length, 0);
});

test('RECOVERY-UI-02: request normalizes email and always presents a generic acknowledgement', async () => {
  const h = harness('ForgotPassword', { fetch: () => response({ success: true, message: 'Do not display account information from the response.' }) });
  h.change('recovery-email', '  MEMBER@Example.test  '); await h.submit(); h.render();
  assert.equal(h.calls[0].url, '/api/auth/forgot-password');
  assert.equal(h.calls[0].method, 'POST');
  assert.deepEqual(JSON.parse(h.calls[0].body), { email: 'member@example.test' });
  assert.match(h.text(), /If an account exists/);
  assert.equal(h.text().includes('Do not display account information'), false);
  assert.ok(h.nodes().some(node => node.props.role === 'status'));
  h.find(node => node.type === 'button').props.onClick(); h.render();
  assert.ok(h.nodes().some(node => node.type === 'form'));
});

test('RECOVERY-UI-03: repeated email submissions make one request while the form is busy', async () => {
  const pending = waitable();
  const h = harness('ForgotPassword', { fetch: () => pending.promise });
  h.change('recovery-email', 'admin@example.test');
  const first = h.submit(); await h.submit(); h.render();
  assert.equal(h.calls.length, 1);
  assert.equal(h.find(node => node.type === 'form').props['aria-busy'], true);
  assert.equal(h.find(node => node.type === 'input').props.disabled, true);
  pending.resolve(response({ success: true })); await first; h.render();
  assert.match(h.text(), /Check your email/);
});

test('RECOVERY-UI-04: unavailable email delivery is an error and a later retry can succeed', async () => {
  let offline = true;
  const h = harness('ForgotPassword', { fetch: () => offline ? response({ message: 'Password reset email is temporarily unavailable.' }, 503) : response({ success: true }) });
  h.change('recovery-email', 'admin@example.test'); await h.submit(); h.render();
  assert.match(h.text(), /temporarily unavailable/);
  assert.equal(h.text().includes('Check your email'), false);
  assert.ok(h.nodes().some(node => node.props.role === 'alert'));
  offline = false; await h.submit(); h.render();
  assert.match(h.text(), /Check your email/);
});

test('RECOVERY-UI-05: rate limit and network failures are recoverable and do not claim delivery', async () => {
  for (const fetch of [() => response({}, 429), () => { throw new Error('offline'); }]) {
    const h = harness('ForgotPassword', { fetch });
    h.change('recovery-email', 'admin@example.test'); await h.submit(); h.render();
    assert.ok(h.nodes().some(node => node.props.role === 'alert'));
    assert.equal(h.find(node => node.type === 'button' && node.props.type === 'submit').props.disabled, false);
    assert.equal(h.text().includes('Check your email'), false);
  }
});

test('RECOVERY-UI-06: token is captured from the fragment, scrubbed without losing router history, and kept for the request', async () => {
  const h = harness('ResetPassword');
  h.effect();
  assert.equal(h.historyCalls.length, 1);
  assert.equal(h.historyCalls[0][0], h.savedHistoryState);
  assert.equal(h.historyCalls[0][2], '/reset-password?from=email');
  assert.equal(h.location.hash, '');
  passwords(h); await h.submit(); h.render();
  assert.deepEqual(JSON.parse(h.calls[0].body), { token: validToken, password: 'new-password-123' });
  assert.equal(h.calls[0].url, '/api/auth/reset-password');
  assert.equal(h.calls[0].referrerPolicy, 'no-referrer');
  assert.equal(h.calls[0].url.includes(validToken), false);
});

test('RECOVERY-UI-07: missing or malformed reset tokens show a new-link action without a password form', () => {
  for (const hash of ['', '#token=bad', '#token=' + 'a'.repeat(65), '#token=' + 'g'.repeat(64), '#other=' + validToken]) {
    const h = harness('ResetPassword', { hash }); h.effect();
    assert.match(h.text(), /Request a new reset link/);
    assert.equal(h.nodes().some(node => node.type === 'form'), false);
    assert.equal(h.find(node => node.type === 'a').props.to, '/forgot-password');
    assert.equal(h.calls.length, 0);
  }
});

test('RECOVERY-UI-08: password length, UTF-8 byte limit, and confirmation are checked before the API', async () => {
  const h = harness('ResetPassword');
  for (const [password, confirmation, expected] of [['short', 'short', /at least 8/], ['🔐'.repeat(19), '🔐'.repeat(19), /too long/], ['valid-password', 'different-password', /do not match/]]) {
    passwords(h, password, confirmation); await h.submit(); h.render();
    assert.match(h.text(), expected);
  }
  assert.equal(h.calls.length, 0);
});

test('RECOVERY-UI-09: a successful password reset clears the form and requires normal sign-in', async () => {
  const h = harness('ResetPassword');
  passwords(h); await h.submit(); h.render();
  assert.match(h.text(), /Password updated/);
  assert.match(h.text(), /Please sign in again/);
  assert.equal(h.nodes().some(node => node.type === 'input'), false);
  assert.equal(h.calls.length, 1);
  assert.equal(h.navigations.length, 0);
});

test('RECOVERY-UI-10: an expired or used server token removes the password form and offers a new link', async () => {
  for (const result of [response({ message: 'Invalid or expired reset token' }, 400), response({ code: 'INVALID_RESET_TOKEN' }, 400), response({}, 410)]) {
    const h = harness('ResetPassword', { fetch: () => result });
    passwords(h); await h.submit(); h.render();
    assert.match(h.text(), /Request a new reset link/);
    assert.equal(h.nodes().some(node => node.type === 'form'), false);
    assert.equal(h.find(node => node.type === 'a').props.to, '/forgot-password');
  }
});

test('RECOVERY-UI-11: duplicate reset submissions make one request and a failed request can be retried', async () => {
  const pending = waitable(); let retry = false;
  const h = harness('ResetPassword', { fetch: () => retry ? response({ success: true }) : pending.promise });
  passwords(h); const first = h.submit(); await h.submit(); h.render();
  assert.equal(h.calls.length, 1);
  assert.equal(h.find(node => node.type === 'button' && node.props.type === 'submit').props.disabled, true);
  pending.resolve(response({ message: 'Service temporarily unavailable.' }, 503)); await first; h.render();
  assert.match(h.text(), /temporarily unavailable/);
  assert.equal(h.find(node => node.type === 'button' && node.props.type === 'submit').props.disabled, false);
  retry = true; await h.submit(); h.render();
  assert.match(h.text(), /Password updated/);
});

test('RECOVERY-UI-12: show/hide password control changes both password fields together', () => {
  const h = harness('ResetPassword');
  assert.ok(h.nodes().filter(node => node.type === 'input').every(node => node.props.type === 'password'));
  h.find(node => node.props['aria-label'] === 'Show passwords').props.onClick(); h.render();
  assert.ok(h.nodes().filter(node => node.type === 'input').every(node => node.props.type === 'text'));
  h.find(node => node.props['aria-label'] === 'Hide passwords').props.onClick(); h.render();
  assert.ok(h.nodes().filter(node => node.type === 'input').every(node => node.props.type === 'password'));
});

test('RECOVERY-UI-13: malformed successful HTTP responses never claim an email was sent or a password changed', async () => {
  for (const page of ['ForgotPassword', 'ResetPassword']) {
    const h = harness(page, { fetch: () => ({ ok: true, status: 200, json: async () => { throw new Error('Unexpected HTML'); } }) });
    if (page === 'ForgotPassword') h.change('recovery-email', 'member@example.test');
    else passwords(h);
    await h.submit(); h.render();
    assert.ok(h.nodes().some(node => node.props.role === 'alert'));
    assert.ok(h.nodes().some(node => node.type === 'form'));
    assert.equal(h.text().includes('Check your email'), false);
    assert.equal(h.text().includes('Password updated'), false);
  }
});

test('RECOVERY-UI-14: successful reset clears existing user and admin sessions; failed resets preserve current sign-in', async () => {
  for (const role of ['user', 'admin']) {
    let unavailable = true;
    const h = harness('ResetPassword', { user: { _id: 'signed-in-user', role }, fetch: () => unavailable ? response({ message: 'Unavailable' }, 503) : response({ success: true }) });
    passwords(h); await h.submit(); h.render();
    assert.equal(h.userUpdates.length, 0, 'A failed reset does not clear the current session');
    unavailable = false; await h.submit(); h.render();
    assert.deepEqual(h.userUpdates, [undefined], 'Back to sign in cannot redirect using a stale authenticated user');
    assert.match(h.text(), /Password updated/);
  }
});
