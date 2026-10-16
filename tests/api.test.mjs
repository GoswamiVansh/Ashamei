/**
 * Ashamei Foundation — Backend API test suite
 *
 * Zero-dependency runner (Node 18+ built-in fetch). Run against a live server:
 *
 *   node tests/api.test.mjs
 *   API=http://localhost:5000 node tests/api.test.mjs
 *
 * Every check maps to a numbered test case in tests/TEST-CASES.md.
 */

const API = (process.env.API || 'http://localhost:5000').replace(/\/$/, '');
const BASE = `${API}/api`;

const ADMIN = { email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD };
const USER = { email: process.env.TEST_USER_EMAIL, password: process.env.TEST_USER_PASSWORD };
if (process.env.ALLOW_LIVE_TESTS !== 'true' || !ADMIN.email || !ADMIN.password || !USER.email || !USER.password) {
  throw new Error('Live tests require ALLOW_LIVE_TESTS=true and dedicated TEST_ADMIN/USER_EMAIL/PASSWORD. Prefer npm test for an isolated database.');
}

/* -------------------------------------------------------------------------- */
/*                                  harness                                   */
/* -------------------------------------------------------------------------- */
const results = [];
let currentSuite = '';

const suite = (name) => {
  currentSuite = name;
  console.log(`\n\x1b[1m\x1b[36m${name}\x1b[0m`);
};

const record = (id, title, status, detail) => {
  results.push({ suite: currentSuite, id, title, status, detail });
  const mark =
    status === 'PASS' ? '\x1b[32mPASS\x1b[0m' :
    status === 'FAIL' ? '\x1b[31mFAIL\x1b[0m' :
    status === 'WARN' ? '\x1b[33mWARN\x1b[0m' : '\x1b[90mSKIP\x1b[0m';
  console.log(`  [${mark}] ${id} ${title}${detail ? `\n         └─ ${detail}` : ''}`);
};

/**
 * Assert-style check. `fn` returns true, or a string describing the failure.
 * A string starting with "SKIPPED" is not a defect — it means the case could
 * not run (usually the hourly write limiter after repeated suite runs).
 */
const check = async (id, title, fn, { warnOnly = false } = {}) => {
  try {
    const outcome = await fn();
    if (outcome === true) return record(id, title, 'PASS');
    if (String(outcome).startsWith('SKIPPED')) return record(id, title, 'SKIP', String(outcome));
    record(id, title, warnOnly ? 'WARN' : 'FAIL', String(outcome));
  } catch (err) {
    record(id, title, warnOnly ? 'WARN' : 'FAIL', `threw: ${err.message}`);
  }
};

/* -------------------------------------------------------------------------- */
/*                            cookie-aware http client                        */
/* -------------------------------------------------------------------------- */
class Session {
  constructor(label) {
    this.label = label;
    this.cookies = new Map();
  }

  /** Parse Set-Cookie headers, tracking name=value plus the raw attribute string. */
  absorb(res) {
    const raw = res.headers.getSetCookie?.() ?? [];
    for (const line of raw) {
      const [pair] = line.split(';');
      const idx = pair.indexOf('=');
      const name = pair.slice(0, idx).trim();
      const value = pair.slice(idx + 1).trim();
      if (value === '') this.cookies.delete(name);
      else this.cookies.set(name, { value, raw: line });
    }
  }

  header() {
    if (!this.cookies.size) return undefined;
    return [...this.cookies].map(([k, v]) => `${k}=${v.value}`).join('; ');
  }

  async request(method, path, { body, headers = {}, form } = {}) {
    const init = { method, headers: { 'X-Requested-With': 'XMLHttpRequest', ...headers }, redirect: 'manual' };
    const cookie = this.header();
    if (cookie) init.headers.Cookie = cookie;

    if (form) {
      init.body = form; // FormData — let fetch set the boundary
    } else if (body !== undefined) {
      init.headers['Content-Type'] = init.headers['Content-Type'] || 'application/json';
      init.body = typeof body === 'string' ? body : JSON.stringify(body);
    }

    const res = await fetch(`${BASE}${path}`, init);
    this.absorb(res);

    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = undefined; }
    return { status: res.status, headers: res.headers, json, text };
  }

  get(p, o) { return this.request('GET', p, o); }
  post(p, b, o) { return this.request('POST', p, { body: b, ...o }); }
  put(p, b, o) { return this.request('PUT', p, { body: b, ...o }); }
  patch(p, b, o) { return this.request('PATCH', p, { body: b, ...o }); }
  del(p, o) { return this.request('DELETE', p, o); }
}

const anon = new Session('anonymous');
const admin = new Session('admin');
const user = new Session('user');

/** State shared between suites. */
const state = {};

/* ========================================================================== */
/*                        1. HEALTH & INFRASTRUCTURE                          */
/* ========================================================================== */
async function suiteHealth() {
  suite('TC-INF — Health & infrastructure');

  await check('TC-INF-01', 'GET /api/health returns 200 with status ok', async () => {
    const r = await anon.get('/health');
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    if (r.json?.status !== 'ok') return `expected status "ok", got ${JSON.stringify(r.json)}`;
    state.env = r.json.env;
    return true;
  });

  await check('TC-INF-02', 'Server reports NODE_ENV', async () => {
    return state.env ? true : 'health payload carried no env field';
  });

  await check('TC-INF-03', 'x-powered-by header is suppressed', async () => {
    const r = await anon.get('/health');
    const h = r.headers.get('x-powered-by');
    return h ? `x-powered-by leaked: ${h}` : true;
  });

  await check('TC-INF-04', 'Helmet security headers present on API responses', async () => {
    const r = await anon.get('/health');
    const missing = ['x-content-type-options', 'content-security-policy', 'strict-transport-security']
      .filter((h) => !r.headers.get(h));
    return missing.length ? `missing headers: ${missing.join(', ')}` : true;
  });

  await check('TC-INF-05', 'Unknown route returns a JSON 404, not an HTML error page', async () => {
    const r = await anon.get('/definitely-not-a-route');
    if (r.status !== 404) return `expected 404, got ${r.status}`;
    return r.json?.success === false ? true : `expected JSON body, got: ${r.text.slice(0, 80)}`;
  });

  await check('TC-INF-06', 'Rate-limit headers advertised on /api routes', async () => {
    const r = await anon.get('/programs');
    return r.headers.get('ratelimit') || r.headers.get('ratelimit-limit')
      ? true
      : 'no RateLimit header on /api/programs';
  });
}

