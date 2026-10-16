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
const root = fs.mkdtempSync(path.join(__dirname, 'production-test-'));
// Every connection and upload stays in this test run, never server/.env's DB.
Object.assign(process.env, {
  NODE_ENV: 'test', MONGODB_URI: 'mongodb://127.0.0.1:1/not-used', UPLOAD_DIR: root,
  JWT_AT_SECRET: randomBytes(48).toString('hex'), JWT_RT_SECRET: randomBytes(48).toString('hex'),
  CORS_ORIGINS: 'http://localhost:5174', TRUST_PROXY_HOPS: '0',
});
let mongo, server, base, User, Blog, admin, user, userId, adminId, storyId;
const password = 'Test-only-' + randomBytes(12).toString('hex');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=', 'base64');
class Session {
  cookies = new Map();
  async call(method, route, body, options = {}) {
    const headers = { 'X-Requested-With': 'XMLHttpRequest', ...options.headers };
    if (this.cookies.size) headers.Cookie = [...this.cookies].map(([k,v]) => `${k}=${v}`).join('; ');
    if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + route, { method, headers, body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body) });
    for (const line of res.headers.getSetCookie()) {
      const pair = line.split(';')[0], index = pair.indexOf('='), key = pair.slice(0,index), value = pair.slice(index+1);
      if (value) this.cookies.set(key,value); else this.cookies.delete(key);
    }
    return { status: res.status, data: await res.json(), headers: res.headers };
  }
}
const anon = new Session();
const expectStatus = (result, status) => { assert.equal(result.status, status, JSON.stringify(result.data)); return result.data; };
before(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('production_test');
  await mongoose.connect(process.env.MONGODB_URI);
  User = require('../server/dist/models/User').default;
  Blog = require('../server/dist/models/Blog').default;
  await User.init(); await Blog.init();
  const created = await User.create({ fullname: 'Test Administrator', email: 'admin@example.test', password, role: 'admin' });
  adminId = String(created._id);
  const app = require('../server/dist/index').default;
  server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  base = `http://127.0.0.1:${server.address().port}/api`;
  admin = new Session(); user = new Session();
}, { timeout: 600000 });
after(async () => {
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
  assert.equal(path.dirname(path.resolve(root)), path.resolve(__dirname));
  assert.ok(path.basename(root).startsWith('production-test-'));
  fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

test('health, readiness and security headers', async () => {
  const result = await anon.call('GET','/ready'); expectStatus(result,200);
  assert.equal(result.headers.get('x-content-type-options'),'nosniff');
  assert.equal(result.headers.get('x-powered-by'),null);
});
test('browser writes require CSRF header and allowed origin', async () => {
  expectStatus(await anon.call('POST','/auth/login',{}, {headers:{'X-Requested-With':''}}),403);
  expectStatus(await anon.call('POST','/auth/login',{}, {headers:{Origin:'https://attacker.example'}}),403);
});
test('anonymous session discovery succeeds without relaxing protected authentication', async () => {
  const result = await anon.call('GET', '/auth/session');
  assert.deepEqual(expectStatus(result, 200), { success: true, user: null });
  assert.equal(result.headers.get('cache-control'), 'no-store');
  assert.equal(result.headers.getSetCookie().length, 0);
  expectStatus(await anon.call('GET', '/auth/me'), 401);
  const malformed = new Session();
  malformed.cookies.set('accessToken', 'forged');
  expectStatus(await malformed.call('GET', '/auth/session'), 401);
});
test('signup cannot grant admin and never returns password', async () => {
  const result = await user.call('POST','/auth/signup',{fullname:'Test User', email:'user@example.test', password, role:'admin'});
  const data=expectStatus(result,201); userId=data.user._id;
  assert.equal(data.user.role,'user'); assert.equal(data.user.password,undefined);
  assert.ok(user.cookies.has('accessToken')); assert.ok(user.cookies.has('refreshToken'));
  assert.match(result.headers.getSetCookie().join(';'),/HttpOnly/);
});
test('invalid, short and bcrypt-truncated passwords are rejected', async () => {
  for(const candidate of ['short', 'a'.repeat(73), '😀'.repeat(20)]) {
    expectStatus(await anon.call('POST','/auth/signup',{fullname:'Invalid',email:'invalid@example.test',password:candidate}),400);
  }
});
test('duplicate signup returns a client error', async () => {
  expectStatus(await anon.call('POST','/auth/signup',{fullname:'Duplicate',email:'USER@example.test',password}),400);
});
test('user and admin can log in with normalized emails', async () => {
  expectStatus(await user.call('POST','/auth/login',{email:' USER@example.test ',password}),200);
  const data=expectStatus(await admin.call('POST','/auth/login',{email:'ADMIN@example.test',password}),200);
  assert.equal(data.user.role,'admin');
});
test('wrong credentials and query operator injection fail', async () => {
  expectStatus(await anon.call('POST','/auth/login',{email:'user@example.test',password:'incorrect'}),401);
  expectStatus(await anon.call('POST','/auth/login',{email:{$ne:null},password}),400);
});
test('session discovery authenticates both roles and preserves refresh after access expiry', async () => {
  for (const [session, role] of [[user, 'user'], [admin, 'admin']]) {
    const data = expectStatus(await session.call('GET', '/auth/session'), 200);
    assert.equal(data.user.role, role);
    assert.equal(data.user.password, undefined);
    assert.equal(data.user.passwordResetTokenHash, undefined);
  }
  const saved = user.cookies.get('accessToken');
  user.cookies.delete('accessToken');
  expectStatus(await user.call('GET', '/auth/session'), 401);
  expectStatus(await user.call('POST', '/auth/refresh'), 200);
  assert.equal(expectStatus(await user.call('GET', '/auth/session'), 200).user._id, userId);
  assert.ok(saved);
});
test('anonymous and regular users cannot access any admin collection', async () => {
  for(const route of ['/admin/reels','/admin/resources','/admin/reviews','/admin/blogs','/applications','/contact','/volunteer','/partnership','/csr']) {
    expectStatus(await anon.call('GET',route),401);
    expectStatus(await user.call('GET',route),403);
    expectStatus(await admin.call('GET',route),200);
  }
});
test('expired access token is recoverable using refresh cookie', async () => {
  const payload=jwt.decode(user.cookies.get('accessToken'));
  delete payload.iat; delete payload.exp;
  user.cookies.set('accessToken',jwt.sign(payload,process.env.JWT_AT_SECRET,{expiresIn:-1}));
  expectStatus(await user.call('GET','/auth/me'),401);
  expectStatus(await user.call('POST','/auth/refresh'),200);
  const data=expectStatus(await user.call('GET','/auth/me'),200);
  assert.equal(data.user._id,userId); assert.equal(data.user.password,undefined);
});
test('admin creates, edits, publishes and deletes content with persistent public results', async () => {
  for(const [collection,body,field] of [
    ['reels',{title:'Test Reel',category:'Healthcare',location:'Test'},'title'],
    ['resources',{title:'Test Report',resourceType:'annual_report'},'title'],
    ['reviews',{name:'Test Partner',comment:'Test feedback',rating:4},'name'],
  ]) {
    const created=expectStatus(await admin.call('POST',`/admin/${collection}`,body),201).data;
    expectStatus(await admin.call('PUT',`/admin/${collection}/${created._id}`,{[field]:'Updated'}),200);
    const publicData=expectStatus(await anon.call('GET',`/${collection}`),200).data;
    assert.equal(publicData.find(x=>x._id===created._id)[field],'Updated');
    expectStatus(await admin.call('DELETE',`/admin/${collection}/${created._id}`),200);
    assert.ok(!expectStatus(await anon.call('GET',`/${collection}`),200).data.some(x=>x._id===created._id));
  }
});
test('invalid admin updates and IDs return client errors', async () => {
  const created=expectStatus(await admin.call('POST','/admin/reviews',{name:'Test',comment:'Feedback'}),201).data;
  expectStatus(await admin.call('PUT',`/admin/reviews/${created._id}`,{rating:99}),400);
  expectStatus(await admin.call('PUT','/admin/reviews/not-an-id',{}),400);
});
test('user posts stay private and rich text is sanitized', async () => {
  const data=expectStatus(await user.call('POST','/blogs',{title:'Private Story',category:'Healthcare',content:'<p>Safe</p><script>alert(1)</script><img src=x onerror="alert(1)">',status:'approved'}),201);
  storyId=data.data._id; assert.equal(data.data.status,'pending'); assert.doesNotMatch(data.data.content,/<script|onerror/);
  for(const route of ['/blogs','/blogs?status=pending','/blogs?status=draft,pending,approved','/blogs?status[]=pending']) {
    const publicData=expectStatus(await anon.call('GET',route),200).data;
    assert.ok(!publicData.some(x=>x._id===storyId));
  }
  expectStatus(await anon.call('GET',`/blogs/${storyId}`),404);
  expectStatus(await anon.call('GET',`/blogs/${storyId}/comments`),404);
  expectStatus(await user.call('POST',`/blogs/${storyId}/like`),404);
  expectStatus(await user.call('POST',`/blogs/${storyId}/comment`,{text:'hidden'}),404);
});
test('admin approval is visible publicly and invalid status is rejected', async () => {
  expectStatus(await admin.call('PATCH',`/admin/blogs/${storyId}`,{status:'approved'}),200);
  expectStatus(await anon.call('GET',`/blogs/${storyId}`),200);
  expectStatus(await admin.call('PATCH',`/admin/blogs/${storyId}`,{status:'nonsense'}),400);
});
test('another user cannot edit or delete someone else’s story', async () => {
  const other=new Session();
  expectStatus(await other.call('POST','/auth/signup',{fullname:'Other',email:'other@example.test',password}),201);
  expectStatus(await other.call('PUT',`/blogs/${storyId}`,{title:'Hijacked'}),404);
  expectStatus(await other.call('DELETE',`/blogs/${storyId}`),404);
});

test('legacy stored HTML is sanitized for public, author and admin readers', async () => {
  const legacy = await Blog.create({ title: 'Legacy', slug: 'legacy', category: 'Healthcare', impactPillar: 'Social', author: userId, status: 'approved', content: '<p>Legacy text</p><script>alert(1)</script><img src=x onerror="alert(1)">' });
  for (const [session, route] of [[anon, '/blogs'], [user, '/blogs/me'], [admin, '/admin/blogs']]) {
    const record = expectStatus(await session.call('GET', route), 200).data.find(row => row._id === String(legacy._id));
    assert.ok(record); assert.doesNotMatch(record.content, /<script|onerror/);
  }
  assert.doesNotMatch(expectStatus(await anon.call('GET', '/blogs/legacy'), 200).content, /<script|onerror/);
});
test('likes toggle consistently and comments persist', async () => {
  const first=expectStatus(await user.call('POST',`/blogs/${storyId}/like`),200);
  assert.equal(first.isLiked,true); assert.equal(first.totalLikes,1);
  const second=expectStatus(await user.call('POST',`/blogs/${storyId}/like`),200);
  assert.equal(second.isLiked,false); assert.equal(second.totalLikes,0);
  expectStatus(await user.call('POST',`/blogs/${storyId}/comment`,{text:'A useful update'}),201);
  assert.equal(expectStatus(await anon.call('GET',`/blogs/${storyId}/comments`),200).length,1);
});
test('banner uploads persist and reject disguised HTML and oversized files', async () => {
  const form=new FormData(); form.append('mainImage',new Blob([png],{type:'image/png'}),'../../test.html');
  const result=expectStatus(await admin.call('PUT','/blog-banner',form),200);
  assert.match(result.data.mainImage,/^\/uploads\/banner-.*\.png$/);
  assert.equal(expectStatus(await anon.call('GET','/blog-banner'),200).data.mainImage,result.data.mainImage);
  const invalid=new FormData(); invalid.append('mainImage',new Blob(['<script>bad</script>'],{type:'image/png'}),'x.png');
  expectStatus(await admin.call('PUT','/blog-banner',invalid),415);
  const big=new FormData();big.append('mainImage',new Blob([Buffer.alloc(6*1024*1024)],{type:'image/png'}),'large.png');
  expectStatus(await admin.call('PUT','/blog-banner',big),413);
  expectStatus(await admin.call('DELETE','/blog-banner'),200);
});
test('public forms accept valid input, protect submissions, reject invalid email', async () => {
  const fixtures={
    contact:{name:'Test',email:'forms@example.test',subject:'Test',message:'Hello'},
    volunteer:{firstName:'Test',lastName:'User',email:'forms@example.test',phone:'9999999999',city:'Delhi',availability:'Weekends',interests:[]},
    partnership:{orgName:'Test',orgType:'NGO',contactName:'Test',email:'forms@example.test',phone:'9999999999',scope:'Local',focusAreas:[]},
    csr:{companyName:'Test',contactPerson:'Test',email:'forms@example.test',phone:'9999999999',budget:'100000',notes:'Test collaboration',csrPillars:[]},
  };
  for(const [route,body]of Object.entries(fixtures)) {
    expectStatus(await anon.call('POST',`/${route}`,body),201);
    expectStatus(await anon.call('POST',`/${route}`,{...body,email:'invalid'}),400);
  }
  expectStatus(await anon.call('POST','/newsletter',{email:'subscribe@example.test'}),201);
});
test('profile edits do not grant roles and password change revokes older sessions', async () => {
  const previous=new Session(); expectStatus(await previous.call('POST','/auth/login',{email:'user@example.test',password}),200);
  expectStatus(await user.call('PATCH','/auth/me',{fullname:'Updated User',role:'admin'}),200);
  assert.equal(expectStatus(await user.call('GET','/auth/me'),200).user.role,'user');
  expectStatus(await user.call('PATCH','/auth/me',{currentPassword:password,newPassword:password+'New'}),200);
  expectStatus(await previous.call('GET','/auth/me'),401);
  expectStatus(await previous.call('POST','/auth/refresh'),401);
  expectStatus(await user.call('GET','/auth/me'),200);
});
test('removing admin access takes effect without waiting for token expiry', async () => {
  await User.updateOne({_id:adminId},{$set:{role:'user'}});
  expectStatus(await admin.call('GET','/admin/reels'),403);
  await User.updateOne({_id:adminId},{$set:{role:'admin'}});
});
test('logout revokes copied access and refresh cookies', async () => {
  const stolen=new Session(); stolen.cookies=new Map(user.cookies);
  expectStatus(await user.call('POST','/auth/logout'),200); assert.equal(user.cookies.size,0);
  expectStatus(await stolen.call('GET','/auth/me'),401);
  expectStatus(await stolen.call('POST','/auth/refresh'),401);
});
test('unconfigured payments do not acknowledge payment processing', async () => {
  expectStatus(await anon.call('POST','/webhooks/payment',{}),503);
});
