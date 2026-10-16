const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { createRequire } = require('node:module');
const serverRequire = createRequire(path.resolve(__dirname, '../server/package.json'));
const express = serverRequire('express');
const sharp = serverRequire('sharp');
const { createOptimizedUploadHandler, transformUploadImage } = require('../server/dist/middleware/optimizedUploads');
let directory, server, base;
let transforms = 0;
const photo = `${randomUUID()}.png`;
const requests = new Map();
before(async () => {
  directory = await fs.mkdtemp(path.join(__dirname, 'upload-image-test-'));
  await fs.copyFile(path.join(__dirname, '../client/public/loginBG.png'), path.join(directory, photo));
  await fs.mkdir(path.join(directory, '.story-documents'));
  await fs.writeFile(path.join(directory, '.story-documents', `${randomUUID()}.pdf`), '%PDF-private');
  const app = express();
  app.use('/uploads', createOptimizedUploadHandler(directory, async (file, width) => {
    transforms++;
    requests.set(`${file}:${width}`, (requests.get(`${file}:${width}`) || 0) + 1);
    return transformUploadImage(file, width);
  }), express.static(directory, { dotfiles: 'deny', index: false }));
  server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  base = `http://127.0.0.1:${server.address().port}/uploads/`;
});
after(async () => {
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  if (directory) {
    assert.equal(path.dirname(path.resolve(directory)), path.resolve(__dirname));
    assert.ok(path.basename(directory).startsWith('upload-image-test-'));
    await fs.rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test('UPLOAD-IMAGE-01: an existing large PNG becomes a proportionate, substantially smaller WebP', async () => {
  const response = await fetch(`${base}${photo}?w=960&format=webp`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/webp');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.match(response.headers.get('cache-control'), /must-revalidate/);
  assert.doesNotMatch(response.headers.get('cache-control'), /immutable/);
  const body = Buffer.from(await response.arrayBuffer());
  assert.ok(body.length < (await fs.stat(path.join(directory, photo))).size * 0.1);
  const image = await sharp(body).metadata();
  assert.equal(image.width, 960);
  assert.equal(image.height, 540);
});

test('UPLOAD-IMAGE-02: repeated and conditional requests reuse encoding; concurrent requests share work', async () => {
  const first = await fetch(`${base}${photo}?w=960&format=webp`);
  const count = transforms;
  const second = await fetch(`${base}${photo}?w=960&format=webp`, { headers: { 'If-None-Match': first.headers.get('etag'), 'Cache-Control': 'max-age=0' } });
  assert.equal(second.status, 304);
  assert.equal(transforms, count);
  const responses = await Promise.all(Array.from({ length: 6 }, () => fetch(`${base}${photo}?w=480&format=webp`)));
  assert.ok(responses.every(response => response.status === 200));
  assert.equal(requests.get(`${path.join(directory, photo)}:480`), 1);
});

test('UPLOAD-IMAGE-03: replacement invalidates variants and deletion never serves stale cached content', async () => {
  const name = `${randomUUID()}.png`, file = path.join(directory, name);
  await sharp({ create: { width: 800, height: 500, channels: 4, background: '#20a07080' } }).png().toFile(file);
  const first = await fetch(`${base}${name}?w=320&format=webp`);
  const originalEtag = first.headers.get('etag');
  const image = await sharp(Buffer.from(await first.arrayBuffer())).metadata();
  assert.equal(image.hasAlpha, true);
  assert.equal(image.width, 320);
  assert.equal(image.height, 200);
  await sharp({ create: { width: 800, height: 500, channels: 4, background: '#f0807080' } }).png().toFile(file);
  const replaced = await fetch(`${base}${name}?w=320&format=webp`, { headers: { 'If-None-Match': originalEtag } });
  assert.equal(replaced.status, 200);
  assert.notEqual(replaced.headers.get('etag'), originalEtag);
  await fs.unlink(file);
  assert.equal((await fetch(`${base}${name}?w=320&format=webp`)).status, 404);
});

test('UPLOAD-IMAGE-04: private paths, traversal, PDFs, remote locations, and unsupported names cannot be transformed', async () => {
  const count = transforms;
  for (const name of ['.story-documents/secret.pdf', '../.env', '%2e%2e%2f.env', '%2e%2e%5c.env', 'https:%2f%2fexample.test%2fphoto.png', `${randomUUID()}.pdf`, `${randomUUID()}.svg`, 'photo.png', `${randomUUID()}.png/extra`]) {
    assert.equal((await fetch(`${base}${name}?w=640&format=webp`)).status, 404, name);
  }
  assert.equal(transforms, count);
});

test('UPLOAD-IMAGE-05: dimensions, format, duplicate parameters, and query options are strictly bounded', async () => {
  const count = transforms;
  for (const query of ['w=0&format=webp', 'w=-640&format=webp', 'w=NaN&format=webp', 'w=Infinity&format=webp', 'w=100000&format=webp', 'w=640.5&format=webp', 'w=640&format=svg', 'w=640', 'format=webp', 'w=320&w=640&format=webp', 'w[]=640&format=webp', 'w=640&format=webp&url=https://example.test']) {
    assert.equal((await fetch(`${base}${photo}?${query}`)).status, 400, query);
  }
  assert.equal(transforms, count);
});

test('UPLOAD-IMAGE-06: raw requests remain unchanged and malformed image content falls back without a server error', async () => {
  const raw = await fetch(`${base}${photo}`);
  assert.equal(raw.headers.get('content-type'), 'image/png');
  assert.equal((await raw.arrayBuffer()).byteLength, (await fs.stat(path.join(directory, photo))).size);
  const name = `${randomUUID()}.png`;
  await fs.writeFile(path.join(directory, name), 'invalid-image-content');
  const corrupt = await fetch(`${base}${name}?w=640&format=webp`);
  assert.equal(corrupt.status, 200);
  assert.equal(corrupt.headers.get('content-type'), 'image/png');
  assert.equal(await corrupt.text(), 'invalid-image-content');
});

test('UPLOAD-IMAGE-07: EXIF orientation is respected and small uploads are never enlarged', async () => {
  const oriented = `${randomUUID()}.jpg`;
  await sharp({ create: { width: 720, height: 480, channels: 3, background: '#246880' } }).withMetadata({ orientation: 6 }).jpeg().toFile(path.join(directory, oriented));
  const portrait = await fetch(`${base}${oriented}?w=320&format=webp`);
  const image = await sharp(Buffer.from(await portrait.arrayBuffer())).metadata();
  assert.equal(image.width, 320);
  assert.equal(image.height, 480);
  const small = `${randomUUID()}.png`;
  await sharp({ create: { width: 100, height: 60, channels: 4, background: '#24688080' } }).png().toFile(path.join(directory, small));
  const result = await fetch(`${base}${small}?w=1600&format=webp`);
  const metadata = await sharp(Buffer.from(await result.arrayBuffer())).metadata();
  assert.equal(metadata.width, 100);
  assert.equal(metadata.height, 60);
});

test('UPLOAD-IMAGE-08: work and queue stay bounded under a burst, with excess requests falling back to originals', async () => {
  const names = Array.from({ length: 20 }, () => `${randomUUID()}.png`);
  const buffer = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#246880' } }).png().toBuffer();
  await Promise.all(names.map(name => fs.writeFile(path.join(directory, name), buffer)));
  let active = 0, peak = 0, called = 0;
  const app = express();
  app.use('/uploads', createOptimizedUploadHandler(directory, async () => {
    called++; active++; peak = Math.max(peak, active);
    await new Promise(resolve => setTimeout(resolve, 80));
    active--;
    return null;
  }), express.static(directory));
  const instance = await new Promise(resolve => { const running = app.listen(0, '127.0.0.1', () => resolve(running)); });
  try {
    const responses = await Promise.all(names.map(name => fetch(`http://127.0.0.1:${instance.address().port}/uploads/${name}?w=320&format=webp`)));
    assert.ok(responses.every(response => response.status === 200));
    assert.ok(peak <= 2, `Only two decoders may run, saw ${peak}`);
    assert.ok(called <= 16, `At most sixteen requests may be queued, saw ${called}`);
  } finally { instance.closeAllConnections(); await new Promise(resolve => instance.close(resolve)); }
});
