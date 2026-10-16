const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const path = require('node:path');
const ts = createRequire(path.resolve(__dirname, '../server/package.json'))('typescript');
function client(fetch) {
  const source = fs.readFileSync(path.resolve(__dirname, '../client/src/utils/apiFetch.ts'), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const events = [];
  const context = { exports: {}, require: () => ({ API_BASE: '/api' }), Headers, Event, fetch, window: { dispatchEvent: event => events.push(event.type) } };
  vm.runInNewContext(code,context);
  return { request: context.exports.apiFetch, events };
}
test('simultaneous expired requests share one refresh and preserve multipart body on retry', async () => {
  let refreshCount=0, authenticated=false;
  const form=new FormData(); form.append('data','test');
  const {request}=client(async (url,init) => {
    if(url.endsWith('/refresh')) { refreshCount++; await new Promise(resolve=>setTimeout(resolve,10)); authenticated=true; return new Response('{}'); }
    assert.equal(init.headers.get('X-Requested-With'),'XMLHttpRequest');
    assert.equal(init.credentials,'include'); assert.equal(init.body,form);
    return new Response('{}',{status:authenticated?200:401});
  });
  const results=await Promise.all([request('/api/admin/blogs',{method:'POST',body:form}),request('/api/auth/me',{method:'PATCH',body:form})]);
  assert.equal(refreshCount,1); results.forEach(res=>assert.equal(res.status,200));
});
test('invalid login is not retried and does not trigger refresh', async () => {
  let count=0;
  const {request,events}=client(async()=>{count++;return new Response('{}',{status:401});});
  assert.equal((await request('/api/auth/login',{method:'POST'})).status,401); assert.equal(count,1);assert.deepEqual(events,[]);
});
test('a rejected refresh clears the UI session without retrying a write', async () => {
  let count=0;
  const {request,events}=client(async()=>{count++;return new Response('{}',{status:401});});
  assert.equal((await request('/api/admin/reels',{method:'POST'})).status,401);assert.equal(count,2);assert.deepEqual(events,['auth:expired']);
});
test('server failures are not retried as writes or treated as logout', async () => {
  let count=0;
  const {request,events}=client(async()=>{count++;return new Response('{}',{status:503});});
  assert.equal((await request('/api/admin/reels',{method:'POST'})).status,503);assert.equal(count,1);assert.deepEqual(events,[]);
});
