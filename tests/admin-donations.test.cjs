// Verifies donation route auth boundaries and that unauthenticated/unauthorized
// callers cannot access private donor data or mutate donation records.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { randomBytes } = require('node:crypto');
const serverRequire = createRequire(path.resolve(__dirname, '../server/package.json'));
const { MongoMemoryServer } = serverRequire('mongodb-memory-server');
const mongoose = serverRequire('mongoose');
const root = fs.mkdtempSync(path.join(__dirname, 'admin-donations-test-'));
Object.assign(process.env, {
  NODE_ENV: 'test', MONGODB_URI: 'mongodb://127.0.0.1:1/not-used', UPLOAD_DIR: root,
  JWT_AT_SECRET: randomBytes(48).toString('hex'), JWT_RT_SECRET: randomBytes(48).toString('hex'),
  CORS_ORIGINS: 'http://localhost:5174', TRUST_PROXY_HOPS: '0',
});
const password = 'Donation-boundary-' + randomBytes(12).toString('hex');
let mongo, server, base, Donation, Transaction, Receipt, Recurring, donationId, initialDonationCount;
class Session {
  cookies = new Map();
  async call(method, route, body) {
    const headers = { 'X-Requested-With': 'XMLHttpRequest' };
    if (this.cookies.size) headers.Cookie = [...this.cookies].map(([key,value]) => `${key}=${value}`).join('; ');
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const result = await fetch(base + route, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)});
    for(const line of result.headers.getSetCookie()) {
      const pair = line.split(';')[0], index = pair.indexOf('='), key = pair.slice(0,index), value = pair.slice(index+1);
      if(value) this.cookies.set(key,value); else this.cookies.delete(key);
    }
    return {status:result.status,data:await result.json()};
  }
}
const anon = new Session(), user = new Session(), admin = new Session();
const expectStatus = (result,status) => {assert.equal(result.status,status,JSON.stringify(result.data)); return result.data;};
before(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('admin_donation_boundary');
  await mongoose.connect(process.env.MONGODB_URI);
  const User = require('../server/dist/models/User').default;
  Donation = require('../server/dist/models/Donation').default;
  Transaction = require('../server/dist/models/PaymentTransaction').default;
  Receipt = require('../server/dist/models/Receipt').default;
  Recurring = require('../server/dist/models/RecurringDonation').default;
  await Promise.all([User.init(),Donation.init(),Transaction.init(),Receipt.init(),Recurring.init()]);
  await User.create({fullname:'Gap Administrator',email:'gap-admin@example.test',password,role:'admin'});
  const donor = await User.create({fullname:'Gap Member',email:'gap-user@example.test',password,role:'user'});
  donationId = String((await Donation.create({userId:donor._id,firstName:'Private',lastName:'Donor',email:'private-donor@example.test',amount:100,status:'pending'}))._id);
  initialDonationCount = await Donation.countDocuments();
  const app = require('../server/dist/index').default;
  server = await new Promise(resolve=> {const instance=app.listen(0,'127.0.0.1',()=>resolve(instance));});
  base = `http://127.0.0.1:${server.address().port}/api`;
  expectStatus(await admin.call('POST','/auth/login',{email:'gap-admin@example.test',password}),200);
  expectStatus(await user.call('POST','/auth/login',{email:'gap-user@example.test',password}),200);
},{timeout:600000});
after(async()=>{
  if(server) {server.closeAllConnections(); await new Promise(resolve=>server.close(resolve));}
  await mongoose.disconnect(); if(mongo) await mongo.stop();
  assert.equal(path.dirname(path.resolve(root)),path.resolve(__dirname));
  assert.ok(path.basename(root).startsWith('admin-donations-test-'));
  fs.rmSync(root,{recursive:true,force:true,maxRetries:5,retryDelay:100});
});

test('ADM-DON-001 | Admin-only donation list and analytics enforce auth boundaries',async()=>{
  // Anon gets 401 on admin routes
  for(const route of ['/donate','/donate/analytics']) {
    const anonResult = expectStatus(await anon.call('GET',route),401);
    assert.equal(anonResult.success,false);
    assert.doesNotMatch(JSON.stringify(anonResult),/private-donor@example\.test/);
  }
  // Regular user gets 403 on admin routes
  for(const route of ['/donate','/donate/analytics']) {
    const userResult = expectStatus(await user.call('GET',route),403);
    assert.equal(userResult.success,false);
    assert.doesNotMatch(JSON.stringify(userResult),/private-donor@example\.test/);
  }
  // Admin gets 200
  for(const route of ['/donate','/donate/analytics']) {
    expectStatus(await admin.call('GET',route),200);
  }
});

