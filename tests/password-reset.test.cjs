// Real HTTP + MongoDB + SMTP integration tests. All identities, messages and
// credentials are disposable; this suite never connects to a configured mailer.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { createRequire } = require('node:module');
const { randomBytes, createHash } = require('node:crypto');
const serverRequire = createRequire(path.resolve(__dirname, '../server/package.json'));
const { MongoMemoryServer } = serverRequire('mongodb-memory-server');
const mongoose = serverRequire('mongoose');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ashamei-password-test-'));
const initialPassword = 'Initial-' + randomBytes(12).toString('hex');
const updatedPassword = 'Updated-' + randomBytes(12).toString('hex');
const trustedOrigin = 'http://127.0.0.1:5180';
Object.assign(process.env, {
  NODE_ENV: 'test', MONGODB_URI: 'mongodb://127.0.0.1:1/not-used', UPLOAD_DIR: root,
  JWT_AT_SECRET: randomBytes(48).toString('hex'), JWT_RT_SECRET: randomBytes(48).toString('hex'),
  CORS_ORIGINS: trustedOrigin, TRUST_PROXY_HOPS: '1', APP_URL: trustedOrigin,
  SMTP_HOST: '127.0.0.1', SMTP_SECURE: 'false', SMTP_USER: '', SMTP_PASSWORD: '',
  SMTP_FROM: 'Ashamei Test <no-reply@example.test>',
  // Explicitly shadow compatibility aliases too: dotenv must never inherit a
  // developer's real SMTP credentials for this unauthenticated local sink.
  EMAIL_HOST: '', MAIL_USERNAME: '', MAIL_PASSWORD: '', MAIL_PORT: '', EMAIL_PORT: '',
  MAIL_SECURE: '', EMAIL_SECURE: '', MAIL_FROM: '',
});
let mongo, server, smtp, base, User, AuthSession, env, sequence = 0, ipSequence = 0;
let rejectDelivery = false, rejectedDeliveries = 0;
const sockets = new Set(), messages = [];
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(predicate, description) {
  for (let attempt = 0; attempt < 120; attempt++) {
    const value = await predicate();
    if (value) return value;
    await pause(25);
  }
  assert.fail(`Timed out waiting for ${description}`);
}
// A small standards-compatible local sink exercises nodemailer's actual SMTP
// delivery. It intentionally has neither credentials nor external forwarding.
function startSmtp() {
  return new Promise(resolve => {
    const instance = net.createServer(socket => {
      sockets.add(socket); socket.on('close', () => sockets.delete(socket));
      socket.on('error', () => {});
      socket.setEncoding('utf8'); socket.write('220 localhost QA SMTP\r\n');
      let pending = '', inData = false, recipient = '', data = [];
      socket.on('data', chunk => {
        pending += chunk;
        while (pending.includes('\n')) {
          const end = pending.indexOf('\n'), line = pending.slice(0, end).replace(/\r$/, '');
          pending = pending.slice(end + 1);
          if (inData) {
            if (line === '.') {
              messages.push({ recipient, raw: data.join('\r\n') });
              inData = false; data = []; socket.write('250 2.0.0 Accepted\r\n');
            } else data.push(line.replace(/^\.\./, '.'));
          } else if (/^(EHLO|HELO)\b/i.test(line)) socket.write('250-localhost\r\n250 SIZE 1048576\r\n');
          else if (/^MAIL FROM:/i.test(line)) socket.write('250 2.1.0 Sender accepted\r\n');
          else if (/^RCPT TO:/i.test(line)) { recipient = line.match(/<([^>]+)>/)?.[1] || ''; socket.write('250 2.1.5 Recipient accepted\r\n'); }
          else if (/^DATA$/i.test(line)) {
            if (rejectDelivery) { rejectedDeliveries++; socket.write('550 5.0.0 QA rejected delivery\r\n'); }
            else { inData = true; socket.write('354 End with dot\r\n'); }
          } else if (/^QUIT$/i.test(line)) socket.end('221 Bye\r\n');
          else if (/^(RSET|NOOP)\b/i.test(line)) socket.write('250 OK\r\n');
          else socket.write('502 Not implemented\r\n');
        }
      });
    });
    instance.listen(0, '127.0.0.1', () => resolve(instance));
  });
}
const nextIp = () => `198.51.${Math.floor(++ipSequence / 250)}.${ipSequence % 250 + 1}`;
async function call(route, body, options = {}) {
  const headers = { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-Forwarded-For': nextIp(), ...options.headers };
  const response = await fetch(base + route, { method: options.method || 'POST', headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: response.status, data: await response.json(), headers: response.headers };
}
const expectStatus = (response, status) => { assert.equal(response.status, status, JSON.stringify(response.data)); return response.data; };
const cookieHeader = response => response.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
const login = (email, password = initialPassword) => call('/auth/login', { email, password });
const forgot = (email, options) => call('/auth/forgot-password', { email }, options);
const reset = (token, password = updatedPassword, extra = {}, options) => call('/auth/reset-password', { token, password, ...extra }, options);
async function addUser(role = 'user') {
  return User.create({ fullname: `Password QA ${++sequence}`, email: `reset-${sequence}@example.test`, password: initialPassword, role });
}
const storedSecrets = id => User.findById(id).select('+passwordResetTokenHash +passwordResetExpiresAt +passwordResetRequestedAt +password');
const recipientMessages = email => messages.filter(message => message.recipient === email);
function extractToken(message) {
  // Decode MIME quoted-printable (including soft line wraps). No real mailbox
  // or secrets are read by this suite.
  const decoded = message.raw.replace(/=\r?\n/g, '').replace(/=([a-f\d]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  const match = decoded.match(/\/reset-password#token=([a-f\d]{64})/i);
  assert.ok(match, 'Delivered email must contain the one-time reset fragment URL');
  return { token: match[1], decoded };
}
async function requestToken(user, options) {
  const beforeCount = recipientMessages(user.email).length;
  const response = await forgot(user.email, options);
  expectStatus(response, 200);
  const message = await until(() => recipientMessages(user.email)[beforeCount], 'local SMTP message');
  return { ...extractToken(message), response };
}
async function allowResend(user) {
  await User.updateOne({ _id: user._id }, { $set: { passwordResetRequestedAt: new Date(Date.now() - 61000) } });
}
async function waitTokenCleared(id) {
  await until(async () => !(await storedSecrets(id)).passwordResetTokenHash, 'failed token cleanup');
}
before(async () => {
  smtp = await startSmtp(); process.env.SMTP_PORT = String(smtp.address().port);
  mongo = await MongoMemoryServer.create(); process.env.MONGODB_URI = mongo.getUri('password_reset');
  await mongoose.connect(process.env.MONGODB_URI);
  User = require('../server/dist/models/User').default;
  AuthSession = require('../server/dist/models/AuthSession').default;
  await Promise.all([User.init(), AuthSession.init()]);
  const app = require('../server/dist/index').default;
  env = require('../server/dist/config/env').default;
  server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  base = `http://127.0.0.1:${server.address().port}/api`;
}, { timeout: 600000 });
after(async () => {
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  for (const socket of sockets) socket.destroy();
  if (smtp) await new Promise(resolve => smtp.close(resolve));
  await mongoose.disconnect(); if (mongo) await mongo.stop();
  assert.equal(path.dirname(path.resolve(root)), path.resolve(os.tmpdir()));
  assert.ok(path.basename(root).startsWith('ashamei-password-test-'));
  fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

test('PWR-001 | Registered and unknown addresses receive identical non-enumerating HTTP responses', async () => {
  const user = await addUser(), known = await requestToken(user), count = messages.length;
  const unknown = await forgot('not-registered@example.test');
  expectStatus(unknown, 200); assert.deepEqual(unknown.data, known.response.data);
  assert.equal(unknown.headers.get('cache-control'), 'no-store');
  assert.equal(known.response.headers.get('set-cookie'), null);
  assert.doesNotMatch(JSON.stringify(known.response.data), /token|reset-password|reset-\d+@/i);
  await pause(75); assert.equal(messages.length, count);
});
test('PWR-002 | Reset email has a trusted fragment URL, 256-bit token, fifteen-minute expiry and only a stored hash', async () => {
  const user = await addUser(), started = Date.now();
  const { token, decoded } = await requestToken(user, { headers: { Host: 'attacker.example', 'X-Forwarded-Host': 'attacker.example', 'X-Forwarded-Proto': 'https' } });
  assert.match(decoded, new RegExp(`${trustedOrigin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/reset-password#token=${token}`));
  assert.doesNotMatch(decoded, /attacker\.example|reset-password\?token=/);
  assert.match(decoded, /15/); assert.match(decoded, /Ashamei/i);
  const stored = await storedSecrets(user._id);
  assert.equal(stored.passwordResetTokenHash, createHash('sha256').update(token).digest('hex'));
  assert.notEqual(stored.passwordResetTokenHash, token);
  assert.ok(stored.passwordResetExpiresAt.getTime() >= started + 14 * 60000);
  assert.ok(stored.passwordResetExpiresAt.getTime() <= Date.now() + 15 * 60000);
});
test('PWR-003 | Email whitespace and casing normalize to the same account', async () => {
  const user = await addUser(), count = recipientMessages(user.email).length;
  expectStatus(await forgot(`  ${user.email.toUpperCase()}  `), 200);
  await until(() => recipientMessages(user.email).length === count + 1, 'normalized recipient delivery');
});
test('PWR-004 | Missing, malformed, oversized and object email inputs are rejected safely', async () => {
  const count = messages.length;
  for (const email of [undefined, null, '', ' ', 'not-an-email', 'x'.repeat(255) + '@example.test', [], {}, { $ne: null }]) expectStatus(await forgot(email), 400);
  assert.equal(messages.length, count);
});
for (const role of ['user', 'admin']) test(`PWR-${role === 'user' ? '005' : '006'} | ${role} resets via SMTP, signs in with the new password, keeps role, and old password fails`, async () => {
  const user = await addUser(role), { token } = await requestToken(user);
  const response = await reset(token, updatedPassword, { role: role === 'admin' ? 'user' : 'admin', email: 'injected@example.test' });
  expectStatus(response, 200);
  expectStatus(await login(user.email), 401);
  const signedIn = expectStatus(await login(user.email, updatedPassword), 200);
  assert.equal(signedIn.user.role, role); assert.equal(signedIn.user.email, user.email);
  const stored = await storedSecrets(user._id);
  assert.equal(stored.passwordResetTokenHash, undefined); assert.equal(stored.passwordResetExpiresAt, undefined);
  assert.match(stored.password, /^\$2[aby]\$/); assert.notEqual(stored.password, updatedPassword);
  assert.ok(response.headers.getSetCookie().every(cookie => /Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(cookie)));
});
test('PWR-007 | All earlier browser sessions lose access and refresh after reset, while another user stays signed in', async () => {
  const user = await addUser('admin'), other = await addUser();
  const first = cookieHeader(await login(user.email)), second = cookieHeader(await login(user.email)), foreign = cookieHeader(await login(other.email));
  const { token } = await requestToken(user); expectStatus(await reset(token), 200);
  assert.equal(await AuthSession.countDocuments({ userId: user._id }), 0);
  for (const Cookie of [first, second]) {
    expectStatus(await call('/auth/me', undefined, { method: 'GET', headers: { Cookie } }), 401);
    expectStatus(await call('/auth/refresh', {}, { headers: { Cookie } }), 401);
    expectStatus(await call('/admin/reels', undefined, { method: 'GET', headers: { Cookie } }), 401);
  }
  expectStatus(await call('/auth/me', undefined, { method: 'GET', headers: { Cookie: foreign } }), 200);
});
test('PWR-008 | Replaying a successfully consumed token is rejected and cannot change the password again', async () => {
  const user = await addUser(), { token } = await requestToken(user);
  expectStatus(await reset(token), 200);
  expectStatus(await reset(token, 'Must-not-be-set-123'), 400);
  expectStatus(await login(user.email, updatedPassword), 200);
});
test('PWR-009 | Expired, valid-looking unknown and malformed tokens cannot reset an account', async () => {
  const user = await addUser(), { token } = await requestToken(user);
  await User.updateOne({ _id: user._id }, { $set: { passwordResetExpiresAt: new Date(Date.now() - 1000) } });
  const expired = await reset(token); expectStatus(expired, 400);
  const unknown = await reset(randomBytes(32).toString('hex')); expectStatus(unknown, 400); assert.deepEqual(unknown.data, expired.data);
  for (const invalid of [undefined, null, '', ' ', 'a'.repeat(63), 'a'.repeat(65), 'g'.repeat(64), [], {}, { $ne: null }]) expectStatus(await reset(invalid), 400);
  expectStatus(await login(user.email), 200);
});
test('PWR-010 | Password policy rejects short, non-text and over-72-byte passwords without consuming the valid link', async () => {
  const user = await addUser(), { token } = await requestToken(user);
  for (const password of [null, '', 'short', 'x'.repeat(73), 'é'.repeat(37), [], {}]) expectStatus(await reset(token, password), 400);
  assert.ok((await storedSecrets(user._id)).passwordResetTokenHash);
  expectStatus(await reset(token, 'é'.repeat(36)), 200);
  expectStatus(await login(user.email, 'é'.repeat(36)), 200);
});
test('PWR-011 | A replacement link invalidates the first link and only the latest link works', async () => {
  const user = await addUser(), first = await requestToken(user); await allowResend(user);
  const second = await requestToken(user); assert.notEqual(first.token, second.token);
  expectStatus(await reset(first.token), 400); expectStatus(await reset(second.token), 200);
});
test('PWR-012 | Repeated requests inside the account cooldown send only one email and preserve its working link', async () => {
  const user = await addUser(), first = await requestToken(user), count = recipientMessages(user.email).length;
  for (let attempt = 0; attempt < 3; attempt++) assert.deepEqual(expectStatus(await forgot(user.email), 200), first.response.data);
  await pause(100); assert.equal(recipientMessages(user.email).length, count);
  expectStatus(await reset(first.token), 200);
});
test('PWR-013 | Concurrent replay has exactly one winner and only its password is accepted', async () => {
  const user = await addUser(), { token } = await requestToken(user);
  const passwords = Array.from({ length: 5 }, (_, index) => `Concurrent-${index}-${randomBytes(8).toString('hex')}`);
  const results = await Promise.all(passwords.map(password => reset(token, password)));
  assert.equal(results.filter(result => result.status === 200).length, 1);
  assert.equal(results.filter(result => result.status === 400).length, 4);
  const winner = results.findIndex(result => result.status === 200);
  expectStatus(await login(user.email, passwords[winner]), 200);
  expectStatus(await login(user.email, passwords[(winner + 1) % passwords.length]), 401);
});
test('PWR-014 | Concurrent forgot requests produce one valid email within the cooldown', async () => {
  const user = await addUser();
  const results = await Promise.all(Array.from({ length: 5 }, () => forgot(user.email)));
  results.forEach(result => expectStatus(result, 200));
  await until(() => recipientMessages(user.email).length > 0, 'concurrent request delivery');
  await pause(100); assert.equal(recipientMessages(user.email).length, 1);
  expectStatus(await reset(extractToken(recipientMessages(user.email)[0]).token), 200);
});
test('PWR-015 | Profile and login payloads never expose reset tokens, hashes or expiry metadata', async () => {
  const user = await addUser(), { token } = await requestToken(user), response = await login(user.email);
  expectStatus(response, 200);
  const profile = await call('/auth/me', undefined, { method: 'GET', headers: { Cookie: cookieHeader(response) } }); expectStatus(profile, 200);
  for (const data of [response.data, profile.data, (await User.findById(user._id)).toObject()]) {
    assert.doesNotMatch(JSON.stringify(data), /passwordReset|tokenHash/); assert.ok(!JSON.stringify(data).includes(token));
  }
});
test('PWR-016 | Forgot and reset reject missing request-verification headers without email or password side effects', async () => {
  const user = await addUser(), count = messages.length;
  expectStatus(await forgot(user.email, { headers: { 'X-Requested-With': '' } }), 403); assert.equal(messages.length, count);
  const { token } = await requestToken(user);
  expectStatus(await reset(token, updatedPassword, {}, { headers: { 'X-Requested-With': '' } }), 403);
  expectStatus(await reset(token), 200);
});
test('PWR-017 | Untrusted browser origins cannot request or consume reset links', async () => {
  const user = await addUser();
  expectStatus(await forgot(user.email, { headers: { Origin: 'https://attacker.example' } }), 403);
  const { token } = await requestToken(user);
  expectStatus(await reset(token, updatedPassword, {}, { headers: { Origin: 'https://attacker.example' } }), 403);
  expectStatus(await reset(token), 200);
});
test('PWR-018 | Forgot-password IP rate limit counts successful generic responses and does not exhaust login budget', async () => {
  const ip = nextIp(), options = { headers: { 'X-Forwarded-For': ip } };
  for (let attempt = 0; attempt < 5; attempt++) expectStatus(await forgot(`unknown-${attempt}@example.test`, options), 200);
  const limited = await forgot('unknown-more@example.test', options); expectStatus(limited, 429); assert.ok(limited.headers.get('retry-after'));
  const user = await addUser(); expectStatus(await call('/auth/login', { email: user.email, password: initialPassword }, options), 200);
});
test('PWR-019 | Reset-password rate limit blocks brute-force replay without consuming a valid link', async () => {
  const user = await addUser(), { token } = await requestToken(user), options = { headers: { 'X-Forwarded-For': nextIp() } };
  for (let attempt = 0; attempt < 15; attempt++) expectStatus(await reset(randomBytes(32).toString('hex'), updatedPassword, {}, options), 400);
  expectStatus(await reset(token, updatedPassword, {}, options), 429);
  expectStatus(await reset(token), 200);
});
test('PWR-020 | Missing SMTP configuration fails uniformly for known and unknown addresses without issuing a token', async () => {
  const user = await addUser(), original = { ...env.smtp };
  try {
    env.smtp.host = '';
    const known = await forgot(user.email), unknown = await forgot('unknown-config@example.test');
    expectStatus(known, 503); expectStatus(unknown, 503); assert.deepEqual(known.data, unknown.data);
    assert.equal((await storedSecrets(user._id)).passwordResetTokenHash, undefined);
  } finally { Object.assign(env.smtp, original); }
});
test('PWR-021 | Invalid trusted app origins cannot be used to construct poisoned reset email links', async () => {
  const user = await addUser(), original = env.appUrl;
  try {
    for (const origin of ['', 'javascript:alert(1)', 'https://user:secret@example.test', 'https://example.test/path', 'https://example.test?redirect=attacker', 'https://example.test#attacker']) {
      env.appUrl = origin; expectStatus(await forgot(user.email), 503);
    }
    assert.equal((await storedSecrets(user._id)).passwordResetTokenHash, undefined);
  } finally { env.appUrl = original; }
});
test('PWR-022 | SMTP delivery failure keeps the generic response, clears the unusable token, and permits a later retry', async () => {
  const user = await addUser(), failures = rejectedDeliveries;
  try {
    rejectDelivery = true;
    const known = await forgot(user.email), unknown = await forgot('unknown-delivery@example.test');
    expectStatus(known, 200); expectStatus(unknown, 200); assert.deepEqual(known.data, unknown.data);
    await until(() => rejectedDeliveries > failures, 'SMTP rejection'); await waitTokenCleared(user._id);
    assert.equal(recipientMessages(user.email).length, 0);
  } finally { rejectDelivery = false; }
  const { token } = await requestToken(user); expectStatus(await reset(token), 200);
});
test('PWR-023 | A token for a deleted account fails safely and never recreates the account', async () => {
  const user = await addUser(), { token } = await requestToken(user); await User.deleteOne({ _id: user._id });
  expectStatus(await reset(token), 400); assert.equal(await User.countDocuments({ email: user.email }), 0);
});
test('PWR-024 | A routine authenticated password change invalidates a previously emailed reset link', async () => {
  const user = await addUser(), session = await login(user.email), { token } = await requestToken(user);
  expectStatus(await call('/auth/me', { currentPassword: initialPassword, newPassword: updatedPassword }, { method: 'PATCH', headers: { Cookie: cookieHeader(session) } }), 200);
  expectStatus(await reset(token, 'Must-not-replace-new-password'), 400);
  expectStatus(await login(user.email, updatedPassword), 200);
});
test('PWR-025 | A racing login cannot revive a stale credential-version session after reset', async () => {
  const user = await addUser('admin'), session = await login(user.email);
  const staleSession = await AuthSession.findOne({ userId: user._id }).select('+refreshHash').lean();
  const { token } = await requestToken(user); expectStatus(await reset(token), 200);
  // Reinsert the captured session after revocation to deterministically model
  // an in-flight login finishing its database insert after the reset's delete.
  await AuthSession.create(staleSession);
  const headers = { Cookie: cookieHeader(session) };
  expectStatus(await call('/auth/me', undefined, { method: 'GET', headers }), 401);
  expectStatus(await call('/auth/refresh', {}, { headers }), 401);
  expectStatus(await call('/admin/reels', undefined, { method: 'GET', headers }), 401);
  expectStatus(await login(user.email, updatedPassword), 200);
});
test('PWR-026 | Reset still revokes access when physical session deletion fails after the atomic password change', async () => {
  const user = await addUser('admin'), session = await login(user.email), { token } = await requestToken(user);
  const originalDeleteMany = AuthSession.deleteMany;
  try {
    AuthSession.deleteMany = async () => { throw new Error('Simulated session cleanup failure'); };
    expectStatus(await reset(token), 200);
  } finally { AuthSession.deleteMany = originalDeleteMany; }
  assert.ok(await AuthSession.exists({ userId: user._id }));
  const headers = { Cookie: cookieHeader(session) };
  expectStatus(await call('/auth/me', undefined, { method: 'GET', headers }), 401);
  expectStatus(await call('/auth/refresh', {}, { headers }), 401);
  expectStatus(await login(user.email, updatedPassword), 200);
});
test('PWR-027 | Accounts and sessions created before credential versioning remain usable and are revoked on reset', async () => {
  const user = await addUser(), session = await login(user.email);
  await User.collection.updateOne({ _id: user._id }, { $unset: { authVersion: 1 } });
  await AuthSession.collection.updateMany({ userId: user._id }, { $unset: { authVersion: 1 } });
  const headers = { Cookie: cookieHeader(session) };
  expectStatus(await call('/auth/me', undefined, { method: 'GET', headers }), 200);
  expectStatus(await call('/auth/refresh', {}, { headers }), 200);
  const { token } = await requestToken(user); expectStatus(await reset(token), 200);
  expectStatus(await call('/auth/me', undefined, { method: 'GET', headers }), 401);
  expectStatus(await login(user.email, updatedPassword), 200);
});
