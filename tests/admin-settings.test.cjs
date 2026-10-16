// Admin settings acceptance tests. Uses its own disposable database/uploads;
// never reads, logs into, or changes the configured development/production DB.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { randomBytes } = require('node:crypto');
const serverRequire = createRequire(path.resolve(__dirname, '../server/package.json'));
const { MongoMemoryServer } = serverRequire('mongodb-memory-server');
const mongoose = serverRequire('mongoose');
const jwt = serverRequire('jsonwebtoken');
const root = fs.mkdtempSync(path.join(__dirname, 'admin-settings-test-'));
Object.assign(process.env, {
  NODE_ENV: 'test', MONGODB_URI: 'mongodb://127.0.0.1:1/not-used', UPLOAD_DIR: root,
  JWT_AT_SECRET: randomBytes(48).toString('hex'), JWT_RT_SECRET: randomBytes(48).toString('hex'),
  CORS_ORIGINS: 'http://localhost:5174', TRUST_PROXY_HOPS: '0', MAX_UPLOAD_MB: '25',
});
const password = 'Settings-' + randomBytes(12).toString('hex');
const newPassword = 'Changed-' + randomBytes(12).toString('hex');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=', 'base64');
const fields = ['backgroundImage', 'mainImage', 'sideImageOne', 'sideImageTwo'];
const applicationBody = { name: 'Settings Applicant', email: 'applicant@example.test', phone: '9999999999', pillar: 'Health', description: 'Requesting a health assessment.' };
let mongo, server, base, User, Application, Banner, defaults, applicationId, adminId;
class Session {
  cookies = new Map();
  async call(method, route, body, options = {}) {
    const headers = { 'X-Requested-With': 'XMLHttpRequest', ...options.headers };
    if (this.cookies.size) headers.Cookie = [...this.cookies].map(([key,value]) => `${key}=${value}`).join('; ');
    if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
    const result = await fetch(base + route, { method, headers, body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body) });
    for (const line of result.headers.getSetCookie()) {
      const pair = line.split(';')[0], index = pair.indexOf('='), key = pair.slice(0,index), value = pair.slice(index+1);
      if (value) this.cookies.set(key,value); else this.cookies.delete(key);
    }
    return { status: result.status, data: await result.json(), headers: result.headers };
  }
  copy() { const session = new Session(); session.cookies = new Map(this.cookies); return session; }
}
const admin = new Session(), user = new Session(), anon = new Session();
const expectStatus = (result, status) => { assert.equal(result.status, status, JSON.stringify(result.data)); return result.data; };
const formWithImage = (field, bytes = png, mime = 'image/png', name = 'image.png') => {
  const form = new FormData(); form.append(field, new Blob([bytes], { type: mime }), name); return form;
};
const uploadedFiles = () => fs.readdirSync(root).filter(name => !name.startsWith('.')).sort();
async function expectFiles(expected) {
  for (let attempt=0; attempt<30; attempt++) {
    if (JSON.stringify(uploadedFiles()) === JSON.stringify(expected)) return;
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  assert.deepEqual(uploadedFiles(), expected);
}
before(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('admin_settings');
  await mongoose.connect(process.env.MONGODB_URI);
  User = require('../server/dist/models/User').default;
  Application = require('../server/dist/models/BeneficiaryApplication').default;
  Banner = require('../server/dist/models/BlogBanner').default;
  await Promise.all([User.init(), Application.init(), Banner.init()]);
  adminId = String((await User.create({ fullname: 'Settings Administrator', email: 'settings-admin@example.test', password, role: 'admin' }))._id);
  await User.create({ fullname: 'Settings Member', email: 'settings-user@example.test', password, role: 'user' });
  const app = require('../server/dist/index').default;
  defaults = require('../server/dist/routes/blogBanner').DEFAULT_BANNER;
  server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  base = `http://127.0.0.1:${server.address().port}/api`;
  expectStatus(await admin.call('POST', '/auth/login', { email: 'settings-admin@example.test', password }), 200);
  expectStatus(await user.call('POST', '/auth/login', { email: 'settings-user@example.test', password }), 200);
}, { timeout: 600000 });
after(async () => {
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
  assert.equal(path.dirname(path.resolve(root)), path.resolve(__dirname));
  assert.ok(path.basename(root).startsWith('admin-settings-test-'));
  fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

test('ADM-SET-001 | Public banner defaults and empty application list', async () => {
  assert.deepEqual(expectStatus(await anon.call('GET','/blog-banner'),200).data, defaults);
  assert.deepEqual(expectStatus(await admin.call('GET','/applications'),200).data, []);
});

test('ADM-SET-002 | Anonymous and ordinary users cannot update/reset banner or list/change applications', async () => {
  const id = new mongoose.Types.ObjectId();
  for (const [session, status] of [[anon,401],[user,403]]) {
    for (const [method, route, body] of [
      ['PUT','/blog-banner',{mainImage:'https://example.test/unauthorized.png'}],
      ['DELETE','/blog-banner'],['GET','/applications'],
      ['PATCH',`/applications/${id}/status`,{status:'Approved'}],
    ]) expectStatus(await session.call(method,route,body),status);
    expectStatus(await session.call('PUT','/blog-banner',formWithImage('mainImage')),status);
  }
  assert.equal(await Banner.countDocuments(),0);
  assert.deepEqual(uploadedFiles(),[]);
});

test('ADM-SET-003 | Banner writes require CSRF verification even for an admin', async () => {
  expectStatus(await admin.call('PUT','/blog-banner',{mainImage:'https://example.test/test.png'}, {headers:{'X-Requested-With':''}}),403);
  expectStatus(await admin.call('DELETE','/blog-banner',undefined, {headers:{'X-Requested-With':''}}),403);
  assert.equal(await Banner.countDocuments(),0);
});

test('ADM-SET-004 | Set all four banner URLs and persist a partial change without losing other fields', async () => {
  const custom = Object.fromEntries(fields.map(field => [field,`https://example.test/${field}.png`]));
  assert.deepEqual(expectStatus(await admin.call('PUT','/blog-banner',custom),200).data,custom);
  custom.sideImageOne = 'https://example.test/replaced.png';
  assert.deepEqual(expectStatus(await admin.call('PUT','/blog-banner',{sideImageOne:` ${custom.sideImageOne} `,key:'another-banner',role:'admin'}),200).data,custom);
  assert.deepEqual(expectStatus(await anon.call('GET','/blog-banner'),200).data,custom);
  assert.equal(await Banner.countDocuments(),1);
  assert.equal((await Banner.findOne()).key,'blog-banner');
});

test('ADM-SET-005 | Empty or unsupported banner payloads fail without overwriting saved images', async () => {
  const saved = expectStatus(await anon.call('GET','/blog-banner'),200).data;
  for (const body of [{},{title:'Unknown'},{mainImage:' '},{mainImage:[]},{mainImage:123}]) {
    expectStatus(await admin.call('PUT','/blog-banner',body),400);
  }
  assert.deepEqual(expectStatus(await anon.call('GET','/blog-banner'),200).data,saved);
});

test('ADM-SET-006 | Dangerous image URLs reject the entire banner update', async () => {
  const saved = expectStatus(await anon.call('GET','/blog-banner'),200).data;
  for (const value of ['javascript:alert(1)','data:image/svg+xml,<svg/>','//example.test/a.png','/uploads/../secret']) {
    expectStatus(await admin.call('PUT','/blog-banner',{mainImage:value,sideImageTwo:'https://example.test/should-not-save.png'}),400);
    assert.deepEqual(expectStatus(await anon.call('GET','/blog-banner'),200).data,saved);
  }
});

test('ADM-SET-007 | Upload all four image slots; safe filenames and public bytes are preserved', async () => {
  const form = new FormData();
  for (const field of fields) form.append(field,new Blob([png],{type:'image/png'}),'../../script.html');
  form.append('mainImage','https://example.test/url-must-not-win.png');
  const saved = expectStatus(await admin.call('PUT','/blog-banner',form),200).data;
  assert.equal(new Set(Object.values(saved)).size,4);
  for (const field of fields) {
    assert.match(saved[field],/^\/uploads\/banner-[a-f0-9-]+\.png$/);
    const media = await fetch(base.replace(/\/api$/,'') + saved[field]);
    assert.equal(media.status,200); assert.equal(media.headers.get('content-type'),'image/png');
    assert.equal(media.headers.get('x-content-type-options'),'nosniff');
    assert.deepEqual(Buffer.from(await media.arrayBuffer()),png);
  }
  assert.deepEqual(expectStatus(await anon.call('GET','/blog-banner'),200).data,saved);
});

test('ADM-SET-008 | PDF, SVG and forged image bytes are rejected with no orphan uploads', async () => {
  const saved = expectStatus(await anon.call('GET','/blog-banner'),200).data, files = uploadedFiles();
  for (const [bytes,mime,name] of [[Buffer.from('%PDF-1.7'),'application/pdf','doc.pdf'],[Buffer.from('<svg/>'),'image/svg+xml','icon.svg'],[Buffer.from('<html>not an image</html>'),'image/png','forged.png']]) {
    expectStatus(await admin.call('PUT','/blog-banner',formWithImage('mainImage',bytes,mime,name)),415);
    await expectFiles(files);
  }
  assert.deepEqual(expectStatus(await anon.call('GET','/blog-banner'),200).data,saved);
});

test('ADM-SET-009 | Oversized banner image returns 413 with the correct 5MB limit', async () => {
  const files = uploadedFiles();
  const image = Buffer.concat([png,Buffer.alloc(5*1024*1024)]);
  const result = expectStatus(await admin.call('PUT','/blog-banner',formWithImage('mainImage',image)),413);
  assert.match(result.message,/\b5\s?MB\b/i);
  await expectFiles(files);
});

test('ADM-SET-010 | Unexpected and duplicate file slots are rejected without changing the banner', async () => {
  const saved = expectStatus(await anon.call('GET','/blog-banner'),200).data, files = uploadedFiles();
  expectStatus(await admin.call('PUT','/blog-banner',formWithImage('notABannerSlot')),413);
  const form = formWithImage('mainImage'); form.append('mainImage',new Blob([png],{type:'image/png'}),'duplicate.png');
  expectStatus(await admin.call('PUT','/blog-banner',form),413);
  await expectFiles(files);
  assert.deepEqual(expectStatus(await anon.call('GET','/blog-banner'),200).data,saved);
});

test('ADM-SET-011 | Failed multipart validation removes uploaded files and preserves saved data', async () => {
  const saved = expectStatus(await anon.call('GET','/blog-banner'),200).data, files = uploadedFiles();
  const form = formWithImage('mainImage'); form.append('sideImageTwo','javascript:alert(1)');
  expectStatus(await admin.call('PUT','/blog-banner',form),400);
  await expectFiles(files);
  assert.deepEqual(expectStatus(await anon.call('GET','/blog-banner'),200).data,saved);
});

test('ADM-SET-012 | Reset restores all four shipped images and repeated reset is safe', async () => {
  for(let count=0;count<2;count++) assert.deepEqual(expectStatus(await admin.call('DELETE','/blog-banner'),200).data,defaults);
  assert.deepEqual(expectStatus(await anon.call('GET','/blog-banner'),200).data,defaults);
  assert.equal(await Banner.countDocuments(),1);
});

test('ADM-SET-013 | All five application pillars submit as Pending regardless of client status', async () => {
  for (const pillar of ['Health','Education','Livelihood','Financial Assistance','Other']) {
    const created = expectStatus(await anon.call('POST','/applications',{...applicationBody,pillar,status:'Approved',createdAt:'2000-01-01'}),201).data;
    assert.equal(created.status,'Pending'); assert.equal(created.pillar,pillar);
    assert.ok(Date.now()-new Date(created.createdAt).getTime()<60000);
    applicationId = created._id;
  }
  assert.equal(expectStatus(await admin.call('GET','/applications'),200).data.length,5);
});

test('ADM-SET-014 | Application validation rejects missing, empty, invalid email, oversized and invalid pillar fields', async () => {
  const beforeCount = await Application.countDocuments();
  for(const field of ['name','email','phone','pillar','description']) {
    expectStatus(await anon.call('POST','/applications',{...applicationBody,[field]:' '}),400);
  }
  for(const change of [{email:'invalid'},{name:{$ne:null}},{description:'x'.repeat(10001)},{pillar:'Not a real pillar'}]) {
    expectStatus(await anon.call('POST','/applications',{...applicationBody,...change}),400);
  }
  assert.equal(await Application.countDocuments(),beforeCount);
});

test('ADM-SET-015 | Admin application list exposes submitted fields and orders newest first', async () => {
  const list = expectStatus(await admin.call('GET','/applications'),200).data;
  assert.equal(list.length,5);
  const application = list.find(record=>record._id===applicationId);
  for(const field of ['name','email','phone','description']) assert.equal(application[field],applicationBody[field]);
  for(let index=1;index<list.length;index++) assert.ok(new Date(list[index-1].createdAt)>=new Date(list[index].createdAt));
});

test('ADM-SET-016 | Admin can persist every application status transition and repeat the current status', async () => {
  const statuses = ['Pending','Reviewed','Approved','Rejected'];
  for (const from of statuses) {
    expectStatus(await admin.call('PATCH',`/applications/${applicationId}/status`,{status:from}),200);
    for (const to of statuses) {
      const updated = expectStatus(await admin.call('PATCH',`/applications/${applicationId}/status`,{status:to,name:'Must not change',email:'intruder@example.test'}),200).data;
      assert.equal(updated.status,to); assert.equal(updated.name,applicationBody.name); assert.equal(updated.email,applicationBody.email);
      assert.equal((await Application.findById(applicationId)).status,to);
      assert.ok(new Date(updated.updatedAt)>=new Date(updated.createdAt));
      expectStatus(await admin.call('PATCH',`/applications/${applicationId}/status`,{status:from}),200);
    }
  }
});

test('ADM-SET-017 | Invalid, missing and object-valued statuses leave application unchanged', async () => {
  const saved = (await Application.findById(applicationId)).status;
  for(const status of ['approved','Unknown','',null,[],{$set:'Approved'},undefined]) {
    expectStatus(await admin.call('PATCH',`/applications/${applicationId}/status`,{status}),400);
  }
  assert.equal((await Application.findById(applicationId)).status,saved);
});

test('ADM-SET-018 | Invalid application ID is 400, missing record is 404, and CSRF is enforced', async () => {
  expectStatus(await admin.call('PATCH','/applications/not-an-id/status',{status:'Approved'}),400);
  expectStatus(await admin.call('PATCH',`/applications/${new mongoose.Types.ObjectId()}/status`,{status:'Approved'}),404);
  expectStatus(await admin.call('PATCH',`/applications/${applicationId}/status`,{status:'Approved'},{headers:{'X-Requested-With':''}}),403);
});

test('ADM-SET-019 | Admin login returns safe user data and session cookies', async () => {
  const result = await admin.call('POST','/auth/login',{email:' SETTINGS-ADMIN@EXAMPLE.TEST ',password});
  const data = expectStatus(result,200).user;
  assert.equal(data._id,adminId); assert.equal(data.role,'admin'); assert.equal(data.password,undefined);
  const cookies = result.headers.getSetCookie(); assert.equal(cookies.length,2);
  for(const cookie of cookies) { assert.match(cookie,/HttpOnly/i); assert.match(cookie,/SameSite=Lax/i); }
  assert.equal(expectStatus(await admin.call('GET','/auth/me'),200).user.password,undefined);
});

test('ADM-SET-020 | Admin profile edits persist while identity and role cannot be changed', async () => {
  const updated = expectStatus(await admin.call('PATCH','/auth/me',{fullname:' Updated Administrator ',picture:'https://example.test/avatar.png',email:'different@example.test',role:'user',_id:new mongoose.Types.ObjectId()}),200).user;
  assert.equal(updated.fullname,'Updated Administrator'); assert.equal(updated.picture,'https://example.test/avatar.png');
  assert.equal(updated.email,'settings-admin@example.test'); assert.equal(updated.role,'admin'); assert.equal(updated._id,adminId);
  const fresh = new Session(); expectStatus(await fresh.call('POST','/auth/login',{email:'settings-admin@example.test',password}),200);
  assert.equal(expectStatus(await fresh.call('GET','/auth/me'),200).user.fullname,updated.fullname);
});

test('ADM-SET-021 | Invalid profile values and failed password change never partially save the name', async () => {
  const previous = expectStatus(await admin.call('GET','/auth/me'),200).user;
  for(const body of [{fullname:''},{fullname:'x'.repeat(121)},{picture:'javascript:alert(1)'},{fullname:'Must not save',currentPassword:'wrong-password',newPassword},{fullname:'Must not save',newPassword},{newPassword:'short',currentPassword:password},{newPassword:'x'.repeat(73),currentPassword:password}]) {
    expectStatus(await admin.call('PATCH','/auth/me',body),400);
  }
  const after = expectStatus(await admin.call('GET','/auth/me'),200).user;
  assert.equal(after.fullname,previous.fullname); assert.equal(after.picture,previous.picture);
});

test('ADM-SET-022 | Admin avatar upload is persisted and malformed content is rejected', async () => {
  const updated = expectStatus(await admin.call('PATCH','/auth/me',formWithImage('avatar')),200).user;
  assert.match(updated.picture,/^\/uploads\/avatar-[a-f0-9-]+\.png$/);
  const files = uploadedFiles();
  expectStatus(await admin.call('PATCH','/auth/me',formWithImage('avatar',Buffer.from('<svg/>'),'image/png')),415);
  await expectFiles(files);
  assert.equal(expectStatus(await admin.call('GET','/auth/me'),200).user.picture,updated.picture);
});

test('ADM-SET-023 | Expired admin access cookie refreshes and permits a protected action', async () => {
  const payload = jwt.decode(admin.cookies.get('accessToken')); delete payload.iat; delete payload.exp;
  admin.cookies.set('accessToken',jwt.sign(payload,process.env.JWT_AT_SECRET,{expiresIn:-1}));
  expectStatus(await admin.call('GET','/applications'),401);
  expectStatus(await admin.call('POST','/auth/refresh'),200);
  expectStatus(await admin.call('GET','/applications'),200);
});

test('ADM-SET-024 | Removing the admin role immediately blocks banner/application changes', async () => {
  await User.updateOne({_id:adminId},{$set:{role:'user'}});
  try {
    expectStatus(await admin.call('PUT','/blog-banner',{mainImage:'https://example.test/blocked.png'}),403);
    expectStatus(await admin.call('DELETE','/blog-banner'),403);
    expectStatus(await admin.call('GET','/applications'),403);
    expectStatus(await admin.call('PATCH',`/applications/${applicationId}/status`,{status:'Approved'}),403);
  } finally { await User.updateOne({_id:adminId},{$set:{role:'admin'}}); }
});

test('ADM-SET-025 | Admin password change invalidates all other sessions and accepts only the new password', async () => {
  const previous = admin.copy(); const second = new Session();
  expectStatus(await second.call('POST','/auth/login',{email:'settings-admin@example.test',password}),200);
  expectStatus(await admin.call('PATCH','/auth/me',{currentPassword:password,newPassword}),200);
  for(const session of [previous,second]) {
    expectStatus(await session.call('GET','/applications'),401);
    expectStatus(await session.call('POST','/auth/refresh'),401);
  }
  expectStatus(await admin.call('GET','/applications'),200);
  const fresh = new Session();
  expectStatus(await fresh.call('POST','/auth/login',{email:'settings-admin@example.test',password}),401);
  expectStatus(await fresh.call('POST','/auth/login',{email:'settings-admin@example.test',password:newPassword}),200);
  expectStatus(await fresh.call('GET','/applications'),200);
});

test('ADM-SET-026 | Admin logout clears cookies and revokes copied access and refresh tokens', async () => {
  const copied = admin.copy();
  const result = await admin.call('POST','/auth/logout'); expectStatus(result,200); assert.equal(admin.cookies.size,0);
  assert.equal(result.headers.getSetCookie().length,2);
  expectStatus(await copied.call('GET','/applications'),401);
  expectStatus(await copied.call('POST','/auth/refresh'),401);
  expectStatus(await admin.call('POST','/auth/logout'),200);
});