test('ADM-DON-002 | Donor history, summary, recurring and detail routes require authentication',async()=>{
  const routes = ['/donate/my','/donate/my/summary','/donate/my/recurring',`/donate/my/${donationId}`];
  // Anon gets 401
  for(const route of routes) {
    const anonResult = expectStatus(await anon.call('GET',route),401);
    assert.doesNotMatch(JSON.stringify(anonResult),/private-donor@example\.test/);
  }
  // Authenticated user can access own routes
  for(const route of routes) {
    const result = await user.call('GET',route);
    assert.ok([200,404].includes(result.status), `expected 200 or 404 for ${route}, got ${result.status}`);
  }
});

test('ADM-DON-003 | Donation submission works but fabricated mutations cannot change/delete records',async()=>{
  // POST /donate is public — it creates a donation intent
  expectStatus(await anon.call('POST','/donate',{firstName:'New',lastName:'Donor',email:'new@example.test',amount:999}),201);
  // PUT, PATCH, DELETE do not exist on donation routes — 404
  for(const session of [anon,user,admin]) {
    expectStatus(await session.call('PUT',`/donate/${donationId}`,{amount:999,status:'completed'}),404);
    expectStatus(await session.call('PATCH',`/donate/${donationId}/status`,{status:'completed'}),404);
    expectStatus(await session.call('DELETE',`/donate/${donationId}`),404);
  }
  // The original seeded donation must be unchanged
  const unchanged = await Donation.findById(donationId);
  assert.equal(unchanged.amount,100); assert.equal(unchanged.status,'pending');
});

test('ADM-DON-004 | Unconfigured payment webhook refuses acknowledgement and has no financial side effects',async()=>{
  const before = await Donation.findById(donationId).lean();
  for(const event of ['payment.captured','payment.failed','refund.created']) {
    const result = expectStatus(await anon.call('POST','/webhooks/payment',{event,donationId,status:'completed',amount:100}),503);
    assert.equal(result.received,false); assert.match(result.message,/not configured/i);
  }
  assert.deepEqual(await Donation.findById(donationId).lean(),before);
  for(const Model of [Transaction,Receipt,Recurring]) assert.equal(await Model.countDocuments(),0);
});

const enquiries = [
  ['contact',{name:'Contact Person',email:'contact@example.test',subject:'A complete enquiry',message:'Please send programme information.'}],
  ['volunteer',{firstName:'Volunteer',lastName:'Person',email:'volunteer@example.test',phone:'9999999999',city:'Delhi',interests:['Education','Health'],experience:'Two years',availability:'Weekends',message:'Happy to contribute.'}],
  ['partnership',{orgName:'Test Organisation',orgType:'NGO',contactName:'Partner Person',email:'partner@example.test',phone:'9999999999',website:'https://example.test',focusAreas:['Health'],scope:'Local',message:'Exploring joint programmes.'}],
  ['csr',{companyName:'Test Company',cin:'TEST-CIN',contactPerson:'CSR Person',designation:'CSR Lead',email:'csr@example.test',phone:'9999999999',budget:'100000',csrPillars:['Education'],notes:'Please share programme details.'}],
];
for(const [index,[route,body]] of enquiries.entries()) {
  test(`ADM-INQ-00${index+1} | Admin reads complete ${route} submissions newest first; private data is denied to other roles`,async()=>{
    const earlier = expectStatus(await anon.call('POST',`/${route}`,body),201).data;
    const laterBody = {...body,email:`latest-${body.email}`};
    const later = expectStatus(await anon.call('POST',`/${route}`,laterBody),201).data;
    const listed = expectStatus(await admin.call('GET',`/${route}`),200).data;
    assert.equal(listed.length,2); assert.equal(listed[0]._id,later._id); assert.equal(listed[1]._id,earlier._id);
    for(const [key,value] of Object.entries(laterBody)) assert.deepEqual(listed[0][key],value);
    for(const [session,code] of [[anon,401],[user,403]]) {
      const result = expectStatus(await session.call('GET',`/${route}`),code);
      assert.equal(result.data,undefined); assert.doesNotMatch(JSON.stringify(result),new RegExp(laterBody.email.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
    }
  });
}