/* ========================================================================== */
/*                        2. AUTHENTICATION                                   */
/* ========================================================================== */
async function suiteAuth() {
  suite('TC-AUTH — Authentication');

  await check('TC-AUTH-01', 'Admin login with valid credentials returns 200 + admin role', async () => {
    const r = await admin.post('/auth/login', ADMIN);
    if (r.status !== 200) return `expected 200, got ${r.status}: ${r.text.slice(0, 120)}`;
    if (r.json?.user?.role !== 'admin') return `expected role "admin", got "${r.json?.user?.role}"`;
    state.adminId = r.json.user._id;
    return true;
  });

  await check('TC-AUTH-02', 'Login sets httpOnly accessToken + refreshToken cookies', async () => {
    const at = admin.cookies.get('accessToken');
    const rt = admin.cookies.get('refreshToken');
    if (!at || !rt) return `cookies present: ${[...admin.cookies.keys()].join(', ') || 'none'}`;
    if (!/HttpOnly/i.test(at.raw)) return 'accessToken is not HttpOnly';
    if (!/HttpOnly/i.test(rt.raw)) return 'refreshToken is not HttpOnly';
    return true;
  });

  await check('TC-AUTH-03', 'Login response body never contains the password hash', async () => {
    const r = await admin.get('/auth/me');
    return /password/i.test(r.text) ? `password field leaked: ${r.text.slice(0, 200)}` : true;
  });

  await check('TC-AUTH-04', 'User login with the supplied credentials returns 200 + user role', async () => {
    const r = await user.post('/auth/login', USER);
    if (r.status === 200) {
      if (r.json?.user?.role !== 'user') return `expected role "user", got "${r.json?.user?.role}"`;
      state.userId = r.json.user._id;
      state.userLabel = USER.email;
      return true;
    }
    // Fall back to a self-provisioned donor account so the rest of the
    // user-side suite still runs; the credential mismatch is the finding.
    const email = `qa-donor-${Date.now()}@example.com`;
    const signup = await user.post('/auth/signup', { email, password: 'QaDonor!2026', fullname: 'QA Donor' });
    if (signup.status === 201) {
      state.userId = signup.json.user._id;
      state.userLabel = email;
      state.fallbackUser = { email, password: 'QaDonor!2026' };
    }
    return `login as ${USER.email} returned ${r.status} (${r.json?.message}) — that account exists but the supplied password is not its password. Suite continued as ${state.userLabel || 'ANONYMOUS'}.`;
  });

  await check('TC-AUTH-05', 'Wrong password is rejected with 401', async () => {
    const s = new Session('bad-pw');
    const r = await s.post('/auth/login', { email: ADMIN.email, password: 'wrong-password-xyz' });
    if (r.status === 429) return 'SKIPPED — auth rate limiter already engaged';
    return r.status === 401 ? true : `expected 401, got ${r.status}`;
  });

  await check('TC-AUTH-06', 'Unknown email is rejected with 401 (no user enumeration)', async () => {
    const s = new Session('unknown');
    const r = await s.post('/auth/login', { email: `nobody-${Date.now()}@example.com`, password: 'x' });
    if (r.status === 429) return 'SKIPPED — auth rate limiter already engaged';
    if (r.status !== 401) return `expected 401, got ${r.status}`;
    return /invalid credentials/i.test(r.json?.message || '')
      ? true
      : `message reveals detail: "${r.json?.message}"`;
  });

  await check('TC-AUTH-07', 'Missing fields on login return 400', async () => {
    const s = new Session('empty');
    const r = await s.post('/auth/login', { email: ADMIN.email });
    if (r.status === 429) return 'SKIPPED — auth rate limiter already engaged';
    return r.status === 400 ? true : `expected 400, got ${r.status}`;
  });

  await check('TC-AUTH-08', 'GET /auth/me without a cookie returns 401', async () => {
    const r = await anon.get('/auth/me');
    return r.status === 401 ? true : `expected 401, got ${r.status}`;
  });

  await check('TC-AUTH-09', 'GET /auth/me with a forged token returns 401', async () => {
    const s = new Session('forged');
    const r = await s.request('GET', '/auth/me', {
      headers: { Cookie: 'accessToken=eyJhbGciOiJIUzI1NiJ9.eyJfaWQiOiJmYWtlIiwicm9sZSI6ImFkbWluIn0.forged' },
    });
    return r.status === 401 ? true : `expected 401, got ${r.status}`;
  });

  await check('TC-AUTH-10', 'POST /auth/refresh issues a working access token', async () => {
    const r = await user.post('/auth/refresh', {});
    if (r.status === 429) return 'SKIPPED — auth rate limiter already engaged';
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    const me = await user.get('/auth/me');
    return me.status === 200 ? true : `session unusable after refresh (HTTP ${me.status})`;
  });

  await check('TC-AUTH-10b', 'Refreshing twice within a second yields a distinct token', async () => {
    const before = user.cookies.get('accessToken')?.value;
    await user.post('/auth/refresh', {});
    const after = user.cookies.get('accessToken')?.value;
    return after && after !== before
      ? true
      : 'the JWT payload carries only a whole-second `iat`, so a same-second refresh re-issues a byte-identical token (cosmetic, not a security defect)';
  }, { warnOnly: true });

  await check('TC-AUTH-11', 'POST /auth/refresh without a cookie returns 401', async () => {
    const s = new Session('no-rt');
    const r = await s.post('/auth/refresh', {});
    if (r.status === 429) return 'SKIPPED — auth rate limiter already engaged';
    return r.status === 401 ? true : `expected 401, got ${r.status}`;
  });

  await check('TC-AUTH-12', 'Signup rejects a duplicate email with 400', async () => {
    const s = new Session('dupe');
    const r = await s.post('/auth/signup', { email: USER.email, password: 'abcdef', fullname: 'Dupe' });
    if (r.status === 429) return 'SKIPPED — auth rate limiter already engaged';
    return r.status === 400 ? true : `expected 400, got ${r.status}: ${r.text.slice(0, 120)}`;
  });

  await check('TC-AUTH-13', 'Signup always assigns role "user" even if role=admin is posted', async () => {
    const s = new Session('escalate');
    const email = `pentest-${Date.now()}@example.com`;
    const r = await s.post('/auth/signup', {
      email, password: 'abcdef123', fullname: 'Privilege Test', role: 'admin',
    });
    if (r.status === 429) return 'SKIPPED — auth rate limiter already engaged';
    if (r.status !== 201) return `expected 201, got ${r.status}: ${r.text.slice(0, 120)}`;
    state.throwawayEmail = email;
    state.throwawaySession = s;
    return r.json?.user?.role === 'user' ? true : `PRIVILEGE ESCALATION: role="${r.json?.user?.role}"`;
  });

  await check('TC-AUTH-14', 'Signup accepts a 1-character password (no strength policy)', async () => {
    const s = new Session('weak');
    const r = await s.post('/auth/signup', {
      email: `weak-${Date.now()}@example.com`, password: 'a', fullname: 'Weak Pass',
    });
    if (r.status === 429) return 'SKIPPED — auth rate limiter already engaged';
    return r.status >= 400
      ? true
      : `server accepted a 1-char password (HTTP ${r.status}) — no minimum-length policy on signup`;
  }, { warnOnly: true });

  await check('TC-AUTH-15', 'Signup rejects a malformed email address', async () => {
    const s = new Session('bademail');
    // Unique but still malformed, so a duplicate-email 400 cannot be mistaken for validation.
    const r = await s.post('/auth/signup', {
      email: `not-an-email-${Date.now()}`, password: 'abcdef123', fullname: 'Bad Email',
    });
    if (r.status === 429) return 'SKIPPED — auth rate limiter already engaged';
    return r.status >= 400
      ? true
      : `server accepted "not-an-email" as an email address (HTTP ${r.status}) — no format validation`;
  }, { warnOnly: true });

  await check('TC-AUTH-16', 'Logout clears both auth cookies', async () => {
    const s = new Session('logout');
    const login = await s.post('/auth/login', state.fallbackUser || USER);
    if (login.status === 429) return 'SKIPPED — auth rate limiter already engaged';
    if (login.status !== 200) return `setup login failed: ${login.status}`;
    await s.post('/auth/logout', {});
    const me = await s.get('/auth/me');
    return me.status === 401 ? true : `session still valid after logout (HTTP ${me.status})`;
  });
}

