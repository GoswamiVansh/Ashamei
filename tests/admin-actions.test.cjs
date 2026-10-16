// Admin acceptance/regression suite. All records/files live in an isolated,
// disposable Mongo instance and upload directory; server/.env data is not used.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { randomBytes } = require('node:crypto');
const serverRequire = createRequire(path.resolve(__dirname, '../server/package.json'));
const { MongoMemoryServer } = serverRequire('mongodb-memory-server');
const mongoose = serverRequire('mongoose');
const uploadRoot = fs.mkdtempSync(path.join(__dirname, 'admin-test-'));
Object.assign(process.env, {
  NODE_ENV: 'test', MONGODB_URI: 'mongodb://127.0.0.1:1/never-used', UPLOAD_DIR: uploadRoot,
  JWT_AT_SECRET: randomBytes(48).toString('hex'), JWT_RT_SECRET: randomBytes(48).toString('hex'),
  CORS_ORIGINS: 'http://localhost:5174', TRUST_PROXY_HOPS: '0', MAX_UPLOAD_MB: '1',
});
let mongo, server, base, User, Blog, Comment, adminId, userId;
const password = 'QA-' + randomBytes(16).toString('hex');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=', 'base64');
const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF');
const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 32]), Buffer.from('ftypisom'), Buffer.alloc(32)]);
class Session {
  cookies = new Map();
  async call(method, route, body) {
    const headers = { 'X-Requested-With': 'XMLHttpRequest' };
    if (this.cookies.size) headers.Cookie = [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
    if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
    const response = await fetch(base + route, { method, headers, body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body) });
    for (const line of response.headers.getSetCookie()) {
      const pair = line.split(';')[0], index = pair.indexOf('='), key = pair.slice(0, index), value = pair.slice(index + 1);
      if (value) this.cookies.set(key, value); else this.cookies.delete(key);
    }
    const data = response.headers.get('content-type')?.includes('application/json') ? await response.json() : Buffer.from(await response.arrayBuffer());
    return { status: response.status, data, headers: response.headers };
  }
}
const admin = new Session(), user = new Session(), anon = new Session();
function status(result, expected) { assert.equal(result.status, expected, JSON.stringify(result.data)); return result.data; }
const newId = () => String(new mongoose.Types.ObjectId());
let storySequence = 0;
const story = (overrides = {}) => ({ title: 'Admin story ' + (++storySequence), category: 'Healthcare', content: '<p>Verified story content.</p>', impactPillar: 'Social', ...overrides });
const createBlog = async overrides => status(await admin.call('POST', '/admin/blogs', story(overrides)), 201).data;
const publicContains = async (collection, id) => status(await anon.call('GET', '/' + collection), 200).data.find(row => row._id === id);
const form = (fields, files = []) => {
  const result = new FormData();
  for (const [key, value] of Object.entries(fields)) result.append(key, typeof value === 'string' ? value : JSON.stringify(value));
  for (const [key, bytes, mime, name] of files) result.append(key, new Blob([bytes], { type: mime }), name);
  return result;
};
before(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('admin_acceptance');
  await mongoose.connect(process.env.MONGODB_URI);
  User = require('../server/dist/models/User').default;
  Blog = require('../server/dist/models/Blog').default;
  Comment = require('../server/dist/models/Comment').default;
  await Promise.all([User.init(), Blog.init()]);
  adminId = String((await User.create({ fullname: 'QA Admin', email: 'qa-admin@example.test', password, role: 'admin' }))._id);
  userId = String((await User.create({ fullname: 'QA User', email: 'qa-user@example.test', password, role: 'user' }))._id);
  const app = require('../server/dist/index').default;
  server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  base = `http://127.0.0.1:${server.address().port}/api`;
  status(await admin.call('POST', '/auth/login', { email: 'qa-admin@example.test', password }), 200);
  status(await user.call('POST', '/auth/login', { email: 'qa-user@example.test', password }), 200);
}, { timeout: 600000 });
after(async () => {
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
  assert.equal(path.dirname(path.resolve(uploadRoot)), path.resolve(__dirname));
  assert.ok(path.basename(uploadRoot).startsWith('admin-test-'));
  fs.rmSync(uploadRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

// Every supported mutation is checked before any upload/record work takes place.
const protectedActions = [
  ...['reels', 'resources', 'reviews', 'blogs'].flatMap(name => [
    ['GET', `/admin/${name}`], ['POST', `/admin/${name}`],
    ['PUT', `/admin/${name}/000000000000000000000001`], ['DELETE', `/admin/${name}/000000000000000000000001`],
  ]),
  ['PATCH', '/admin/blogs/000000000000000000000001'],
  ['POST', '/admin/blogs/000000000000000000000001/comment'],
  ['GET', '/admin/blogs/000000000000000000000001/attachments/test.pdf'],
];
for (const [index, [method, route]] of protectedActions.entries()) {
  test(`ADM-API-A${String(index + 1).padStart(2, '0')} ${method} ${route}: anonymous 401 and ordinary user 403`, async () => {
    for (const [session, expected] of [[anon, 401], [user, 403]]) status(await session.call(method, route, method === 'GET' ? undefined : {}), expected);
  });
}

const collections = [
  ['reels', { title: 'QA Reel', category: 'Healthcare', location: 'Test district', videoLink: 'https://example.test/reel', thumbnailUrl: 'https://example.test/cover.png' }, 'title'],
  ['resources', { title: 'QA Report', resourceType: 'annual_report', dateOrYear: '2026', summaryOrDescription: 'QA report summary', fileUrl: 'https://example.test/report.pdf' }, 'title'],
  ['reviews', { name: 'QA Partner', comment: 'Verified community review', rating: 4 }, 'name'],
];
for (const [index, [collection, input, field]] of collections.entries()) {
  test(`ADM-API-C${index + 1} ${collection}: create/list/edit/delete and public persistence`, async () => {
    const created = status(await admin.call('POST', `/admin/${collection}`, input), 201).data;
    assert.ok(status(await admin.call('GET', `/admin/${collection}`), 200).data.some(row => row._id === created._id));
    assert.equal((await publicContains(collection, created._id))[field], input[field]);
    const updated = status(await admin.call('PUT', `/admin/${collection}/${created._id}`, { [field]: 'Updated QA', _id: newId(), createdAt: '2000-01-01', unknownField: 'must not persist', $unset: { [field]: '' } }), 200).data;
    assert.equal(updated._id, created._id); assert.equal(updated.createdAt, created.createdAt); assert.equal(updated.unknownField, undefined);
    assert.equal((await publicContains(collection, created._id))[field], 'Updated QA');
    status(await admin.call('DELETE', `/admin/${collection}/${created._id}`), 200);
    assert.equal(await publicContains(collection, created._id), undefined);
    status(await admin.call('DELETE', `/admin/${collection}/${created._id}`), 404);
  });
  test(`ADM-API-V${index + 1} ${collection}: missing/blank fields and invalid/missing IDs`, async () => {
    status(await admin.call('POST', `/admin/${collection}`, {}), 400);
    status(await admin.call('POST', `/admin/${collection}`, { ...input, [field]: '   ' }), 400);
    const created = status(await admin.call('POST', `/admin/${collection}`, input), 201).data;
    for (const value of ['', '   ', null]) status(await admin.call('PUT', `/admin/${collection}/${created._id}`, { [field]: value }), 400);
    for (const [method, body] of [['PUT', input], ['DELETE', undefined]]) {
      status(await admin.call(method, `/admin/${collection}/not-an-id`, body), 400);
      status(await admin.call(method, `/admin/${collection}/${newId()}`, body), 404);
    }
  });
}
test('ADM-API-V4 reviews: invalid ratings never silently become a five-star review', async () => {
  for (const rating of [0, -1, 6, 'not-a-number', '', null]) status(await admin.call('POST', '/admin/reviews', { name: 'QA Rating', comment: 'QA Feedback', rating }), 400);
  assert.equal(status(await admin.call('POST', '/admin/reviews', { name: 'Default', comment: 'Default rating' }), 201).data.rating, 5);
});
test('ADM-API-V5 resources: every supported type, filtering, invalid enum', async () => {
  for (const resourceType of ['media', 'award', 'financial', 'annual_report', 'policy', 'blog']) {
    const row = status(await admin.call('POST', '/admin/resources', { title: `QA ${resourceType}`, resourceType }), 201).data;
    const list = status(await anon.call('GET', `/resources?type=${resourceType}`), 200).data;
    assert.ok(list.some(item => item._id === row._id)); assert.ok(list.every(item => item.resourceType === resourceType));
    status(await admin.call('PUT', `/admin/resources/${row._id}`, { resourceType: 'unknown' }), 400);
  }
  status(await admin.call('POST', '/admin/resources', { title: 'Bad type', resourceType: 'unknown' }), 400);
});
test('ADM-API-V6 unsafe links rejected for every editable media field', async () => {
  for (const [collection, input, fields] of [
    ['reels', collections[0][1], ['thumbnailUrl', 'videoUrl', 'videoLink']],
    ['resources', collections[1][1], ['externalUrl', 'fileUrl']],
    ['reviews', collections[2][1], ['avatarUrl']],
  ]) {
    const row = status(await admin.call('POST', `/admin/${collection}`, input), 201).data;
    for (const field of fields) {
      status(await admin.call('POST', `/admin/${collection}`, { ...input, [field]: 'javascript:alert(1)' }), 400);
      status(await admin.call('PUT', `/admin/${collection}/${row._id}`, { [field]: 'data:text/html,<script>alert(1)</script>' }), 400);
    }
  }
});

test('ADM-API-U1 reels: valid video/thumbnail upload and replacement', async () => {
  const row = status(await admin.call('POST', '/admin/reels', form({ title: 'Uploaded reel' }, [
    ['thumbnailFile', png, 'image/png', '../../thumbnail.html'], ['videoFile', mp4, 'video/mp4', 'film.mp4'],
  ])), 201).data;
  assert.match(row.thumbnailUrl, /^\/uploads\/[\w-]+\.png$/); assert.match(row.videoUrl, /^\/uploads\/[\w-]+\.mp4$/);
  assert.ok(fs.existsSync(path.join(uploadRoot, path.basename(row.videoUrl))));
  const edited = status(await admin.call('PUT', `/admin/reels/${row._id}`, form({ videoLink: 'https://example.test/new-video' }, [['thumbnailFile', png, 'image/png', 'new.png']])), 200).data;
  assert.notEqual(edited.thumbnailUrl, row.thumbnailUrl); assert.equal(edited.videoUrl, row.videoUrl); assert.equal(edited.externalLink, 'https://example.test/new-video');
});
test('ADM-API-U2 reels: field-specific media validation', async () => {
  status(await admin.call('POST', '/admin/reels', form({ title: 'Bad thumbnail' }, [['thumbnailFile', pdf, 'application/pdf', 'document.pdf']])), 400);
  status(await admin.call('POST', '/admin/reels', form({ title: 'Bad video' }, [['videoFile', png, 'image/png', 'picture.png']])), 400);
});
test('ADM-API-U3 reels: forged signature, unsupported format, oversize, excess files', async () => {
  status(await admin.call('POST', '/admin/reels', form({ title: 'Forged' }, [['thumbnailFile', Buffer.from('<html>bad</html>'), 'image/png', 'bad.png']])), 415);
  status(await admin.call('POST', '/admin/reels', form({ title: 'Unsupported' }, [['thumbnailFile', Buffer.from('<svg></svg>'), 'image/svg+xml', 'bad.svg']])), 415);
  status(await admin.call('POST', '/admin/reels', form({ title: 'Too large' }, [['videoFile', Buffer.alloc(1024 * 1024 + 1), 'video/mp4', 'large.mp4']])), 413);
  status(await admin.call('POST', '/admin/reels', form({ title: 'Too many' }, [['thumbnailFile', png, 'image/png', '1.png'], ['thumbnailFile', png, 'image/png', '2.png']])), 413);
});

test('ADM-API-B1 blog create: sanitization, generated slug, author and counter protection', async () => {
  const row = await createBlog({ title: 'QA Unique Story', content: '<p>Safe</p><script>alert(1)</script><a href="javascript:alert(1)">Link</a>', author: userId, status: 'approved', isFeatured: true, totalLikes: 500, totalComments: 500, tags: 'health, impact' });
  assert.equal(row.slug, 'qa-unique-story'); assert.equal(row.author, adminId); assert.equal(row.status, 'approved'); assert.ok(row.approvedAt);
  assert.equal(row.isFeatured, false); assert.equal(row.totalLikes, 0); assert.equal(row.totalComments, 0); assert.deepEqual(row.tags, ['health', 'impact']);
  assert.doesNotMatch(row.content, /<script|javascript:/); status(await anon.call('GET', `/blogs/${row.slug}`), 200);
  const duplicate = await createBlog({ title: row.title }); assert.notEqual(duplicate.slug, row.slug);
});
test('ADM-API-B2 blog drafts appear in default admin list and stay private', async () => {
  const row = await createBlog({ status: 'draft' });
  const list = status(await admin.call('GET', '/admin/blogs?limit=50'), 200).data;
  assert.ok(list.some(item => item._id === row._id)); status(await anon.call('GET', `/blogs/${row.slug}`), 404);
});
test('ADM-API-B3 blog approve, feature/unfeature, unpublish, reject and republish', async () => {
  const row = await createBlog();
  const approved = status(await admin.call('PATCH', `/admin/blogs/${row._id}`, { status: 'approved', isFeatured: true }), 200).editedBlog;
  assert.ok(approved.approvedAt); assert.equal((await publicContains('blogs?featured=true', row._id)).isFeatured, true);
  status(await admin.call('PATCH', `/admin/blogs/${row._id}`, { isFeatured: false }), 200);
  assert.equal(await publicContains('blogs?featured=true', row._id), undefined);
  for (const state of ['draft', 'rejected', 'pending']) {
    status(await admin.call('PATCH', `/admin/blogs/${row._id}`, { status: state }), 200);
    status(await anon.call('GET', `/blogs/${row.slug}`), 404);
  }
  status(await admin.call('PATCH', `/admin/blogs/${row._id}`, { status: 'approved' }), 200);
  assert.equal(status(await anon.call('GET', `/blogs/${row.slug}`), 200).title, row.title);
});
test('ADM-API-B4 blog PUT editing preserves immutable fields and sanitizes HTML', async () => {
  const row = await createBlog();
  const edited = status(await admin.call('PUT', `/admin/blogs/${row._id}`, { title: 'Edited title', content: '<p>Updated</p><img src=x onerror=alert(1)>', tags: '["education","health"]', author: userId, totalLikes: 999, totalComments: 999, createdAt: '2000-01-01', _id: newId() }), 200).editedBlog;
  assert.equal(edited.title, 'Edited title'); assert.equal(edited.author, adminId); assert.equal(edited.createdAt, row.createdAt);
  assert.equal(edited.totalLikes, 0); assert.equal(edited.totalComments, 0); assert.deepEqual(edited.tags, ['education', 'health']); assert.doesNotMatch(edited.content, /onerror/);
});
test('ADM-API-B5 blog soft deletion hides public/default list and supports deleted filter', async () => {
  const row = await createBlog();
  status(await admin.call('PATCH', `/admin/blogs/${row._id}`, { status: 'approved' }), 200);
  status(await admin.call('DELETE', `/admin/blogs/${row._id}`), 200);
  status(await anon.call('GET', `/blogs/${row.slug}`), 404);
  assert.ok(!status(await admin.call('GET', '/admin/blogs?limit=50'), 200).data.some(item => item._id === row._id));
  assert.ok(status(await admin.call('GET', '/admin/blogs?status=deleted'), 200).data.some(item => item._id === row._id));
});
test('ADM-API-B6 blog search, category/status/tags/pillar/featured filters and pagination', async () => {
  const row = await createBlog({ title: 'QA [literal]+ search', tags: ['unique-filter'], category: 'Education', impactPillar: 'Environmental' });
  status(await admin.call('PATCH', `/admin/blogs/${row._id}`, { status: 'approved', isFeatured: true }), 200);
  const matching = status(await admin.call('GET', '/admin/blogs?search=%5Bliteral%5D%2B&category=Education&status=pending,approved&tags=unique-filter&impactPillar=Environmental&featured=true'), 200);
  assert.equal(matching.meta.total, 1); assert.equal(matching.data[0]._id, row._id);
  const empty = status(await admin.call('GET', '/admin/blogs?tags=does-not-exist'), 200); assert.equal(empty.meta.total, 0);
  const first = status(await admin.call('GET', '/admin/blogs?page=1&limit=2'), 200);
  const next = status(await admin.call('GET', '/admin/blogs?page=2&limit=2'), 200);
  assert.equal(first.data.length, 2); assert.equal(next.data.length, 2); assert.ok(!next.data.some(item => first.data.some(previous => previous._id === item._id)));
  const bounded = status(await admin.call('GET', '/admin/blogs?page=-1&limit=999'), 200); assert.equal(bounded.meta.page, 1); assert.equal(bounded.meta.limit, 50);
});
test('ADM-API-B7 blog validation: required text, types, statuses, IDs and slug conflicts', async () => {
  status(await admin.call('POST', '/admin/blogs', story({ title: 7 })), 400);
  status(await admin.call('POST', '/admin/blogs', story({ title: '   ' })), 400);
  const row = await createBlog(), other = await createBlog();
  status(await admin.call('PATCH', `/admin/blogs/${row._id}`, { status: 'invalid' }), 400);
  status(await admin.call('PATCH', `/admin/blogs/${row._id}`, { title: '' }), 400);
  status(await admin.call('PATCH', `/admin/blogs/${row._id}`, { slug: other.slug }), 409);
  for (const method of ['PUT', 'PATCH', 'DELETE']) {
    status(await admin.call(method, '/admin/blogs/invalid', {}), 400);
    status(await admin.call(method, `/admin/blogs/${newId()}`, {}), 404);
  }
});
test('ADM-API-B8 malformed multipart record is rejected instead of silently saving', async () => {
  const row = await createBlog();
  status(await admin.call('PUT', `/admin/blogs/${row._id}`, form({ data: '{broken json' })), 400);
  status(await admin.call('POST', '/admin/blogs', form({ data: 'null', title: 'Bad', category: 'Healthcare', content: '<p>Content</p>' })), 400);
});
test('ADM-API-B9 admin comment stores author/counter and appears publicly', async () => {
  const row = await createBlog();
  status(await admin.call('PATCH', `/admin/blogs/${row._id}`, { status: 'approved' }), 200);
  const posted = status(await admin.call('POST', `/admin/blogs/${row._id}/comment`, { text: '  Verified admin reply  ', user: userId }), 201).data.comments[0];
  assert.equal(posted.user, adminId); assert.equal(posted.text, 'Verified admin reply');
  assert.equal((await Blog.findById(row._id)).totalComments, 1);
  assert.equal(status(await anon.call('GET', `/blogs/${row._id}/comments`), 200)[0].text, 'Verified admin reply');
});
test('ADM-API-B10 admin comments validate type/length/existence without changing counts', async () => {
  const row = await createBlog();
  for (const text of ['', '   ', 42, { text: 'not a string' }, 'x'.repeat(5001)]) status(await admin.call('POST', `/admin/blogs/${row._id}/comment`, { text }), 400);
  status(await admin.call('POST', `/admin/blogs/${newId()}/comment`, { text: 'Missing' }), 404);
  status(await admin.call('POST', '/admin/blogs/invalid/comment', { text: 'Invalid' }), 400);
  assert.equal(await Comment.countDocuments({ blogId: row._id }), 0); assert.equal((await Blog.findById(row._id)).totalComments, 0);
});
test('ADM-API-U4 blogs: multipart create/edit, private PDF download, approval and attachment removal', async () => {
  const row = status(await admin.call('POST', '/admin/blogs', form({ data: story({ tags: ['uploads'], status: 'draft' }) }, [
    ['document', png, 'image/png', 'cover.png'], ['attachments', pdf, 'application/pdf', 'qa-report.pdf'],
  ])), 201).data;
  assert.equal(row.attachments.length, 1); assert.match(row.featuredImage.url, /\.png$/);
  const key = row.attachments[0].key, route = `/blogs/${row._id}/attachments/${key}`;
  status(await anon.call('GET', route), 404);
  const downloaded = await admin.call('GET', '/admin' + route); status(downloaded, 200); assert.ok(downloaded.data.equals(pdf));
  assert.match(downloaded.headers.get('content-disposition'), /attachment/); assert.equal(downloaded.headers.get('x-content-type-options'), 'nosniff');
  status(await admin.call('PATCH', `/admin/blogs/${row._id}`, { status: 'approved' }), 200);
  status(await anon.call('GET', route), 200);
  const edited = status(await admin.call('PUT', `/admin/blogs/${row._id}`, form({ data: { retainedAttachmentKeys: [key], title: 'With second PDF' } }, [['attachments', pdf, 'application/pdf', 'second.pdf']])), 200).editedBlog;
  assert.equal(edited.attachments.length, 2); assert.equal(edited.featuredImage.url, row.featuredImage.url);
  status(await admin.call('PUT', `/admin/blogs/${row._id}`, { retainedAttachmentKeys: ['unknown.pdf'] }), 400);
  status(await admin.call('PUT', `/admin/blogs/${row._id}`, { retainedAttachmentKeys: [] }), 200);
  status(await admin.call('GET', '/admin' + route), 404); status(await anon.call('GET', route), 404);
});

test('ADM-PUBLISH-01 administrators publish new stories immediately through the admin endpoint', async () => {
  for (const payload of [{}, { status: 'approved' }, { status: 'pending' }]) {
    const row = await createBlog(payload);
    assert.equal(row.status, 'approved');
    assert.ok(Number.isFinite(Date.parse(row.approvedAt)));
    assert.equal(status(await anon.call('GET', `/blogs/${row.slug}`), 200)._id, row._id);
    assert.equal(status(await admin.call('GET', `/admin/blogs?status=pending&search=${encodeURIComponent(row.title)}`), 200).data.some(item => item._id === row._id), false);
  }
});

test('ADM-PUBLISH-02 editing a published admin story keeps it public and preserves its publication date', async () => {
  const row = await createBlog({ status: 'approved' });
  for (const updates of [{ title: 'Published story edited once' }, { content: '<p>Published changes.</p>', status: 'approved' }]) {
    const edited = status(await admin.call('PUT', `/admin/blogs/${row._id}`, updates), 200).editedBlog;
    assert.equal(edited.status, 'approved');
    assert.equal(edited.approvedAt, row.approvedAt);
    assert.equal(status(await anon.call('GET', `/blogs/${row.slug}`), 200).content, edited.content);
  }
});

test('ADM-PUBLISH-03 administrator drafts stay private until an explicit publish action', async () => {
  const row = await createBlog({ status: 'draft' });
  assert.equal(row.status, 'draft'); assert.equal(row.approvedAt, undefined);
  const edited = status(await admin.call('PUT', `/admin/blogs/${row._id}`, { title: 'Still a private admin draft' }), 200).editedBlog;
  assert.equal(edited.status, 'draft');
  status(await anon.call('GET', `/blogs/${row.slug}`), 404);
  const published = status(await admin.call('PATCH', `/admin/blogs/${row._id}`, { status: 'approved' }), 200).editedBlog;
  assert.equal(published.status, 'approved'); assert.ok(published.approvedAt);
  status(await anon.call('GET', `/blogs/${row.slug}`), 200);
  status(await admin.call('PUT', `/admin/blogs/${row._id}`, { status: 'draft' }), 200);
  status(await anon.call('GET', `/blogs/${row.slug}`), 404);
});

test('ADM-PUBLISH-04 ordinary authors cannot bypass moderation by forging status, role, or publication date', async () => {
  const forged = story({ status: 'approved', role: 'admin', approvedAt: '2000-01-01', author: adminId, isFeatured: true });
  const row = status(await user.call('POST', '/blogs', forged), 201).data;
  assert.equal(row.status, 'pending'); assert.equal(row.author, userId); assert.equal(row.isFeatured, false); assert.equal(row.approvedAt, undefined);
  status(await anon.call('GET', `/blogs/${row.slug}`), 404);
  status(await admin.call('PATCH', `/admin/blogs/${row._id}`, { status: 'approved' }), 200);
  const edited = status(await user.call('PUT', `/blogs/${row._id}`, { content: '<p>Author changes need review.</p>', status: 'approved', role: 'admin' }), 200).data;
  assert.equal(edited.status, 'pending');
  status(await anon.call('GET', `/blogs/${row.slug}`), 404);
  status(await user.call('POST', '/admin/blogs', forged), 403);
});

test('ADM-PUBLISH-05 admins using the shared author endpoint have the same publishing and draft rules', async () => {
  const row = status(await admin.call('POST', '/blogs', story()), 201).data;
  assert.equal(row.status, 'approved'); assert.ok(row.approvedAt);
  const edited = status(await admin.call('PUT', `/blogs/${row._id}`, { content: '<p>Direct admin update.</p>' }), 200).data;
  assert.equal(edited.status, 'approved'); assert.equal(edited.approvedAt, row.approvedAt);
  status(await anon.call('GET', `/blogs/${row.slug}`), 200);
  const draft = status(await admin.call('POST', '/blogs', story({ status: 'draft' })), 201).data;
  assert.equal(draft.status, 'draft'); assert.equal(draft.approvedAt, undefined);
  const draftEdit = status(await admin.call('PUT', `/blogs/${draft._id}`, { title: 'Shared route private draft' }), 200).data;
  assert.equal(draftEdit.status, 'draft');
  status(await anon.call('GET', `/blogs/${draft.slug}`), 404);
  assert.equal(status(await admin.call('PUT', `/blogs/${draft._id}`, { status: 'approved' }), 200).data.status, 'approved');
  status(await anon.call('GET', `/blogs/${draft.slug}`), 200);
});
test('ADM-API-U5 blogs: invalid file signatures and unsupported attachment formats', async () => {
  status(await admin.call('POST', '/admin/blogs', form({ data: story() }, [['document', Buffer.from('not an image'), 'image/png', 'bad.png']])), 415);
  status(await admin.call('POST', '/admin/blogs', form({ data: story() }, [['attachments', Buffer.from('not a pdf'), 'application/pdf', 'bad.pdf']])), 415);
  status(await admin.call('POST', '/admin/blogs', form({ data: story() }, [['attachments', png, 'image/png', 'bad.png']])), 415);
});

for (const [caseId, session, route] of [['U6', admin, '/admin/blogs'], ['U7', user, '/blogs']]) {
  test(`ADM-API-${caseId} ${route}: preserve/remove/replace cover image with durable results`, async () => {
    const created = status(await session.call('POST', route, form({ data: story() }, [['document', png, 'image/png', 'cover.png']])), 201).data;
    const edit = async (payload, files = []) => {
      const response = status(await session.call('PUT', `${route}/${created._id}`, form({ data: payload }, files)), 200);
      return response.editedBlog || response.data;
    };
    assert.match(created.featuredImage.url, /\.png$/);
    assert.equal((await edit({ title: 'Preserve cover' })).featuredImage.url, created.featuredImage.url);
    assert.equal((await edit({ removeFeaturedImage: false })).featuredImage.url, created.featuredImage.url);
    for (const invalid of ['true', 1, null]) {
      status(await session.call('PUT', `${route}/${created._id}`, { removeFeaturedImage: invalid }), 400);
      assert.equal((await Blog.findById(created._id).lean()).featuredImage.url, created.featuredImage.url);
    }
    assert.equal((await edit({ removeFeaturedImage: true })).featuredImage, null);
    assert.equal((await Blog.findById(created._id).lean()).featuredImage, null);
    const replacement = await edit({ removeFeaturedImage: true }, [['document', png, 'image/png', 'replacement.png']]);
    assert.match(replacement.featuredImage.url, /\.png$/); assert.notEqual(replacement.featuredImage.url, created.featuredImage.url);
    assert.equal((await Blog.findById(created._id).lean()).featuredImage.url, replacement.featuredImage.url);
  });
}
