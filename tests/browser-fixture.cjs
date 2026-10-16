// Disposable, same-origin preview of the production bundle for browser QA.
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes, randomUUID } = require('node:crypto');
const { createRequire } = require('node:module');
const serverRequire = createRequire(path.resolve(__dirname, '../server/package.json'));
const mongoose = serverRequire('mongoose');
const express = serverRequire('express');
const { MongoMemoryServer } = serverRequire('mongodb-memory-server');
const root = fs.mkdtempSync(path.join(__dirname, 'browser-test-'));
const port = Number(process.env.BROWSER_QA_PORT || 5180);
const artifacts = path.join(__dirname, 'artifacts');
let mongo, server, smtp;
async function main() {
  fs.mkdirSync(artifacts, { recursive: true });
  if (process.env.QA_CAPTURE_EMAIL === 'true') {
    const { SMTPServer } = serverRequire('smtp-server');
    smtp = new SMTPServer({
      authOptional: true, disabledCommands: ['AUTH', 'STARTTLS'],
      onData(stream, _session, callback) {
        const chunks = [];
        stream.on('data', chunk => chunks.push(chunk));
        stream.on('end', () => {
          fs.writeFileSync(path.join(artifacts, 'password-reset-email.eml'), Buffer.concat(chunks));
          callback();
        });
        stream.on('error', callback);
      },
    });
    await new Promise((resolve, reject) => {
      smtp.on('error', reject);
      smtp.listen(0, '127.0.0.1', resolve);
    });
    Object.assign(process.env, {
      SMTP_HOST: '127.0.0.1', SMTP_PORT: String(smtp.server.address().port), SMTP_SECURE: 'false',
      SMTP_USER: '', SMTP_PASSWORD: '', SMTP_FROM: 'no-reply@example.test',
      EMAIL_HOST: '', MAIL_USERNAME: '', MAIL_PASSWORD: '', MAIL_PORT: '', MAIL_SECURE: '', MAIL_FROM: '',
      APP_URL: `http://127.0.0.1:${port}`,
    });
  }
  mongo = await MongoMemoryServer.create();
  Object.assign(process.env, {
    NODE_ENV: 'test', MONGODB_URI: mongo.getUri('browser_test'), UPLOAD_DIR: root,
    JWT_AT_SECRET: randomBytes(48).toString('hex'), JWT_RT_SECRET: randomBytes(48).toString('hex'),
    ACCESS_TOKEN_TTL: '20s', REFRESH_TOKEN_TTL: '1h', TRUST_PROXY_HOPS: '0',
    CORS_ORIGINS: `http://127.0.0.1:${port}`,
  });
  await mongoose.connect(process.env.MONGODB_URI);
  const User = require('../server/dist/models/User').default;
  const password = randomBytes(18).toString('base64url');
  await User.create({ fullname: 'QA Administrator', email: 'admin@example.test', password, role: 'admin' });
  const member = await User.create({ fullname: 'QA Member', email: 'member@example.test', password, role: 'user' });
  const Blog = require('../server/dist/models/Blog').default;
  await Blog.insertMany(Array.from({ length: 14 }, (_, index) => ({
    title: index === 0 ? 'QA Pending Story' : index === 1 ? 'QA Reject Story' : `QA Archive Story ${index}`,
    slug: `qa-story-${index}`, category: 'Healthcare', impactPillar: 'Social',
    content: '<p>Disposable story for the administrator acceptance tests.</p>',
    author: member._id, status: index < 2 ? 'pending' : index === 2 ? 'draft' : 'approved',
    featuredImage: { url: '/ashamei.png' }, createdAt: new Date(Date.now() - index * 60000),
  })));
  const Application = require('../server/dist/models/BeneficiaryApplication').default;
  await Application.create({ name: 'QA Applicant', email: 'applicant@example.test', phone: '9999999999', pillar: 'Health', description: 'Disposable application for status workflow testing.' });
  if (process.env.QA_REEL_VIDEO) {
    const filename = randomUUID() + '.mp4';
    fs.copyFileSync(process.env.QA_REEL_VIDEO, path.join(root, filename));
    const Reel = require('../server/dist/models/Reel').default;
    await Reel.insertMany(Array.from({length:6}, (_, index) => ({
      title: `QA Autoplay Clip ${index + 1}`, category: 'Playback test', location: 'Local QA',
      thumbnailUrl: `http://127.0.0.1:${port}/ashamei.png`, videoUrl: `/uploads/${filename}`,
    })));
  }
  fs.writeFileSync(path.join(artifacts, 'browser-credentials.json'), JSON.stringify({ email: 'admin@example.test', password, memberEmail: 'member@example.test' }));
  fs.copyFileSync(path.resolve(__dirname, '../client/public/ashamei.png'), path.join(artifacts, 'qa-upload.png'));
  fs.writeFileSync(path.join(artifacts, 'qa-document.pdf'), '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF');
  const api = require('../server/dist/index').default;
  const app = express();
  app.use((req, res, next) => req.path.startsWith('/api/') || req.path.startsWith('/uploads/') ? api(req, res, next) : next());
  const clientDist = path.resolve(__dirname, '../client/dist');
  app.use(express.static(clientDist, { redirect: false }));
  app.get('*', (req, res, next) => {
    const page = path.resolve(clientDist, `.${req.path}`, 'index.html');
    if (page.startsWith(clientDist + path.sep) && fs.existsSync(page)) return res.sendFile(page);
    next();
  });
  app.get('*', (_req, res) => res.sendFile(path.resolve(__dirname, '../client/dist/app.html')));
  server = app.listen(port, '127.0.0.1', () => console.log(`Disposable QA preview ready: http://127.0.0.1:${port} (credentials: tests/artifacts/browser-credentials.json)`));
}
async function cleanup() {
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  if (smtp) await new Promise(resolve => smtp.close(resolve));
  await mongoose.disconnect(); if (mongo) await mongo.stop();
  if (path.dirname(path.resolve(root)) === path.resolve(__dirname) && path.basename(root).startsWith('browser-test-')) fs.rmSync(root,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
process.on('SIGINT', () => cleanup().then(() => process.exit(0)));
process.on('SIGTERM', () => cleanup().then(() => process.exit(0)));
// A graceful stop command also works with Windows pipe-based terminal sessions.
process.stdin.on('data', data => { if (data.toString().trim() === 'stop') cleanup().then(() => process.exit(0)); });
main().catch(async error => { console.error(error); await cleanup(); process.exit(1); });