/* ========================================================================== */
/*                        3. AUTHORIZATION BOUNDARIES                         */
/* ========================================================================== */
async function suiteAuthz() {
  suite('TC-AUTHZ — Role & ownership boundaries');

  const adminOnlyGets = [
    ['/admin/reels', 'Reels'],
    ['/admin/resources', 'Resources'],
    ['/admin/reviews', 'Reviews'],
    ['/admin/blogs', 'Blogs'],
    ['/donate', 'Donations'],
    ['/donate/analytics', 'Donation analytics'],
    ['/applications', 'Applications'],
    ['/contact', 'Contact submissions'],
    ['/volunteer', 'Volunteer submissions'],
    ['/partnership', 'Partnership submissions'],
    ['/csr', 'CSR submissions'],
  ];

  let n = 0;
  for (const [path, label] of adminOnlyGets) {
    n += 1;
    const id = `TC-AUTHZ-${String(n).padStart(2, '0')}`;
    await check(id, `${label} (GET ${path}) — anonymous 401, user 403, admin 200`, async () => {
      const a = await anon.get(path);
      if (a.status !== 401) return `anonymous got ${a.status}, expected 401`;
      const u = await user.get(path);
      if (u.status !== 403) return `authenticated non-admin got ${u.status}, expected 403`;
      const ad = await admin.get(path);
      if (ad.status !== 200) return `admin got ${ad.status}, expected 200: ${ad.text.slice(0, 120)}`;
      return true;
    });
  }

  await check('TC-AUTHZ-12', 'Non-admin cannot create a reel (POST /admin/reels)', async () => {
    const r = await user.post('/admin/reels', { title: 'unauthorized reel' });
    return r.status === 403 ? true : `expected 403, got ${r.status}`;
  });

  await check('TC-AUTHZ-13', 'Non-admin cannot delete a reel (DELETE /admin/reels/:id)', async () => {
    const r = await user.del('/admin/reels/000000000000000000000000');
    return r.status === 403 ? true : `expected 403, got ${r.status}`;
  });

  await check('TC-AUTHZ-14', 'Non-admin cannot change application status', async () => {
    const r = await user.patch('/applications/000000000000000000000000/status', { status: 'Approved' });
    return r.status === 403 ? true : `expected 403, got ${r.status}`;
  });

  await check('TC-AUTHZ-15', 'Non-admin cannot overwrite the blog banner', async () => {
    const r = await user.put('/blog-banner', { title: 'hijacked' });
    return r.status === 403 ? true : `expected 403, got ${r.status}`;
  });

  await check('TC-AUTHZ-16', 'Donor history endpoint requires authentication', async () => {
    const r = await anon.get('/donate/my');
    return r.status === 401 ? true : `expected 401, got ${r.status}`;
  });

  await check('TC-AUTHZ-17', 'IDOR — user cannot read another donor\'s donation by id', async () => {
    const all = await admin.get('/donate');
    const list = all.json?.data || [];
    const foreign = list.find((d) => !d.userId || String(d.userId) !== String(state.userId));
    if (!foreign) return 'SKIPPED — no foreign donation available to probe';
    const r = await user.get(`/donate/my/${foreign._id}`);
    return r.status === 404 ? true : `expected 404, got ${r.status}: ${r.text.slice(0, 120)}`;
  });
}

/* ========================================================================== */
/*                        4. INPUT VALIDATION & INJECTION                     */
/* ========================================================================== */
async function suiteSecurity() {
  suite('TC-SEC — Injection & input handling');

  await check('TC-SEC-01', 'NoSQL operator injection cannot bypass login', async () => {
    const s = new Session('nosql');
    const r = await s.post('/auth/login', { email: { $ne: null }, password: { $ne: null } });
    if (r.status === 429) return 'SKIPPED — auth rate limiter already engaged';
    state.nosqlStatus = r.status;
    return r.status === 200 ? 'CRITICAL: authentication bypassed via $ne operator injection' : true;
  });

  await check('TC-SEC-01b', 'NoSQL injection attempt is rejected cleanly (4xx, not 500)', async () => {
    if (state.nosqlStatus === undefined) return 'SKIPPED — TC-SEC-01 did not run';
    return state.nosqlStatus < 500
      ? true
      : `login returns ${state.nosqlStatus}; the stripped operator leaves email={} which Mongoose rejects as a CastError — blocked, but it surfaces as a server error instead of a 400`;
  }, { warnOnly: true });

  await check('TC-SEC-02', 'Dotted-key injection is stripped from request bodies', async () => {
    const s = new Session('dotkey');
    const r = await s.post('/auth/login', { 'email.$ne': null, password: 'x' });
    if (r.status === 429) return 'SKIPPED — auth rate limiter already engaged';
    return r.status === 400 ? true : `expected 400 (field stripped), got ${r.status}`;
  });

  await check('TC-SEC-03', 'ReDoS-shaped search input does not hang the blog search', async () => {
    const evil = encodeURIComponent('(a+)+$' + 'a'.repeat(60));
    const t0 = Date.now();
    const r = await admin.get(`/admin/blogs?search=${evil}`);
    const ms = Date.now() - t0;
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    return ms < 3000 ? true : `search took ${ms}ms — regex is not escaped`;
  });

  await check('TC-SEC-04', 'Malformed ObjectId returns a 4xx, not a 500', async () => {
    const r = await admin.patch('/applications/not-a-valid-id/status', { status: 'Approved' });
    return r.status < 500
      ? true
      : `expected 4xx for a malformed id, got ${r.status} — CastError surfaces as a server error`;
  });

  await check('TC-SEC-05', 'Malformed donation id returns a 4xx, not a 500', async () => {
    const r = await user.get('/donate/my/not-a-valid-id');
    return r.status < 500
      ? true
      : `expected 4xx for a malformed id, got ${r.status} — CastError surfaces as a server error`;
  });

  await check('TC-SEC-06', 'Oversized JSON body is rejected (1mb express limit)', async () => {
    const s = new Session('big');
    const r = await s.post('/newsletter', { email: 'a@b.com', pad: 'x'.repeat(1_200_000) });
    return [413, 400, 500].includes(r.status)
      ? true
      : `expected the body-size limit to reject this, got ${r.status}`;
  });

  await check('TC-SEC-07', 'Stored XSS payload is not reflected as executable HTML', async () => {
    const payload = '<img src=x onerror=alert(1)>';
    const r = await anon.post('/applications', {
      name: payload, email: 'xss@example.com', phone: '9999999999',
      pillar: 'Health', description: 'xss probe',
    });
    if (r.status === 429) return 'SKIPPED — write rate limiter engaged';
    if (r.status !== 201) return `setup failed: HTTP ${r.status}`;
    state.xssApplicationId = r.json?.data?._id;
    const ct = r.headers.get('content-type') || '';
    return ct.includes('application/json')
      ? true
      : `response served as ${ct} — payload could execute`;
  });

  await check('TC-SEC-08', 'Directory listing of /uploads is blocked', async () => {
    const r = await fetch(`${API}/uploads/`);
    return [403, 404].includes(r.status) ? true : `expected 403/404, got ${r.status}`;
  });

  await check('TC-SEC-09', 'Dotfile probe under /uploads is denied', async () => {
    const r = await fetch(`${API}/uploads/.env`);
    return [403, 404].includes(r.status) ? true : `expected 403/404, got ${r.status}`;
  });

  await check('TC-SEC-10', 'Path traversal via /uploads is blocked', async () => {
    const r = await fetch(`${API}/uploads/..%2f..%2fpackage.json`);
    if (r.status === 200) {
      const body = await r.text();
      if (body.includes('ashamei-server')) return 'CRITICAL: traversal served package.json';
    }
    return [400, 403, 404].includes(r.status) ? true : `unexpected status ${r.status}`;
  });

  await check('TC-SEC-11', 'CORS rejects an unlisted origin', async () => {
    const r = await fetch(`${BASE}/health`, { headers: { Origin: 'https://evil.example.com' } });
    const acao = r.headers.get('access-control-allow-origin');
    if (!acao) return true;
    return acao === 'https://evil.example.com'
      ? 'CRITICAL: arbitrary origin reflected in Access-Control-Allow-Origin'
      : true;
  });

  await check('TC-SEC-12', 'Server error responses do not leak stack traces in production mode', async () => {
    if (state.env === 'production') {
      const r = await anon.get('/definitely-not-a-route');
      return r.text.includes('at ') ? 'stack trace leaked' : true;
    }
    return `SKIPPED — server is running in "${state.env}" mode; verify again with NODE_ENV=production`;
  }, { warnOnly: true });

  await check('TC-SEC-13', 'Signup error handler does not return a stack trace to the client', async () => {
    const src = await import('node:fs').then((fs) =>
      fs.promises.readFile(new URL('../server/src/routes/auth.ts', import.meta.url), 'utf8')
    );
    return /stack:\s*error\.stack/.test(src)
      ? 'POST /auth/signup returns `stack: error.stack` in its 500 body (server/src/routes/auth.ts:42)'
      : true;
  });
}

