// Run only against the isolated ashamei-qa Compose project on port 18080.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const artifacts = path.join(__dirname, 'artifacts');
const statePath = path.join(artifacts, 'docker-state.json');
const base = 'http://localhost:18080';
const cookies = new Map();
async function call(method, route, body) {
  const headers = { 'X-Requested-With': 'XMLHttpRequest', Origin: base };
  if (cookies.size) headers.Cookie = [...cookies].map(([k,v]) => `${k}=${v}`).join('; ');
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const res = await fetch(base + route, { method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
  for (const line of res.headers.getSetCookie()) {
    const [key, value] = line.split(';')[0].split('=');
    if (value) cookies.set(key, value); else cookies.delete(key);
  }
  const data = await res.json();
  assert.ok(res.ok, `${method} ${route}: ${res.status} ${JSON.stringify(data)}`);
  return { data, headers: res.headers };
}
async function main() {
  assert.equal(process.env.ALLOW_DOCKER_QA, 'true', 'Set ALLOW_DOCKER_QA=true; never run against a real deployment.');
  assert.equal((await call('GET', '/api/ready')).data.status, 'ready');
  const page = await fetch(base + '/about');
  assert.match(await page.text(), /<div id="root"><\/div>/);
  assert.equal(page.headers.get('x-frame-options'), 'DENY');
  if (process.argv.includes('--after-restart')) {
    const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    for (const entry of state.cookies) cookies.set(...entry);
    assert.equal((await call('GET', '/api/auth/me')).data.user.role, 'admin');
    assert.ok((await call('GET', '/api/reviews')).data.data.some(row => row._id === state.reviewId));
    const media = await fetch(base + state.image);
    assert.equal(media.status, 200); assert.equal(media.headers.get('content-type'), 'image/png');
    console.log('PASS: Mongo data, stored sessions and uploaded media survive container restart.');
    return;
  }
  const password = randomBytes(24).toString('base64url');
  const email = `docker-${Date.now()}@example.test`;
  fs.mkdirSync(artifacts, { recursive: true });
  execFileSync('docker', ['compose', '--env-file', 'tests/artifacts/docker-qa.env', '-p', 'ashamei-qa', 'exec', '-T', '-e', 'ADMIN_EMAIL', '-e', 'ADMIN_PASSWORD', '-e', 'ADMIN_FULLNAME', 'server', 'node', 'dist/scripts/createAdmin.js'], {
    cwd: path.resolve(__dirname, '..'), stdio: 'pipe',
    env: { ...process.env, ADMIN_EMAIL: email, ADMIN_PASSWORD: password, ADMIN_FULLNAME: 'Docker QA Admin' },
  });
  const login = await call('POST', '/api/auth/login', { email, password });
  assert.equal(login.data.user.role, 'admin');
  for (const line of login.headers.getSetCookie()) {
    assert.match(line, /HttpOnly/); assert.match(line, /Secure/); assert.match(line, /SameSite=Lax/);
  }
  const review = (await call('POST', '/api/admin/reviews', { name: 'Docker QA Partner', comment: 'Published through the Docker API.', rating: 5 })).data.data;
  await call('PUT', `/api/admin/reviews/${review._id}`, { comment: 'Updated successfully through Docker.' });
  assert.equal((await call('GET', '/api/reviews')).data.data.find(row => row._id === review._id).comment, 'Updated successfully through Docker.');
  const form = new FormData();
  form.append('mainImage', new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=', 'base64')], {type:'image/png'}), 'test.png');
  const image = (await call('PUT', '/api/blog-banner', form)).data.data.mainImage;
  fs.writeFileSync(statePath, JSON.stringify({ email, password, cookies: [...cookies], reviewId: review._id, image }));
  cookies.clear();
  const userEmail = `user-${Date.now()}@example.test`;
  await call('POST', '/api/auth/signup', { fullname: 'Docker QA User', email: userEmail, password });
  assert.equal((await call('GET', '/api/auth/me')).data.user.role, 'user');
  await call('POST', '/api/auth/logout');
  await call('POST', '/api/auth/login', { email: userEmail, password });
  const denied = await fetch(base + '/api/admin/reviews', {headers:{Cookie:[...cookies].map(([k,v])=>`${k}=${v}`).join('; ')}});
  assert.equal(denied.status, 403);
  console.log('PASS: Docker SPA routing, admin bootstrap/login/editing, secure cookies, uploads, user signup/login/logout and admin access denial.');
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
