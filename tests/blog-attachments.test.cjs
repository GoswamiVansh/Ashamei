// Run after `npm run build:server`: node --test tests/blog-attachments.test.cjs
// Uses an isolated upload directory and a model stub, never the real database.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const serverRequire = createRequire(path.resolve(__dirname, '../server/package.json'));
const express = serverRequire('express');
const testRoot = fs.mkdtempSync(path.join(__dirname, 'story-upload-test-'));
process.env.UPLOAD_DIR = testRoot;
const { blogUpload, getBlogMedia, BlogMediaError, storyDocumentDir } = require('../server/dist/middleware/blogUpload');
const { downloadBlogAttachment } = require('../server/dist/routes/blogAttachment');
const Blog = require('../server/dist/models/Blog').default;
const originalFind = Blog.findOne;
const id = '507f1f77bcf86cd799439011';
const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF');
let server, base, stored, state = 'approved';
before(async () => {
  Blog.findOne = async query => query._id === id && (!query.status || query.status === state) ? { attachments: stored?.attachments || [] } : null;
  const app = express();
  app.post('/upload', blogUpload, (req, res) => {
    try {
      req.body = JSON.parse(req.body.data || '{}');
      res.json(getBlogMedia(req, req.body.existing || []));
    } catch (error) { res.status(error instanceof BlogMediaError ? 400 : 500).json({ message: error.message }); }
  });
  app.get('/blogs/:blogId/attachments/:key', downloadBlogAttachment());
  app.get('/admin/blogs/:blogId/attachments/:key', downloadBlogAttachment(true));
  app.use('/uploads', express.static(testRoot, { dotfiles: 'deny', index: false }));
  app.use((error, req, res, next) => res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 415).json({ message: error.message }));
  server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  Blog.findOne = originalFind;
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  // Delete only this run's generated files, after checking the resolved directory.
  assert.equal(path.dirname(path.resolve(testRoot)), path.resolve(__dirname));
  assert.ok(path.basename(testRoot).startsWith('story-upload-test-'));
  fs.rmSync(testRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});
function form(files = [], data = {}) {
  const result = new FormData();
  result.append('data', JSON.stringify(data));
  files.forEach(file => result.append(file.field || 'attachments', new Blob([file.bytes || pdf], { type: file.type || 'application/pdf' }), file.name || 'field-report.pdf'));
  return result;
}
test('upload preserves cover image and two independent PDF attachments', async () => {
  const response = await fetch(`${base}/upload`, { method: 'POST', body: form([{}, { name: 'research.pdf' }, { field: 'document', type: 'image/png', name: 'cover.png', bytes: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=', 'base64') }]) });
  assert.equal(response.status, 200);
  stored = await response.json();
  assert.equal(stored.attachments.length, 2);
  assert.match(stored.featuredImage.url, /^\/uploads\/.*\.png$/);
  assert.equal(stored.attachments[0].name, 'field-report.pdf');
  assert.deepEqual(fs.readFileSync(path.join(storyDocumentDir, stored.attachments[0].key)), pdf);
});
test('editing preserves existing PDFs by default and supports removing selected PDFs', () => {
  assert.equal(getBlogMedia({ body: {}, files: {} }, stored.attachments).attachments.length, 2);
  const result = getBlogMedia({ body: { retainedAttachmentKeys: [stored.attachments[1].key] }, files: {} }, stored.attachments);
  assert.equal(result.attachments.length, 1);
  assert.equal(result.attachments[0].name, 'research.pdf');
  assert.equal(getBlogMedia({ body: { retainedAttachmentKeys: [] }, files: {} }, stored.attachments).attachments.length, 0);
  assert.throws(() => getBlogMedia({ body: { retainedAttachmentKeys: ['someone-elses-file.pdf'] }, files: {} }, stored.attachments), BlogMediaError);
});
test('rejects fake PDFs, non-PDF files, too many files and oversized files', async () => {
  for (const files of [[{ bytes: '<html>fake</html>' }], [{ type: 'text/plain', name: 'notes.txt' }], [{}, {}, {}, {}, {}]]) {
    const result = await fetch(`${base}/upload`, { method: 'POST', body: form(files) });
    assert.equal(result.status, 415);
    await result.text();
  }
  const oversized = await fetch(`${base}/upload`, { method: 'POST', body: form([{ bytes: Buffer.alloc(10 * 1024 * 1024 + 1) }]) });
  assert.equal(oversized.status, 413);
  await oversized.text();
});
test('total attachment limit includes retained PDFs', async () => {
  const response = await fetch(`${base}/upload`, { method: 'POST', body: form([{}, {}, {}], { existing: stored.attachments }) });
  assert.equal(response.status, 400);
  assert.match((await response.json()).message, /four PDF/);
});
test('published PDF downloads preserve bytes and send attachment headers', async () => {
  const response = await fetch(`${base}/blogs/${id}/attachments/${stored.attachments[0].key}`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-disposition'), /attachment; filename="field-report.pdf"/);
  assert.equal(response.headers.get('content-type'), 'application/pdf');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), pdf);
});
test('unpublished PDFs are private, available to admin review, and cannot bypass via static URL', async () => {
  state = 'pending';
  const key = stored.attachments[0].key;
  assert.equal((await fetch(`${base}/blogs/${id}/attachments/${key}`)).status, 404);
  assert.equal((await fetch(`${base}/admin/blogs/${id}/attachments/${key}`)).status, 200);
  assert.equal((await fetch(`${base}/uploads/.story-documents/${key}`)).status, 404);
  state = 'approved';
  assert.equal((await fetch(`${base}/blogs/${id}/attachments/unknown.pdf`)).status, 404);
  assert.equal((await fetch(`${base}/blogs/invalid/attachments/${key}`)).status, 404);
});