/* ========================================================================== */
/*                        5. PUBLIC ENDPOINTS                                 */
/* ========================================================================== */
async function suitePublic() {
  suite('TC-PUB — Public endpoints');

  await check('TC-PUB-01', 'GET /programs returns the programme list', async () => {
    const r = await anon.get('/programs');
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    const data = r.json?.data ?? r.json;
    if (!Array.isArray(data) || data.length === 0) return 'empty or non-array programme list';
    state.programSlug = data[0].slug;
    return true;
  });

  await check('TC-PUB-02', 'GET /programs/:slug returns a single programme', async () => {
    if (!state.programSlug) return 'SKIPPED — no slug from TC-PUB-01';
    const r = await anon.get(`/programs/${state.programSlug}`);
    return r.status === 200 ? true : `expected 200, got ${r.status}`;
  });

  await check('TC-PUB-03', 'GET /programs/:slug with an unknown slug returns 404', async () => {
    const r = await anon.get('/programs/no-such-programme-xyz');
    return r.status === 404 ? true : `expected 404, got ${r.status}`;
  });

  await check('TC-PUB-04', 'GET /blogs returns published posts with pagination metadata', async () => {
    const r = await anon.get('/blogs?page=1&limit=5');
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    const data = r.json?.data ?? r.json?.blogs;
    if (!Array.isArray(data)) return `expected an array, got ${JSON.stringify(r.json).slice(0, 120)}`;
    state.publicBlog = data[0];
    return true;
  });

  await check('TC-PUB-05', 'GET /blogs never exposes pending or rejected posts', async () => {
    const r = await anon.get('/blogs?limit=50');
    const data = r.json?.data ?? [];
    const leaked = data.filter((b) => b.status && !['approved', 'published'].includes(String(b.status).toLowerCase()));
    return leaked.length === 0
      ? true
      : `unapproved posts visible publicly: ${leaked.map((b) => `${b.slug}(${b.status})`).join(', ')}`;
  });

  await check('TC-PUB-06', 'GET /blogs/:slug returns a post detail', async () => {
    if (!state.publicBlog?.slug) return 'SKIPPED — no published post available';
    const r = await anon.get(`/blogs/${state.publicBlog.slug}`);
    return r.status === 200 ? true : `expected 200, got ${r.status}`;
  });

  await check('TC-PUB-07', 'GET /blogs/:slug with an unknown slug returns 404', async () => {
    const r = await anon.get('/blogs/no-such-post-xyz-123');
    return r.status === 404 ? true : `expected 404, got ${r.status}`;
  });

  await check('TC-PUB-08', 'GET /blog-banner is publicly readable', async () => {
    const r = await anon.get('/blog-banner');
    return r.status === 200 ? true : `expected 200, got ${r.status}`;
  });

  await check('TC-PUB-09', 'POST /contact accepts a valid enquiry', async () => {
    const r = await anon.post('/contact', {
      name: 'QA Contact', email: 'qa-contact@example.com',
      subject: 'Automated test', message: 'Submitted by the API test suite.',
    });
    if (r.status === 429) return 'SKIPPED — write rate limiter engaged';
    return [200, 201].includes(r.status) ? true : `expected 201, got ${r.status}: ${r.text.slice(0, 120)}`;
  });

  await check('TC-PUB-10', 'POST /contact rejects a submission with missing fields', async () => {
    const r = await anon.post('/contact', { name: 'QA' });
    if (r.status === 429) return 'SKIPPED — write rate limiter engaged';
    return r.status === 400 ? true : `expected 400, got ${r.status}`;
  });

  await check('TC-PUB-11', 'POST /newsletter accepts a subscription', async () => {
    const r = await anon.post('/newsletter', { email: `qa-news-${Date.now()}@example.com` });
    return [200, 201].includes(r.status) ? true : `expected 201, got ${r.status}: ${r.text.slice(0, 120)}`;
  });

  await check('TC-PUB-12', 'POST /newsletter rejects a malformed email', async () => {
    const r = await anon.post('/newsletter', { email: 'not-an-email' });
    return r.status >= 400 ? true : `accepted "not-an-email" (HTTP ${r.status})`;
  }, { warnOnly: true });

  await check('TC-PUB-13', 'POST /volunteer accepts a valid application', async () => {
    const r = await anon.post('/volunteer', {
      firstName: 'QA', lastName: 'Volunteer', email: 'qa-vol@example.com',
      phone: '9876543210', city: 'Test City', interests: ['Education'],
      availability: 'Weekends', message: 'Submitted by the API test suite.',
    });
    if (r.status === 429) return 'SKIPPED — write rate limiter engaged';
    return [200, 201].includes(r.status) ? true : `expected 201, got ${r.status}: ${r.text.slice(0, 160)}`;
  });

  await check('TC-PUB-14', 'POST /newsletter has no write rate limiter (abuse surface)', async () => {
    const src = await import('node:fs').then((fs) =>
      fs.promises.readFile(new URL('../server/src/routes/newsletter.ts', import.meta.url), 'utf8')
    );
    return /writeLimiter/.test(src)
      ? true
      : 'POST /api/newsletter is unauthenticated and unthrottled — only the 600/15min global cap applies';
  }, { warnOnly: true });
}

/* ========================================================================== */
/*                        6. DONATIONS                                        */
/* ========================================================================== */
async function suiteDonations() {
  suite('TC-DON — Donation flow');

  await check('TC-DON-01', 'Anonymous donation intent is accepted', async () => {
    const r = await anon.post('/donate', {
      firstName: 'QA', lastName: 'Anon', email: 'qa-anon@example.com',
      phone: '9000000001', amount: 500, frequency: 'one-time', program: 'General Fund',
    });
    if (r.status === 429) return 'SKIPPED — write rate limiter engaged';
    if (r.status !== 201) return `expected 201, got ${r.status}: ${r.text.slice(0, 160)}`;
    return r.json?.data?.status === 'pending' ? true : `expected status "pending", got "${r.json?.data?.status}"`;
  });

  await check('TC-DON-02', 'Donation without required fields returns 400', async () => {
    const r = await anon.post('/donate', { firstName: 'QA', amount: 100 });
    if (r.status === 429) return 'SKIPPED — write rate limiter engaged';
    return r.status === 400 ? true : `expected 400, got ${r.status}`;
  });

  await check('TC-DON-03', 'Authenticated donation is linked to the donor account', async () => {
    const r = await user.post('/donate', {
      firstName: 'QA', lastName: 'Donor', email: state.userLabel || USER.email,
      phone: '9000000002', amount: 1500, frequency: 'one-time', program: 'Education',
    });
    if (r.status === 429) return 'SKIPPED — write rate limiter engaged';
    if (r.status !== 201) return `expected 201, got ${r.status}: ${r.text.slice(0, 160)}`;
    state.donationId = r.json?.data?._id;
    return r.json?.data?.userId ? true : 'donation was saved without a userId — it will not appear in My Donations';
  });

  await check('TC-DON-04', 'Negative donation amount is rejected', async () => {
    const r = await anon.post('/donate', {
      firstName: 'QA', lastName: 'Negative', email: 'qa-neg@example.com', amount: -5000,
    });
    if (r.status === 429) return 'SKIPPED — write rate limiter engaged';
    return r.status >= 400
      ? true
      : `server accepted a donation of -5000 (HTTP ${r.status}) — no minimum-amount validation`;
  }, { warnOnly: true });

  await check('TC-DON-05', 'Non-numeric donation amount is rejected', async () => {
    const r = await anon.post('/donate', {
      firstName: 'QA', lastName: 'NaN', email: 'qa-nan@example.com', amount: 'one thousand',
    });
    if (r.status === 429) return 'SKIPPED — write rate limiter engaged';
    return r.status >= 400 ? true : `server accepted a non-numeric amount (HTTP ${r.status})`;
  });

  await check('TC-DON-06', 'GET /donate/my returns only the caller\'s own donations', async () => {
    const r = await user.get('/donate/my?page=1&limit=10');
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    const rows = r.json?.data || [];
    const foreign = rows.filter((d) => String(d.userId) !== String(state.userId));
    return foreign.length === 0 ? true : `LEAK: ${foreign.length} donations belonging to other users returned`;
  });

  await check('TC-DON-07', 'GET /donate/my/summary returns aggregate donor stats', async () => {
    const r = await user.get('/donate/my/summary');
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    const d = r.json?.data;
    return d && typeof d.totalDonated === 'number' ? true : `unexpected payload: ${JSON.stringify(d).slice(0, 120)}`;
  });

  await check('TC-DON-08', 'GET /donate/my/recurring returns the recurring plan list', async () => {
    const r = await user.get('/donate/my/recurring');
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    return Array.isArray(r.json?.data) ? true : 'expected an array';
  });

  await check('TC-DON-09', 'GET /donate/my/:id returns the donor\'s own donation detail', async () => {
    if (!state.donationId) return 'SKIPPED — no donation created in TC-DON-03';
    const r = await user.get(`/donate/my/${state.donationId}`);
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    return r.json?.data?.donation ? true : 'detail payload missing the donation object';
  });

  await check('TC-DON-10', 'GET /donate/analytics returns the admin dashboard aggregates', async () => {
    const r = await admin.get('/donate/analytics');
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    const d = r.json?.data;
    const required = ['summary', 'categoryBreakdown', 'monthlyTrend', 'statusBreakdown', 'recentDonations'];
    const missing = required.filter((k) => d?.[k] === undefined);
    return missing.length === 0 ? true : `missing analytics sections: ${missing.join(', ')}`;
  });

  await check('TC-DON-11', 'Donation pagination caps the page size at 50', async () => {
    const r = await user.get('/donate/my?limit=9999');
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    return r.json?.meta?.limit <= 50 ? true : `limit was not clamped: ${r.json?.meta?.limit}`;
  });

  await check('TC-DON-12', 'No payment gateway is wired — donations never reach "completed"', async () => {
    const r = await admin.get('/donate');
    const rows = r.json?.data || [];
    const completed = rows.filter((d) => d.status === 'completed');
    return completed.length > 0
      ? true
      : `all ${rows.length} donation records are non-completed; /api/webhooks/payment is a stub, so no money is actually collected`;
  }, { warnOnly: true });

  await check('TC-DON-13', 'Payment webhook stub accepts unsigned requests', async () => {
    const r = await anon.post('/webhooks/payment', { event: 'payment.captured', forged: true });
    return r.status === 200
      ? 'POST /api/webhooks/payment returns 200 for any unsigned body — must verify a provider signature before go-live'
      : true;
  }, { warnOnly: true });
}

