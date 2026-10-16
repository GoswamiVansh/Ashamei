const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('../client/node_modules/typescript');

function load(relativePath, { env = {}, viteEnv = {} } = {}) {
  const module = { exports: {} };
  const source = fs.readFileSync(path.resolve(__dirname, '..', relativePath), 'utf8').replaceAll('import.meta.env', '__env');
  const javascript = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
  const dependencies = {
    vite: { defineConfig: value => value, loadEnv: () => viteEnv },
    '@vitejs/plugin-react': { __esModule: true, default: () => ({ name: 'react' }) },
    '@tailwindcss/vite': { __esModule: true, default: () => ({ name: 'tailwind' }) },
    './seoPlugin.ts': { seoPlugin: () => ({ name: 'ashamei-seo' }) },
  };
  vm.runInNewContext(javascript, { exports: module.exports, module, URL, process: { cwd: () => 'client' }, __env: env, require: name => dependencies[name] });
  return module.exports;
}

test('DEV-01: explicit same-origin API setting preserves /api and /uploads on any Vite host or port', () => {
  for (const setting of ['/', '', ' / ']) {
    const config = load('client/src/utils/config.ts', { env: { DEV: true, VITE_API_URL: setting } });
    assert.equal(config.API_URL, '');
    assert.equal(config.API_BASE, '/api');
    assert.equal(config.resolveMediaUrl('/uploads/cover.png'), '/uploads/cover.png');
  }
});

test('DEV-02: production defaults and explicitly configured external API origins remain unchanged', () => {
  assert.equal(load('client/src/utils/config.ts', { env: { DEV: false } }).API_BASE, '/api');
  assert.equal(load('client/src/utils/config.ts', { env: { DEV: true } }).API_BASE, 'http://localhost:5000/api');
  assert.equal(load('client/src/utils/config.ts', { env: { DEV: false, VITE_API_URL: 'https://api.example.test/' } }).API_BASE, 'https://api.example.test/api');
});

test('DEV-03: Vite serves only loopback and proxies API plus uploads to the selected Docker target', () => {
  const config = load('client/vite.config.ts', { viteEnv: { DEV_API_TARGET: 'http://localhost:8080' } }).default({ mode: 'development' });
  assert.equal(config.server.host, '127.0.0.1');
  assert.equal(config.server.port, 5174);
  assert.equal(config.server.proxy['/api'].target, 'http://localhost:8080');
  assert.equal(config.server.proxy['/uploads'].target, 'http://localhost:8080');
});

test('DEV-04: same-origin localhost/127 requests work on 5174 and 5175 without relaxing Docker CORS', () => {
  const { localApiProxy } = load('client/vite.config.ts');
  for (const host of ['localhost:5174', 'localhost:5175', '127.0.0.1:5174', '127.0.0.1:5175']) {
    const request = { headers: { host, origin: `http://${host}`, 'x-requested-with': 'XMLHttpRequest', cookie: 'test-session=opaque' }, url: '/api/auth/me' };
    assert.equal(localApiProxy('http://localhost:8080').bypass(request, {}, {}), undefined);
    assert.equal(request.headers.origin, 'http://localhost:8080');
    assert.equal(request.headers['x-requested-with'], 'XMLHttpRequest');
    assert.equal(request.headers.cookie, 'test-session=opaque');
  }
});

test('DEV-05: development proxy rejects foreign, mismatched, malformed, and opaque browser origins', () => {
  const { localApiProxy } = load('client/vite.config.ts');
  for (const origin of ['https://evil.example', 'http://localhost:5174', 'http://127.0.0.1:5175', 'https://localhost:5175', 'http://localhost:5175/path', 'null', 'not a URL']) {
    const request = { headers: { host: 'localhost:5175', origin }, url: '/api/auth/login' };
    let ended = false;
    const res = { statusCode: 200, setHeader() {}, end(body) { ended = true; assert.match(body, /not allowed/); } };
    assert.equal(localApiProxy('http://localhost:8080').bypass(request, res, {}), '/api/auth/login');
    assert.equal(res.statusCode, 403);
    assert.equal(ended, true);
    assert.equal(request.headers.origin, origin);
  }
});

test('DEV-06: proxy does not synthesize a CSRF header or alter origin-less requests', () => {
  const { localApiProxy } = load('client/vite.config.ts');
  const request = { headers: { host: 'localhost:5175' }, url: '/api/reviews' };
  localApiProxy('http://localhost:8080').bypass(request, {}, {});
  assert.equal(request.headers.origin, undefined);
  assert.equal(request.headers['x-requested-with'], undefined);
});
