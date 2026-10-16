const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const root = fs.mkdtempSync(path.join(__dirname, 'production-test-static-'));
Object.assign(process.env, {
  NODE_ENV: 'test', CLIENT_DIST: root, UPLOAD_DIR: path.join(root, 'uploads'),
  MONGODB_URI: 'mongodb://127.0.0.1:1/never-used',
  JWT_AT_SECRET: randomBytes(48).toString('hex'), JWT_RT_SECRET: randomBytes(48).toString('hex'),
  PUBLIC_URL: 'https://site.example.test', CORS_ORIGINS: '', TRUST_PROXY_HOPS: '0',
});
let server, base;
before(async () => {
  fs.mkdirSync(path.join(root, 'about'));
  fs.mkdirSync(path.join(root, 'assets'));
  fs.writeFileSync(path.join(root, 'index.html'), '<h1>Home prerender</h1>');
  fs.writeFileSync(path.join(root, 'about/index.html'), '<h1>About prerender</h1>');
  fs.writeFileSync(path.join(root, 'app.html'), '<div id="root"></div>');
  fs.writeFileSync(path.join(root, 'assets/app-abc.js'), '/* hashed bundle */');
  const app = require('../server/dist/index').default;
  server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  assert.equal(path.dirname(path.resolve(root)), path.resolve(__dirname));
  assert.ok(path.basename(root).startsWith('production-test-static-'));
  fs.rmSync(root, { recursive: true, force: true });
});
test('single-image server serves route-specific HTML with revalidation', async () => {
  for (const [route, heading] of [['/', 'Home'], ['/about', 'About'], ['/about/', 'About']]) {
    const result = await fetch(base + route);
    assert.equal(result.status, 200);
    assert.match(await result.text(), new RegExp(heading + ' prerender'));
    assert.match(result.headers.get('cache-control'), /no-cache/);
  }
});
test('dynamic routes receive the empty React shell, not homepage metadata', async () => {
  const result = await fetch(base + '/login');
  assert.equal(await result.text(), '<div id="root"></div>');
  assert.match(result.headers.get('cache-control'), /no-cache/);
});
test('HTML aliases preserve public route and query', async () => {
  const result = await fetch(base + '/about/index.html?x=1', { redirect: 'manual' });
  assert.equal(result.status, 308);
  assert.equal(result.headers.get('location'), '/about?x=1');
});
test('hashed assets cache immutably and missing media never become HTML', async () => {
  const result = await fetch(base + '/assets/app-abc.js');
  assert.match(result.headers.get('cache-control'), /immutable/);
  for (const route of ['/assets/missing.js', '/uploads/missing.png', '/missing.webp']) {
    const missing = await fetch(base + route);
    assert.equal(missing.status, 404);
    assert.match(missing.headers.get('content-type'), /json/);
  }
});
test('public origin remains CORS-allowed and unavailable API stays JSON', async () => {
  const health = await fetch(base + '/api/health', { headers: { Origin: 'https://site.example.test' } });
  assert.equal(health.headers.get('access-control-allow-origin'), 'https://site.example.test');
  const reels = await fetch(base + '/api/reels');
  assert.equal(reels.status, 503);
  assert.match(reels.headers.get('content-type'), /json/);
});