/* ========================================================================== */
/*                        7. BENEFICIARY APPLICATIONS                         */
/* ========================================================================== */
async function suiteApplications() {
  suite('TC-APP — Beneficiary applications');

  await check('TC-APP-01', 'Public application submission is accepted', async () => {
    const r = await anon.post('/applications', {
      name: 'QA Applicant', email: 'qa-applicant@example.com', phone: '9000000003',
      pillar: 'Education', description: 'Submitted by the API test suite.',
    });
    if (r.status === 429) return 'SKIPPED — write rate limiter engaged';
    if (r.status !== 201) return `expected 201, got ${r.status}: ${r.text.slice(0, 160)}`;
    state.applicationId = r.json?.data?._id;
    return true;
  });

  await check('TC-APP-02', 'Application with missing fields returns 400', async () => {
    const r = await anon.post('/applications', { name: 'QA' });
    if (r.status === 429) return 'SKIPPED — write rate limiter engaged';
    return r.status === 400 ? true : `expected 400, got ${r.status}`;
  });

  await check('TC-APP-03', 'New applications default to status "Pending"', async () => {
    if (!state.applicationId) return 'SKIPPED — no application from TC-APP-01';
    const r = await admin.get('/applications');
    const row = (r.json?.data || []).find((a) => a._id === state.applicationId);
    if (!row) return 'created application not visible to admin';
    return row.status === 'Pending' ? true : `expected "Pending", got "${row.status}"`;
  });

  await check('TC-APP-04', 'Admin can move an application to Approved', async () => {
    if (!state.applicationId) return 'SKIPPED — no application from TC-APP-01';
    const r = await admin.patch(`/applications/${state.applicationId}/status`, { status: 'Approved' });
    if (r.status !== 200) return `expected 200, got ${r.status}: ${r.text.slice(0, 120)}`;
    return r.json?.data?.status === 'Approved' ? true : `status did not change: ${r.json?.data?.status}`;
  });

  await check('TC-APP-05', 'Invalid status values are rejected with 400', async () => {
    if (!state.applicationId) return 'SKIPPED — no application from TC-APP-01';
    const r = await admin.patch(`/applications/${state.applicationId}/status`, { status: 'Hacked' });
    return r.status === 400 ? true : `expected 400, got ${r.status}`;
  });

  await check('TC-APP-06', 'Status update on a non-existent application returns 404', async () => {
    const r = await admin.patch('/applications/000000000000000000000000/status', { status: 'Reviewed' });
    return r.status === 404 ? true : `expected 404, got ${r.status}`;
  });
}

/* ========================================================================== */
/*                        8. BLOG WORKFLOW                                    */
/* ========================================================================== */
async function suiteBlogs() {
  suite('TC-BLOG — Blog authoring & moderation');

  await check('TC-BLOG-01', 'Authenticated user can submit a blog post', async () => {
    const r = await user.post('/blogs', {
      title: `QA Test Post ${Date.now()}`,
      category: 'Healthcare',
      content: '<p>Written by the API test suite.</p>',
      excerpt: 'API test suite post.',
      tags: ['qa', 'automated'],
    });
    if (r.status !== 201) return `expected 201, got ${r.status}: ${r.text.slice(0, 160)}`;
    state.blogId = r.json?.data?._id;
    state.blogSlug = r.json?.data?.slug;
    return true;
  });

  await check('TC-BLOG-02', 'User-submitted posts enter the queue as "pending"', async () => {
    if (!state.blogId) return 'SKIPPED — no post from TC-BLOG-01';
    const r = await user.get('/blogs/me');
    const row = (r.json?.data ?? r.json?.blogs ?? []).find((b) => b._id === state.blogId);
    if (!row) return 'created post not returned by GET /blogs/me';
    return String(row.status).toLowerCase() === 'pending'
      ? true
      : `expected "pending", got "${row.status}"`;
  });

  await check('TC-BLOG-03', 'A pending post is not visible on the public blog list', async () => {
    if (!state.blogSlug) return 'SKIPPED — no post from TC-BLOG-01';
    const r = await anon.get(`/blogs/${state.blogSlug}`);
    return r.status === 404 ? true : `pending post is publicly readable (HTTP ${r.status})`;
  });

  await check('TC-BLOG-04', 'Anonymous user cannot create a post', async () => {
    const r = await anon.post('/blogs', { title: 'Anonymous post', category: 'Healthcare', content: 'x' });
    return r.status === 401 ? true : `expected 401, got ${r.status}`;
  });

  await check('TC-BLOG-05', 'Admin sees the pending post in the moderation queue', async () => {
    if (!state.blogId) return 'SKIPPED — no post from TC-BLOG-01';
    const r = await admin.get('/admin/blogs?status=pending&limit=50');
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    const found = (r.json?.data || []).some((b) => b._id === state.blogId);
    return found ? true : 'pending post missing from the admin queue';
  });

  await check('TC-BLOG-06', 'Admin can approve a pending post', async () => {
    if (!state.blogId) return 'SKIPPED — no post from TC-BLOG-01';
    const r = await admin.patch(`/admin/blogs/${state.blogId}`, { status: 'approved' });
    if (r.status !== 200) return `expected 200, got ${r.status}: ${r.text.slice(0, 120)}`;
    return String(r.json?.editedBlog?.status).toLowerCase() === 'approved'
      ? true
      : `status after approval: ${r.json?.editedBlog?.status}`;
  });

  await check('TC-BLOG-07', 'An approved post becomes publicly readable', async () => {
    if (!state.blogSlug) return 'SKIPPED — no post from TC-BLOG-01';
    const r = await anon.get(`/blogs/${state.blogSlug}`);
    return r.status === 200 ? true : `expected 200 after approval, got ${r.status}`;
  });

  await check('TC-BLOG-08', 'Authenticated user can like and un-like a post', async () => {
    if (!state.blogId) return 'SKIPPED — no post from TC-BLOG-01';
    const on = await user.post(`/blogs/${state.blogId}/like`, {});
    if (on.status !== 200) return `like failed: HTTP ${on.status}`;
    const off = await user.post(`/blogs/${state.blogId}/like`, {});
    if (off.status !== 200) return `un-like failed: HTTP ${off.status}`;
    return on.json?.isLiked === true && off.json?.isLiked === false
      ? true
      : `like toggle did not invert: ${on.json?.isLiked} → ${off.json?.isLiked}`;
  });

  await check('TC-BLOG-09', 'Anonymous user cannot like a post', async () => {
    if (!state.blogId) return 'SKIPPED — no post from TC-BLOG-01';
    const r = await anon.post(`/blogs/${state.blogId}/like`, {});
    return r.status === 401 ? true : `expected 401, got ${r.status}`;
  });

  await check('TC-BLOG-10', 'Authenticated user can comment on a post', async () => {
    if (!state.blogId) return 'SKIPPED — no post from TC-BLOG-01';
    const r = await user.post(`/blogs/${state.blogId}/comment`, { text: 'Comment from the API test suite.' });
    return r.status === 201 ? true : `expected 201, got ${r.status}: ${r.text.slice(0, 120)}`;
  });

  await check('TC-BLOG-11', 'Empty comment text is rejected with 400', async () => {
    if (!state.blogId) return 'SKIPPED — no post from TC-BLOG-01';
    const r = await user.post(`/blogs/${state.blogId}/comment`, { text: '' });
    return r.status === 400 ? true : `expected 400, got ${r.status}`;
  });

  await check('TC-BLOG-12', 'Comments are publicly readable', async () => {
    if (!state.blogId) return 'SKIPPED — no post from TC-BLOG-01';
    const r = await anon.get(`/blogs/${state.blogId}/comments`);
    return r.status === 200 ? true : `expected 200, got ${r.status}`;
  });

  await check('TC-BLOG-13', 'Comment on a non-existent post returns 404', async () => {
    const r = await user.post('/blogs/000000000000000000000000/comment', { text: 'ghost' });
    return r.status === 404 ? true : `expected 404, got ${r.status}`;
  });

  await check('TC-BLOG-14', 'User cannot edit a post they do not own', async () => {
    const list = await admin.get('/admin/blogs?limit=50');
    const foreign = (list.json?.data || []).find((b) => b._id !== state.blogId && b.author);
    if (!foreign) return 'SKIPPED — no other author\'s post to probe';
    const r = await user.put(`/blogs/${foreign._id}`, { title: 'Hijacked title' });
    return r.status === 404 ? true : `expected 404 (ownership check), got ${r.status}`;
  });

  await check('TC-BLOG-15', 'User cannot delete a post they do not own', async () => {
    const list = await admin.get('/admin/blogs?limit=50');
    const foreign = (list.json?.data || []).find((b) => b._id !== state.blogId && b.author);
    if (!foreign) return 'SKIPPED — no other author\'s post to probe';
    const r = await user.del(`/blogs/${foreign._id}`);
    return r.status === 404 ? true : `expected 404 (ownership check), got ${r.status}`;
  });

  await check('TC-BLOG-16', 'User cannot self-approve their own post via PUT', async () => {
    if (!state.blogId) return 'SKIPPED — no post from TC-BLOG-01';
    const r = await user.put(`/blogs/${state.blogId}`, { title: 'Self approval probe', status: 'approved' });
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    return String(r.json?.data?.status).toLowerCase() !== 'approved'
      ? true
      : 'PRIVILEGE ESCALATION: a user set their own post to approved';
  });

  await check('TC-BLOG-17', 'Blog HTML content is stored without server-side sanitisation', async () => {
    const r = await user.post('/blogs', {
      title: `QA XSS Probe ${Date.now()}`,
      category: 'Healthcare',
      content: '<script>window.__xss=1</script><img src=x onerror="window.__xss=1">',
      excerpt: 'xss probe',
    });
    if (r.status !== 201) return `SKIPPED — setup failed: HTTP ${r.status}`;
    state.xssBlogId = r.json?.data?._id;
    const stored = r.json?.data?.content || '';
    return /<script>|onerror=/i.test(stored)
      ? 'Raw <script>/onerror survives storage — the rich-text body is rendered with dangerouslySetInnerHTML on the detail page'
      : true;
  }, { warnOnly: true });

  await check('TC-BLOG-18', 'Admin can soft-delete a post', async () => {
    if (!state.blogId) return 'SKIPPED — no post from TC-BLOG-01';
    const r = await admin.del(`/admin/blogs/${state.blogId}`);
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    const pub = await anon.get(`/blogs/${state.blogSlug}`);
    return pub.status === 404 ? true : `deleted post still public (HTTP ${pub.status})`;
  });
}

/* ========================================================================== */
/*                        9. ADMIN CONTENT CRUD                               */
/* ========================================================================== */
async function suiteAdminCrud() {
  suite('TC-ADM — Admin panel content CRUD');

  await check('TC-ADM-01', 'Create a review', async () => {
    const r = await admin.post('/admin/reviews', {
      name: 'QA Reviewer', role: 'QA', organization: 'Test Org',
      location: 'India', comment: 'Created by the API test suite.', rating: 5,
    });
    if (r.status !== 201) return `expected 201, got ${r.status}: ${r.text.slice(0, 120)}`;
    state.reviewId = r.json?.data?._id;
    return true;
  });

  await check('TC-ADM-02', 'Created review appears in the list', async () => {
    if (!state.reviewId) return 'SKIPPED — nothing created in TC-ADM-01';
    const r = await admin.get('/admin/reviews');
    return (r.json?.data || []).some((x) => x._id === state.reviewId)
      ? true
      : 'created review missing from GET /admin/reviews';
  });

  await check('TC-ADM-03', 'Update a review', async () => {
    if (!state.reviewId) return 'SKIPPED — nothing created in TC-ADM-01';
    const r = await admin.put(`/admin/reviews/${state.reviewId}`, { comment: 'Updated by the API test suite.' });
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    return r.json?.data?.comment === 'Updated by the API test suite.'
      ? true
      : `update not persisted: "${r.json?.data?.comment}"`;
  });

  await check('TC-ADM-04', 'Delete a review', async () => {
    if (!state.reviewId) return 'SKIPPED — nothing created in TC-ADM-01';
    const r = await admin.del(`/admin/reviews/${state.reviewId}`);
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    const list = await admin.get('/admin/reviews');
    return !(list.json?.data || []).some((x) => x._id === state.reviewId)
      ? true
      : 'review still present after delete';
  });

  await check('TC-ADM-05', 'Create a resource', async () => {
    const r = await admin.post('/admin/resources', {
      title: 'QA Resource', resourceType: 'media', dateOrYear: '2026',
      summaryOrDescription: 'Created by the API test suite.', categoryOrTier: 'QA',
      outletOrSource: 'Test Suite',
    });
    if (r.status !== 201) return `expected 201, got ${r.status}: ${r.text.slice(0, 120)}`;
    state.resourceId = r.json?.data?._id;
    return true;
  });

  await check('TC-ADM-06', 'Update a resource', async () => {
    if (!state.resourceId) return 'SKIPPED — nothing created in TC-ADM-05';
    const r = await admin.put(`/admin/resources/${state.resourceId}`, { title: 'QA Resource (updated)' });
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    return r.json?.data?.title === 'QA Resource (updated)' ? true : 'update not persisted';
  });

  await check('TC-ADM-07', 'Delete a resource', async () => {
    if (!state.resourceId) return 'SKIPPED — nothing created in TC-ADM-05';
    const r = await admin.del(`/admin/resources/${state.resourceId}`);
    return r.status === 200 ? true : `expected 200, got ${r.status}`;
  });

  await check('TC-ADM-08', 'Create a reel (multipart form, no file)', async () => {
    const fd = new FormData();
    fd.append('title', 'QA Reel');
    fd.append('category', 'Healthcare');
    fd.append('location', 'Test District');
    fd.append('views', '1K views');
    fd.append('videoLink', 'https://example.com/video');
    const r = await admin.request('POST', '/admin/reels', { form: fd });
    if (r.status !== 201) return `expected 201, got ${r.status}: ${r.text.slice(0, 120)}`;
    state.reelId = r.json?.data?._id;
    return true;
  });

  await check('TC-ADM-09', 'Update a reel', async () => {
    if (!state.reelId) return 'SKIPPED — nothing created in TC-ADM-08';
    const fd = new FormData();
    fd.append('title', 'QA Reel (updated)');
    fd.append('category', 'Education');
    fd.append('location', 'Test District');
    const r = await admin.request('PUT', `/admin/reels/${state.reelId}`, { form: fd });
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    return r.json?.data?.title === 'QA Reel (updated)' ? true : 'update not persisted';
  });

  await check('TC-ADM-10', 'Delete a reel', async () => {
    if (!state.reelId) return 'SKIPPED — nothing created in TC-ADM-08';
    const r = await admin.del(`/admin/reels/${state.reelId}`);
    return r.status === 200 ? true : `expected 200, got ${r.status}`;
  });

  await check('TC-ADM-11', 'Reel upload rejects a disallowed file type', async () => {
    const fd = new FormData();
    fd.append('title', 'QA Malicious Upload');
    fd.append('category', 'Healthcare');
    fd.append('location', 'Test');
    fd.append('thumbnailFile', new Blob(['<svg onload=alert(1)>'], { type: 'image/svg+xml' }), 'evil.svg');
    const r = await admin.request('POST', '/admin/reels', { form: fd });
    if (r.status === 415) return true;
    if (r.status === 201) return 'SVG upload accepted — stored-XSS vector';
    return r.status >= 400 ? true : `expected 415, got ${r.status}`;
  });

  await check('TC-ADM-12', 'Admin blog list supports search and pagination', async () => {
    const r = await admin.get('/admin/blogs?search=QA&page=1&limit=5');
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    const m = r.json?.meta;
    return m && typeof m.total === 'number' && m.page === 1 && m.limit === 5
      ? true
      : `unexpected meta: ${JSON.stringify(m)}`;
  });

  await check('TC-ADM-13', 'Admin list endpoints degrade to seed data when the DB is down', async () => {
    const src = await import('node:fs').then((fs) =>
      fs.promises.readFile(new URL('../server/src/routes/admin.ts', import.meta.url), 'utf8')
    );
    return /inMemoryReels|inMemoryReviews/.test(src)
      ? 'GET /admin/* silently serves hard-coded seed content when Mongo is unreachable, so a DB outage looks like healthy data'
      : true;
  }, { warnOnly: true });

  await check('TC-ADM-14', 'Admin panel write handlers omit credentials on fetch', async () => {
    const src = await import('node:fs').then((fs) =>
      fs.promises.readFile(new URL('../client/src/pages/AdminDashboard.tsx', import.meta.url), 'utf8')
    );
    const handleSave = src.slice(src.indexOf('const handleSave'), src.indexOf('const handleDelete'));
    const fetches = handleSave.match(/fetch\(/g)?.length || 0;
    const withCreds = handleSave.match(/credentials:\s*'include'/g)?.length || 0;
    return fetches > 0 && withCreds === 0
      ? `all ${fetches} create/update fetches in handleSave() omit credentials:'include' — the cookie is never sent, so every save is rejected 403 and silently faked in local state`
      : true;
  });
}

/* ========================================================================== */
/*                        10. REGRESSION — previously-failing cases           */
/* ========================================================================== */
async function suiteRegression() {
  suite('TC-FIX — Regression cover for the fixed defects');

  await check('TC-FIX-01', 'Public reels endpoint serves the home page carousel', async () => {
    const r = await anon.get('/reels');
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    return Array.isArray(r.json?.data) ? true : 'expected { data: [] }';
  });

  await check('TC-FIX-02', 'Public reviews endpoint is readable without a session', async () => {
    const r = await anon.get('/reviews');
    return r.status === 200 && Array.isArray(r.json?.data) ? true : `got ${r.status}`;
  });

  await check('TC-FIX-03', 'Public resources endpoint is readable without a session', async () => {
    const r = await anon.get('/resources');
    return r.status === 200 && Array.isArray(r.json?.data) ? true : `got ${r.status}`;
  });

  await check('TC-FIX-04', 'Public content endpoints cap the page size', async () => {
    const r = await anon.get('/reels?limit=9999');
    if (r.status !== 200) return `expected 200, got ${r.status}`;
    return (r.json?.data?.length ?? 0) <= 50 ? true : 'limit was not clamped';
  });

  await check('TC-FIX-05', 'Blog content is sanitised — script tags do not survive storage', async () => {
    const r = await user.post('/blogs', {
      title: `QA Sanitiser Probe ${Date.now()}`,
      category: 'Healthcare',
      content: '<p>ok</p><script>window.__x=1</script><img src=x onerror="window.__x=1"><a href="javascript:alert(1)">bad</a>',
      excerpt: 'sanitiser probe',
    });
    if (r.status !== 201) return `SKIPPED — setup failed: HTTP ${r.status}`;
    state.sanitiserBlogId = r.json?.data?._id;
    const stored = r.json?.data?.content || '';
    const leaks = [];
    if (/<script/i.test(stored)) leaks.push('<script>');
    if (/onerror/i.test(stored)) leaks.push('onerror=');
    if (/javascript:/i.test(stored)) leaks.push('javascript: URL');
    if (leaks.length) return `unsanitised: ${leaks.join(', ')} — stored as ${stored.slice(0, 160)}`;
    return /<p>ok<\/p>/.test(stored) ? true : `safe markup was destroyed too: ${stored.slice(0, 160)}`;
  });

  await check('TC-FIX-06', 'Signup rejects a password below the minimum length', async () => {
    const s = new Session('shortpw');
    const r = await s.post('/auth/signup', {
      email: `qa-short-${Date.now()}@example.com`, password: 'a', fullname: 'Short Pass',
    });
    if (r.status === 429) return 'SKIPPED — auth rate limiter already engaged';
    return r.status === 400 ? true : `expected 400, got ${r.status}`;
  });

  await check('TC-FIX-07', 'Signup rejects a malformed email address', async () => {
    const s = new Session('bademail2');
    const r = await s.post('/auth/signup', {
      email: `not-an-email-${Date.now()}`, password: 'abcdef123', fullname: 'Bad Email',
    });
    if (r.status === 429) return 'SKIPPED — auth rate limiter already engaged';
    return r.status === 400 ? true : `expected 400, got ${r.status}`;
  });

  await check('TC-FIX-08', 'Newsletter rejects a malformed email address', async () => {
    const r = await anon.post('/newsletter', { email: 'not-an-email' });
    if (r.status === 429) return 'SKIPPED — write rate limiter engaged';
    return r.status === 400 ? true : `expected 400, got ${r.status}`;
  });

  await check('TC-FIX-09', 'Newsletter is behind the write rate limiter', async () => {
    const src = await import('node:fs').then((fs) =>
      fs.promises.readFile(new URL('../server/src/routes/newsletter.ts', import.meta.url), 'utf8')
    );
    return /writeLimiter/.test(src) ? true : 'POST /api/newsletter is still unthrottled';
  });

  await check('TC-FIX-10', 'Admin panel no longer serves seed data when the DB is down', async () => {
    const src = await import('node:fs').then((fs) =>
      fs.promises.readFile(new URL('../server/src/routes/admin.ts', import.meta.url), 'utf8')
    );
    if (/inMemoryReels|inMemoryReviews|inMemoryResources|inMemoryBlogs/.test(src)) {
      return 'in-memory seed fallbacks are still present';
    }
    return /503/.test(src) ? true : 'no 503 path for an unavailable database';
  });

  await check('TC-FIX-11', 'Blog upload uses the hardened shared uploader', async () => {
    const src = await import('node:fs').then((fs) =>
      fs.promises.readFile(new URL('../server/src/routes/blog.ts', import.meta.url), 'utf8')
    );
    return /multer\(\{/.test(src)
      ? 'blog.ts still builds a bare multer() with no size limit or MIME filter'
      : true;
  });

  await check('TC-FIX-12', 'Client has a catch-all 404 route', async () => {
    const src = await import('node:fs').then((fs) =>
      fs.promises.readFile(new URL('../client/src/App.tsx', import.meta.url), 'utf8')
    );
    return /path="\*"/.test(src) ? true : 'no catch-all <Route path="*"> in App.tsx';
  });

  await check('TC-FIX-13', 'Home page carousel no longer calls the admin endpoint', async () => {
    const src = await import('node:fs').then((fs) =>
      fs.promises.readFile(new URL('../client/src/components/InitiativeReels.tsx', import.meta.url), 'utf8')
    );
    return /admin\/reels/.test(src) ? 'InitiativeReels still fetches /api/admin/reels' : true;
  });

  await check('TC-FIX-14', 'No hard-coded API origins remain in client source', async () => {
    const { promises: fs } = await import('node:fs');
    const dir = new URL('../client/src/', import.meta.url);
    const offenders = [];
    const walk = async (url) => {
      for (const entry of await fs.readdir(url, { withFileTypes: true })) {
        const child = new URL(entry.name + (entry.isDirectory() ? '/' : ''), url);
        if (entry.isDirectory()) { await walk(child); continue; }
        if (!/\.(ts|tsx)$/.test(entry.name)) continue;
        const src = await fs.readFile(child, 'utf8');
        // config.ts legitimately holds the development fallback.
        if (entry.name === 'config.ts') continue;
        if (/localhost:5000/.test(src)) offenders.push(entry.name);
      }
    };
    await walk(dir);
    return offenders.length === 0 ? true : `hard-coded origin in: ${offenders.join(', ')}`;
  });

  await check('TC-FIX-15', 'Admin save no longer fakes success on failure', async () => {
    const src = await import('node:fs').then((fs) =>
      fs.promises.readFile(new URL('../client/src/pages/AdminDashboard.tsx', import.meta.url), 'utf8')
    );
    if (/res\.ok \|\| true/.test(src)) return 'the always-true `res.ok || true` branch is still present';
    return /describeFailure/.test(src) ? true : 'no failure-reporting path in the save handler';
  });

  await check('TC-FIX-16', 'Docker build context excludes secrets and host dependencies', async () => {
    const { promises: fs } = await import('node:fs');
    const missing = [];
    for (const pkg of ['server', 'client']) {
      try {
        const src = await fs.readFile(new URL(`../${pkg}/.dockerignore`, import.meta.url), 'utf8');
        if (!/^node_modules$/m.test(src)) missing.push(`${pkg}: node_modules not ignored`);
        if (!/^\.env$/m.test(src)) missing.push(`${pkg}: .env not ignored`);
      } catch {
        missing.push(`${pkg}/.dockerignore is missing`);
      }
    }
    return missing.length === 0 ? true : missing.join('; ');
  });

  await check('TC-FIX-17', 'Compose stack defines a database, an uploads volume and the client API origin', async () => {
    const src = await import('node:fs').then((fs) =>
      fs.promises.readFile(new URL('../docker-compose.yml', import.meta.url), 'utf8')
    );
    const gaps = [];
    if (!/^\s{2}mongo:/m.test(src)) gaps.push('no mongo service');
    if (!/uploads:/.test(src)) gaps.push('no uploads volume');
    if (!/VITE_API_URL/.test(src)) gaps.push('VITE_API_URL not passed to the client build');
    if (!/JWT_AT_SECRET/.test(src)) gaps.push('JWT secrets not wired');
    if (/^version:/m.test(src)) gaps.push('obsolete `version:` key still present');
    return gaps.length === 0 ? true : gaps.join('; ');
  });

  await check('TC-FIX-18', 'Base images are on a supported Node release', async () => {
    const { promises: fs } = await import('node:fs');
    const stale = [];
    for (const pkg of ['server', 'client']) {
      const src = await fs.readFile(new URL(`../${pkg}/Dockerfile`, import.meta.url), 'utf8');
      const match = src.match(/FROM node:(\d+)/);
      if (match && Number(match[1]) < 20) stale.push(`${pkg}: node:${match[1]} is end-of-life`);
    }
    return stale.length === 0 ? true : stale.join('; ');
  });
}

/* ========================================================================== */
/*                        11. CLEANUP                                         */
/* ========================================================================== */
async function cleanup() {
  suite('TC-CLN — Test data cleanup');

  await check('TC-CLN-01', 'Remove blog posts created by the suite', async () => {
    const ids = [state.blogId, state.xssBlogId, state.sanitiserBlogId].filter(Boolean);
    for (const id of ids) await admin.del(`/admin/blogs/${id}`);
    return true;
  });

  await check('TC-CLN-02', 'Mark test applications as Rejected so they leave the queue', async () => {
    const ids = [state.applicationId, state.xssApplicationId].filter(Boolean);
    for (const id of ids) await admin.patch(`/applications/${id}/status`, { status: 'Rejected' });
    return true;
  });
}

/* ========================================================================== */
/*                                  RUN                                       */
/* ========================================================================== */
(async () => {
  console.log(`\n\x1b[1mAshamei Foundation — Backend API test suite\x1b[0m`);
  console.log(`Target: ${API}`);
  console.log(`Started: ${new Date().toISOString()}`);

  try {
    await fetch(`${BASE}/health`);
  } catch {
    console.error(`\n\x1b[31mCannot reach ${API}. Start the API first (npm run dev:server).\x1b[0m\n`);
    process.exit(2);
  }

  await suiteHealth();
  await suiteAuth();
  await suiteAuthz();
  await suiteSecurity();
  await suitePublic();
  await suiteDonations();
  await suiteApplications();
  await suiteBlogs();
  await suiteAdminCrud();
  await suiteRegression();
  await cleanup();

  const pass = results.filter((r) => r.status === 'PASS').length;
  const fail = results.filter((r) => r.status === 'FAIL').length;
  const warn = results.filter((r) => r.status === 'WARN').length;
  const skip = results.filter((r) => r.status === 'SKIP').length;

  console.log(`\n${'─'.repeat(72)}`);
  console.log(`\x1b[1mTotal ${results.length}  \x1b[32mPASS ${pass}\x1b[0m  \x1b[31mFAIL ${fail}\x1b[0m  \x1b[33mWARN ${warn}\x1b[0m  \x1b[90mSKIP ${skip}\x1b[0m`);
  if (skip) {
    console.log(`\x1b[90mSkips are usually the 30/hour write limiter — wait an hour or restart the API to re-run those.\x1b[0m`);
  }

  if (fail) {
    console.log(`\n\x1b[1m\x1b[31mFailures\x1b[0m`);
    for (const r of results.filter((x) => x.status === 'FAIL')) {
      console.log(`  ${r.id} ${r.title}\n    ${r.detail}`);
    }
  }
  if (warn) {
    console.log(`\n\x1b[1m\x1b[33mWarnings\x1b[0m`);
    for (const r of results.filter((x) => x.status === 'WARN')) {
      console.log(`  ${r.id} ${r.title}\n    ${r.detail}`);
    }
  }
  console.log();

  await import('node:fs').then((fs) =>
    fs.promises.writeFile(
      new URL('./results.json', import.meta.url),
      JSON.stringify({ target: API, ranAt: new Date().toISOString(), pass, fail, warn, skip, results }, null, 2)
    )
  );

  process.exit(fail > 0 ? 1 : 0);
})();
