const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('../client/node_modules/typescript');

// Exercise the shipped component handlers and resulting JSX state without a
// browser. The full browser pass separately covers real DOM/layout behaviour.
const tick = () => new Promise(resolve => setImmediate(resolve));
const response = (data, status = 200) => ({ ok: status < 400, status, json: async () => data });
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };
const defaultBanner = { backgroundImage: 'https://example.test/bg.jpg', mainImage: 'https://example.test/main.jpg', sideImageOne: 'https://example.test/top.jpg', sideImageTwo: 'https://example.test/bottom.jpg' };
function harness(relativePath, options = {}) {
  let cursor = 0;
  const slots = [], effects = [], calls = [], notices = [];
  const timers = new Map();
  let timerId = 0;
  const equalDeps = (a, b) => a && b && a.length === b.length && a.every((value, i) => Object.is(value, b[i]));
  const hooks = {
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial;
      return [slots[index], next => { slots[index] = typeof next === 'function' ? next(slots[index]) : next; }];
    },
    useRef(initial) { const index = cursor++; return slots[index] ||= { current: initial }; },
    useMemo(fn, deps) {
      const index = cursor++;
      if (!slots[index] || !equalDeps(slots[index].deps, deps)) slots[index] = { deps, value: fn() };
      return slots[index].value;
    },
    useEffect(fn, deps) {
      const index = cursor++;
      if (!slots[index] || !equalDeps(slots[index].deps, deps)) {
        slots[index]?.cleanup?.();
        slots[index] = { deps };
        effects.push(() => { slots[index].cleanup = fn(); });
      }
    },
  };
  const fetch = async (url, init = {}) => {
    calls.push({ url, ...init });
    return options.fetch ? options.fetch(url, init) : response({ success: true, data: [] });
  };
  const jsx = (type, props) => ({ type, props: props || {} });
  const module = { exports: {} };
  const requireMock = name => {
    if (name.endsWith('.css')) return {};
    if (name === 'react') return { __esModule: true, default: hooks, ...hooks };
    if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'fragment' };
    if (name === 'framer-motion') return { motion: { div: 'motion.div' }, AnimatePresence: 'fragment' };
    if (name === 'react-router-dom') return { Link: 'a', useNavigate: () => options.navigate || (() => {}), useLocation: () => options.location || {} };
    if (name === 'lucide-react') return new Proxy({}, { get: (_, key) => `icon-${String(key)}` });
    if (name.endsWith('/userContext')) return { useUser: () => ({ user: options.user || { _id: 'admin-id', role: 'admin' }, isLoading: false, logout() {} }) };
    if (name.endsWith('/apiFetch')) return { apiFetch: fetch };
    if (name.endsWith('/config')) return { API_BASE: '/api', resolveMediaUrl: value => value };
    if (name.endsWith('/mediaUrl')) return { __esModule: true, default: options.resolveMediaUrl || (value => value) };
    if (name.endsWith('/constants')) return { DEFAULT_BLOG_BANNER: defaultBanner, CATEGORIES: [{ id: 'health', name: 'Healthcare' }], IMPACT_PILLARS: [{ id: 'social', name: 'Social' }] };
    if (name.endsWith('/Blog/types')) return { PostStatus: { Approved: 'approved', Pending: 'pending', Draft: 'draft', Rejected: 'rejected', Deleted: 'deleted' } };
    if (name.endsWith('/getStatusColor')) return { __esModule: true, default: () => 'status-color' };
    if (['/Pagination', '/BlogAttachments', '/ConfirmationModal', '/BlogEditor'].some(suffix => name.endsWith(suffix))) return { __esModule: true, default: name.split('/').at(-1) };
    if (name.endsWith('/api')) return { api: { get: async () => {
      const res = await fetch('/api/applications');
      if (!res.ok) throw new Error('Fetch failed');
      return res.json();
    } } };
    if (name.includes('Admin')) return { __esModule: true, default: () => null };
    throw new Error(`Unexpected component dependency: ${name}`);
  };
  const source = fs.readFileSync(path.resolve(__dirname, '..', relativePath), 'utf8');
  const javascript = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  vm.runInNewContext(javascript, { require: requireMock, exports: module.exports, module, console, FormData, File, URL, URLSearchParams, Set,
    document: options.document,
    alert: message => notices.push(message),
    setTimeout: (fn, delay) => { const id = ++timerId; if (delay <= 500) timers.set(id, fn); return id; },
    clearTimeout: id => timers.delete(id),
    window: { confirm: () => options.confirm !== false },
  });
  const Component = module.exports.default;
  let tree;
  function render() { cursor = 0; tree = Component({ onToast: message => notices.push(message), ...options.props }); return tree; }
  function nodes() {
    const result = [];
    const visit = item => {
      if (Array.isArray(item)) item.forEach(visit);
      else if (item && typeof item === 'object' && item.props) {
        result.push(item);
        if (typeof item.type === 'function') visit(item.type(item.props));
        else visit(item.props.children);
      }
    };
    visit(tree);
    return result;
  }
  const text = item => Array.isArray(item) ? item.map(text).join('') : item?.props ? text(typeof item.type === 'function' ? item.type(item.props) : item.props.children) : typeof item === 'string' || typeof item === 'number' ? String(item) : '';
  const find = predicate => { const node = nodes().find(predicate); assert.ok(node, 'Expected JSX control exists'); return node; };
  const button = label => find(node => node.type === 'button' && text(node).includes(label));
  const label = name => {
    const aria = nodes().find(node => node.props['aria-label'] === name);
    if (aria) return aria;
    const field = find(node => node.type === 'label' && text(node) === name);
    return find(node => node.props.id === field.props.htmlFor);
  };
  async function settle() {
    for (let i = 0; i < 4; i++) {
      render(); while (effects.length) effects.shift()();
      for (const [id, fn] of timers) { timers.delete(id); fn(); }
      await tick();
    }
    render();
  }
  const change = (name, value) => { label(name).props.onChange({ target: { value } }); render(); };
  render();
  return { calls, notices, render, settle, nodes, text: () => text(tree), find, button, label, change };
}

const dashboardFile = 'client/src/pages/AdminDashboard.tsx';
const bannerFile = 'client/src/components/Blog/AdminBlogBanner.tsx';
const applicationsFile = 'client/src/components/AdminApplications.tsx';
const reel = { _id: 'reel-1', title: 'Existing reel', category: 'Healthcare', location: 'India', thumbnailUrl: '', videoUrl: '', externalLink: 'https://example.test/old-video', views: '2 views' };
const dashboardFetch = (url, init) => response({ success: true, data: url.endsWith('/reels') && !init.method ? [reel] : [] });

test('UI-01: clearing the reel link sends an explicit empty value and duplicate save is blocked', async () => {
  const saving = deferred();
  const h = harness(dashboardFile, { fetch: (url, init) => init.method ? saving.promise : dashboardFetch(url, init) });
  await h.settle();
  h.button('Edit').props.onClick(); h.render();
  h.change('Or YouTube / External Link', '');
  const form = h.find(node => node.type === 'form');
  const first = form.props.onSubmit({ preventDefault() {} });
  await form.props.onSubmit({ preventDefault() {} });
  assert.equal(h.calls.filter(call => call.method === 'PUT').length, 1);
  assert.equal(h.calls.at(-1).body.get('videoLink'), '');
  h.render();
  assert.equal(h.find(node => node.type === 'fieldset').props.disabled, true);
  h.button('Cancel').props.onClick(); h.render();
  assert.ok(h.nodes().some(node => node.props.role === 'dialog'), 'Cannot dismiss an in-flight save');
  saving.resolve(response({ data: { ...reel, externalLink: '' } })); await first; h.render();
  assert.equal(h.nodes().some(node => node.props.role === 'dialog'), false);
});

test('UI-02: switching an uploaded reel to an external link clears the previous video URL', async () => {
  const h = harness(dashboardFile, { fetch: (url, init) => init.method ? response({ data: reel }) : response({ data: url.endsWith('/reels') ? [{ ...reel, videoUrl: '/uploads/old.mp4' }] : [] }) });
  await h.settle(); h.button('Edit').props.onClick(); h.render();
  h.change('Or YouTube / External Link', 'https://example.test/new-video');
  await h.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
  assert.equal(h.calls.at(-1).body.get('videoUrl'), '');
  assert.equal(h.calls.at(-1).body.get('videoLink'), 'https://example.test/new-video');
});

test('UI-03: resource links and all visible fields are included in the saved record', async () => {
  const h = harness(dashboardFile, { fetch: (url, init) => init.method ? response({ data: { _id: 'new-resource', ...Object.fromEntries(init.body) } }) : dashboardFetch(url, init) });
  await h.settle(); h.button('Resources Content').props.onClick(); await h.settle();
  h.button('+ Add New').props.onClick(); h.render();
  const values = { 'Resource Title': 'QA report', 'Resource Type': 'annual_report', 'Date / Year': '2026', 'Source / Outlet / Issuer': 'QA source', 'Category / Tier': 'Education', 'Summary / Description': 'QA summary', 'External URL': 'https://example.test/report', 'Or Document URL': '/uploads/report.pdf' };
  for (const [name, value] of Object.entries(values)) h.change(name, value);
  await h.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
  const body = Object.fromEntries(h.calls.at(-1).body);
  assert.deepEqual(body, { title: 'QA report', resourceType: 'annual_report', dateOrYear: '2026', outletOrSource: 'QA source', categoryOrTier: 'Education', summaryOrDescription: 'QA summary', externalUrl: 'https://example.test/report', fileUrl: '/uploads/report.pdf' });
});

test('UI-03b: a resource can carry an uploaded PDF and rejects other file types', async () => {
  const h = harness(dashboardFile, { fetch: (url, init) => init.method ? response({ data: { _id: 'new-resource', title: 'QA report', resourceType: 'annual_report' } }) : dashboardFetch(url, init) });
  await h.settle(); h.button('Resources Content').props.onClick(); await h.settle();
  h.button('+ Add New').props.onClick(); h.render();
  h.change('Resource Title', 'QA report');
  h.label('Upload PDF File').props.onChange({ target: { files: [new File(['not a pdf'], 'notes.txt', { type: 'text/plain' })], value: 'notes.txt' } }); h.render();
  assert.ok(h.notices.some(notice => notice.includes('PDF')) || h.text().includes('Choose a PDF'));
  const pdf = new File(['%PDF-1.4'], 'annual-report.pdf', { type: 'application/pdf' });
  h.label('Upload PDF File').props.onChange({ target: { files: [pdf], value: 'annual-report.pdf' } }); h.render();
  assert.ok(h.text().includes('annual-report.pdf'));
  await h.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
  assert.equal(h.calls.at(-1).body.get('documentFile').name, 'annual-report.pdf');
  assert.equal(h.calls.at(-1).body.get('title'), 'QA report');
});

test('UI-04: review editor offers every rating from one to five and saves the selected rating', async () => {
  const h = harness(dashboardFile, { fetch: (url, init) => init.method ? response({ data: { _id: 'review-1', ...JSON.parse(init.body) } }) : dashboardFetch(url, init) });
  await h.settle(); h.button('Reviews & Testimonials').props.onClick(); await h.settle(); h.button('+ Add New').props.onClick(); h.render();
  assert.deepEqual(Array.from(h.label('Star Rating (1-5)').props.children, node => node.props.value), [5, 4, 3, 2, 1]);
  h.change('Reviewer Name', 'QA Reviewer'); h.change('Comment / Testimonial', 'QA feedback'); h.change('Star Rating (1-5)', '1');
  await h.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
  assert.equal(JSON.parse(h.calls.at(-1).body).rating, 1);
});

test('UI-05: cancelled deletion makes no request; failed deletion leaves the record visible', async () => {
  const cancel = harness(dashboardFile, { fetch: dashboardFetch, confirm: false });
  await cancel.settle(); await cancel.button('Delete').props.onClick();
  assert.equal(cancel.calls.some(call => call.method === 'DELETE'), false);
  const fail = harness(dashboardFile, { fetch: (url, init) => init.method ? response({ message: 'Unavailable' }, 503) : dashboardFetch(url, init) });
  await fail.settle(); await fail.button('Delete').props.onClick(); fail.render();
  assert.ok(fail.text().includes('Existing reel'));
  assert.ok(fail.text().includes('unavailable'));
});

test('UI-06: dashboard outage shows retry rather than an editable empty list', async () => {
  let unavailable = true;
  const h = harness(dashboardFile, { fetch: (url, init) => unavailable ? response({}, 503) : dashboardFetch(url, init) });
  await h.settle();
  assert.equal(h.button('+ Add New').props.disabled, true);
  assert.ok(h.text().includes('Could not load admin content'));
  unavailable = false; h.button('Retry').props.onClick(); await h.settle();
  assert.equal(h.button('+ Add New').props.disabled, false);
  assert.ok(h.text().includes('Existing reel'));
});

test('UI-07: application updates keep both rows disabled independently and use confirmed server data', async () => {
  const applications = ['One', 'Two'].map((name, index) => ({ _id: String(index), name, email: 'qa@example.test', phone: '123', pillar: 'Health', description: 'Need details', status: 'Pending', createdAt: '2026-10-13' }));
  const pending = [deferred(), deferred()];
  const h = harness(applicationsFile, { fetch: (url, init) => init.method ? pending[Number(url.split('/').at(-2))].promise : response({ success: true, data: applications }) });
  await h.settle();
  const first = h.label('Status for One').props.onChange({ target: { value: 'Reviewed' } });
  h.render(); const second = h.label('Status for Two').props.onChange({ target: { value: 'Approved' } }); h.render();
  assert.equal(h.label('Status for One').props.disabled, true);
  assert.equal(h.label('Status for Two').props.disabled, true);
  pending[0].resolve(response({ success: true, data: { ...applications[0], status: 'Reviewed' } })); await first; h.render();
  assert.equal(h.label('Status for One').props.value, 'Reviewed');
  assert.equal(h.label('Status for Two').props.disabled, true);
  pending[1].resolve(response({ success: false }, 500)); await second; h.render();
  assert.equal(h.label('Status for Two').props.value, 'Pending');
  assert.ok(h.text().includes('Could not confirm the status update'));
});

test('UI-08: application load failure is recoverable through Retry', async () => {
  let unavailable = true;
  const h = harness(applicationsFile, { fetch: () => unavailable ? response({}, 503) : response({ success: true, data: [] }) });
  await h.settle(); assert.ok(h.text().includes('Failed to fetch applications'));
  unavailable = false; await h.button('Retry').props.onClick(); await h.settle();
  assert.ok(h.text().includes('No applications found'));
});

test('UI-09: banner load failure does not claim defaults are live or allow writes', async () => {
  let unavailable = true;
  const h = harness(bannerFile, { fetch: () => unavailable ? response({}, 503) : response({ success: true, data: defaultBanner }) });
  await h.settle(); assert.ok(h.text().includes('Unavailable'));
  assert.equal(h.button('Restore defaults').props.disabled, true);
  assert.equal(h.label('Hero Background URL').props.disabled, true);
  unavailable = false; h.button('Retry').props.onClick(); await h.settle();
  assert.equal(h.button('Restore defaults').props.disabled, false);
});

test('UI-10: banner validates URLs and image size before submitting', async () => {
  const h = harness(bannerFile, { fetch: () => response({ success: true, data: defaultBanner }) });
  await h.settle(); h.change('Hero Background URL', 'javascript:alert(1)');
  await h.button('Save banner').props.onClick();
  assert.equal(h.calls.some(call => call.method), false);
  assert.match(h.notices.at(-1), /valid http\(s\)/);
  h.label('Upload Main Banner Image').props.onChange({ target: { files: [new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' })], value: 'large.png' } });
  assert.match(h.notices.at(-1), /5 MB/);
});

test('UI-11: pasted banner URL replaces an unsaved file; duplicate saves are blocked', async () => {
  const saving = deferred();
  const h = harness(bannerFile, { fetch: (url, init) => init.method ? saving.promise : response({ success: true, data: defaultBanner }) });
  await h.settle();
  h.label('Upload Hero Background').props.onChange({ target: { files: [new File(['test'], 'small.png', { type: 'image/png' })], value: 'small.png' } }); h.render();
  h.change('Hero Background URL', 'https://example.test/new.jpg');
  const handler = h.button('Save banner').props.onClick;
  const first = handler(); await handler();
  assert.equal(h.calls.filter(call => call.method === 'PUT').length, 1);
  assert.equal(h.calls.at(-1).body.get('backgroundImage'), 'https://example.test/new.jpg');
  saving.resolve(response({ success: true, data: { ...defaultBanner, backgroundImage: 'https://example.test/new.jpg' } })); await first; h.render();
  assert.equal(h.button('Save banner').props.disabled, true);
});

test('UI-12: cancelling banner reset keeps drafts; discarding a field makes no write', async () => {
  const h = harness(bannerFile, { confirm: false, fetch: () => response({ success: true, data: defaultBanner }) });
  await h.settle(); h.change('Main Banner Image URL', 'https://example.test/new.jpg');
  await h.button('Restore defaults').props.onClick(); h.render();
  assert.equal(h.label('Main Banner Image URL').props.value, 'https://example.test/new.jpg');
  h.button('Discard Main Banner Image change').props.onClick(); h.render();
  assert.equal(h.button('Save banner').props.disabled, true);
  assert.equal(h.calls.some(call => call.method), false);
});

const moderationFile = 'client/src/components/Blog/AdminBlogs.tsx';
const editorFile = 'client/src/pages/AddBlog.tsx';
const story = { _id: 'story-1', title: 'QA story', status: 'pending', isFeatured: false, category: 'Healthcare', impactPillar: 'Social', author: { fullname: 'QA Author' }, createdAt: '2026-10-13', featuredImage: { url: '/uploads/cover.png' }, content: '<p>Story content</p>', excerpt: 'Story excerpt', tags: ['qa'], attachments: [] };
const listResponse = (data = [story], total = data.length) => response({ data, meta: { total } });

test('UI-13: story search returns to page one and explicitly includes drafts in moderation', async () => {
  const h = harness(moderationFile, { fetch: () => listResponse([story], 20) });
  await h.settle();
  h.find(node => node.type === 'Pagination').props.onPageChange(2); await h.settle();
  assert.equal(new URL(h.calls.at(-1).url, 'https://example.test').searchParams.get('page'), '2');
  h.change('Search stories', 'education'); await h.settle();
  const query = new URL(h.calls.at(-1).url, 'https://example.test').searchParams;
  assert.equal(query.get('page'), '1');
  assert.equal(query.get('search'), 'education');
  assert.ok(query.get('status').split(',').includes('draft'));
});

test('UI-14: an older story search response cannot replace newer results', async () => {
  const slow = deferred();
  const h = harness(moderationFile, { fetch: url => url.includes('search=old') ? slow.promise : listResponse([{ ...story, title: url.includes('search=new') ? 'New matching story' : 'Initial story' }]) });
  await h.settle(); h.change('Search stories', 'old'); await h.settle();
  h.change('Search stories', 'new'); await h.settle();
  assert.ok(h.text().includes('New matching story'));
  slow.resolve(listResponse([{ ...story, title: 'Stale old story' }])); await h.settle();
  assert.ok(h.text().includes('New matching story'));
  assert.equal(h.text().includes('Stale old story'), false);
});

test('UI-15: admin preview renders excerpt as text and resolves uploaded cover paths', async () => {
  const excerpt = '<img src=x onerror=alert(1)>';
  const h = harness(moderationFile, { fetch: () => listResponse([{ ...story, content: '', excerpt }]), resolveMediaUrl: url => `https://api.example.test${url}` });
  await h.settle(); h.button('View').props.onClick(); h.render();
  assert.ok(h.nodes().some(node => node.type === 'p' && node.props.children === excerpt));
  assert.equal(h.nodes().some(node => node.props.dangerouslySetInnerHTML?.__html === excerpt), false);
  assert.equal(h.find(node => node.type === 'img' && node.props.alt === 'Cover').props.src, 'https://api.example.test/uploads/cover.png');
  assert.equal(h.find(node => node.type === 'BlogAttachments').props.admin, true);
});

test('UI-16: duplicate feature actions make one request and failed moderation preserves current status', async () => {
  const pending = deferred();
  const h = harness(moderationFile, { fetch: (url, init) => init.method ? pending.promise : listResponse() });
  await h.settle();
  const feature = h.label('Feature QA story').props.onClick;
  const first = feature(); await feature(); h.render();
  assert.equal(h.calls.filter(call => call.method === 'PATCH').length, 1);
  assert.equal(h.label('Feature QA story').props['aria-pressed'], false);
  pending.resolve(response({ editedBlog: { ...story, isFeatured: true } })); await first; h.render();
  assert.equal(h.label('Unfeature QA story').props['aria-pressed'], true);
  const denied = harness(moderationFile, { fetch: (url, init) => init.method ? response({ message: 'Permission denied' }, 403) : listResponse() });
  await denied.settle(); denied.button('View').props.onClick(); denied.render();
  await denied.button('Approve & Publish').props.onClick(); denied.render();
  assert.ok(denied.text().includes('Permission denied'));
  assert.ok(denied.text().includes('Approve & Publish'), 'The failed update did not turn Pending into Approved');
});

test('UI-17: approving and unpublishing a story sends the expected statuses and updates its preview', async () => {
  const h = harness(moderationFile, { fetch: (url, init) => init.method ? response({ editedBlog: story }) : listResponse() });
  await h.settle(); h.button('View').props.onClick(); h.render();
  await h.button('Approve & Publish').props.onClick(); h.render();
  assert.equal(JSON.parse(h.calls.at(-1).body.get('data')).status, 'approved');
  await h.button('Unpublish to Draft').props.onClick(); h.render();
  assert.equal(JSON.parse(h.calls.at(-1).body.get('data')).status, 'draft');
  assert.equal(h.nodes().some(node => node.type === 'button' && node.props.children?.includes?.('Unpublish to Draft')), false);
});

test('UI-18: deleting the final story on page two returns to the previous page with a correct total', async () => {
  let removed = false;
  const h = harness(moderationFile, { fetch: (url, init) => {
    if (init.method === 'DELETE') { removed = true; return response({ success: true }); }
    const page = new URL(url, 'https://example.test').searchParams.get('page');
    return listResponse([{ ...story, _id: page === '2' ? 'last-story' : 'first-story', title: page === '2' ? 'Last story' : 'First story', status: 'approved' }], removed ? 10 : 11);
  } });
  await h.settle(); h.find(node => node.type === 'Pagination').props.onPageChange(2); await h.settle();
  h.button('View').props.onClick(); h.render(); h.button('Delete Blog').props.onClick(); await h.settle();
  assert.equal(new URL(h.calls.at(-1).url, 'https://example.test').searchParams.get('page'), '1');
  assert.ok(h.text().includes('Manage 10 total submissions'));
  assert.ok(h.text().includes('First story'));
  assert.equal(h.nodes().some(node => node.props.role === 'dialog'), false);
});

test('UI-19: cancelled story deletion leaves the preview and makes no mutation request', async () => {
  const h = harness(moderationFile, { confirm: false, fetch: () => listResponse([{ ...story, status: 'approved' }]) });
  await h.settle(); h.button('View').props.onClick(); h.render(); h.button('Delete Blog').props.onClick(); h.render();
  assert.equal(h.calls.some(call => call.method), false);
  assert.ok(h.nodes().some(node => node.props.role === 'dialog'));
});

test('UI-20: saving an admin edit preserves metadata and returns to the moderation tab', async () => {
  const navigations = [];
  const h = harness(editorFile, { location: { state: { editBlog: { ...story, metaDescription: 'QA description', attachments: [{ key: 'document-one', name: 'report.pdf' }] } } }, navigate: (...args) => navigations.push(args), fetch: () => response({ editedBlog: story }) });
  await h.settle(); h.button('Save as Draft').props.onClick(); await h.settle();
  assert.equal(h.calls.at(-1).method, 'PUT');
  assert.equal(h.calls.at(-1).url, '/api/admin/blogs/story-1');
  const saved = JSON.parse(h.calls.at(-1).body.get('data'));
  assert.equal(saved.status, 'draft');
  assert.equal(saved.metaDescription, 'QA description');
  assert.equal(saved.content, story.content);
  assert.deepEqual(saved.retainedAttachmentKeys, ['document-one']);
  assert.deepEqual(JSON.parse(JSON.stringify(navigations.at(-1))), ['/admin', { state: { tab: 'blogs' } }]);
  const back = h.label('Back to stories');
  assert.equal(back.props.to, '/admin');
  assert.equal(back.props.state.tab, 'blogs');
});

test('UI-21: removing an existing cover sends the server removal flag', async () => {
  const h = harness(editorFile, { location: { state: { editBlog: story } }, fetch: () => response({ editedBlog: story }) });
  await h.settle(); h.button('Remove').props.onClick(); h.render(); h.button('Save as Draft').props.onClick(); await h.settle();
  assert.equal(JSON.parse(h.calls.at(-1).body.get('data')).removeFeaturedImage, true);
  assert.equal(h.calls.at(-1).body.has('document'), false);
});

test('UI-22: repeated save-draft actions make one request', async () => {
  const pending = deferred();
  const h = harness(editorFile, { location: { state: { editBlog: story } }, fetch: () => pending.promise });
  await h.settle(); const save = h.button('Save as Draft').props.onClick;
  save(); save(); h.render();
  assert.equal(h.calls.length, 1);
  assert.equal(h.button('Save as Draft').props.disabled, true);
  pending.resolve(response({ editedBlog: story })); await h.settle();
});

test('UI-23: visually empty rich text cannot be saved or submitted', async () => {
  const h = harness(editorFile, { location: { state: { editBlog: { ...story, content: '<p><br></p>' } } } });
  await h.settle();
  assert.equal(h.button('Save as Draft').props.disabled, true);
  assert.equal(h.button('Publish').props.disabled, true);
  h.button('Save as Draft').props.onClick();
  assert.equal(h.calls.length, 0);
});

const attachmentsFile = 'client/src/components/Blog/BlogAttachments.tsx';
const pdfAttachment = { key: 'report key.pdf', name: 'Community report.pdf', size: 256 };
function downloadDocument(downloads) {
  return {
    body: { appendChild() {} },
    createElement(tag) {
      assert.equal(tag, 'a');
      return { click() { downloads.push({ href: this.href, name: this.download }); }, remove() {} };
    },
  };
}
const pdfResponse = () => ({ ok: true, status: 200, blob: async () => new Blob(['%PDF-1.4\nTest PDF'], { type: 'application/pdf' }) });

test('UI-24: admin PDF downloads use authenticated requests and preserve the original filename', async () => {
  const downloads = [];
  const h = harness(attachmentsFile, { props: { post: { ...story, attachments: [pdfAttachment] }, admin: true }, document: downloadDocument(downloads), fetch: pdfResponse });
  await h.label('Download Community report.pdf').props.onClick(); h.render();
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].url, '/api/admin/blogs/story-1/attachments/report%20key.pdf');
  assert.equal(downloads.length, 1);
  assert.equal(downloads[0].name, 'Community report.pdf');
  assert.ok(downloads[0].href.startsWith('blob:'));
  URL.revokeObjectURL(downloads[0].href);
  assert.equal(h.label('Download Community report.pdf').props.disabled, false);
});

test('UI-25: PDF download blocks repeated clicks and announces progress until bytes arrive', async () => {
  const pending = deferred();
  const downloads = [];
  const h = harness(attachmentsFile, { props: { post: { ...story, attachments: [pdfAttachment] }, admin: true }, document: downloadDocument(downloads), fetch: () => pending.promise });
  const handler = h.label('Download Community report.pdf').props.onClick;
  const first = handler(); await handler(); h.render();
  assert.equal(h.calls.length, 1);
  assert.equal(h.label('Download Community report.pdf').props.disabled, true);
  assert.equal(h.label('Download Community report.pdf').props['aria-busy'], true);
  assert.ok(h.text().includes('Downloading…'));
  pending.resolve(pdfResponse()); await first; h.render();
  assert.equal(downloads.length, 1);
  URL.revokeObjectURL(downloads[0].href);
  assert.equal(h.label('Download Community report.pdf').props.disabled, false);
});

test('UI-26: failed PDF download shows an accessible error and can be retried without saving the error body', async () => {
  let missing = true;
  const downloads = [];
  const h = harness(attachmentsFile, { props: { post: { ...story, attachments: [pdfAttachment] } }, document: downloadDocument(downloads), fetch: () => missing ? response({ message: 'File unavailable' }, 404) : pdfResponse() });
  await h.label('Download Community report.pdf').props.onClick(); h.render();
  assert.equal(downloads.length, 0);
  assert.ok(h.text().includes('no longer available'));
  assert.ok(h.nodes().some(node => node.props.role === 'alert'));
  assert.ok(h.label('Download Community report.pdf').props['aria-describedby']);
  assert.equal(h.calls[0].url, '/api/blogs/story-1/attachments/report%20key.pdf');
  missing = false; await h.label('Download Community report.pdf').props.onClick(); h.render();
  assert.equal(downloads.length, 1);
  URL.revokeObjectURL(downloads[0].href);
  assert.equal(h.nodes().some(node => node.props.role === 'alert'), false);
});

test('UI-27: expired or unauthorized PDF downloads never save a response as a file', async () => {
  for (const status of [401, 403]) {
    const downloads = [];
    const h = harness(attachmentsFile, { props: { post: { ...story, attachments: [pdfAttachment] }, admin: true }, document: downloadDocument(downloads), fetch: () => response({}, status) });
    await h.label('Download Community report.pdf').props.onClick(); h.render();
    assert.equal(downloads.length, 0);
    assert.ok(h.text().includes(status === 401 ? 'sign in again' : 'permission'));
    assert.equal(h.label('Download Community report.pdf').props.disabled, false);
  }
});

test('UI-28: successful HTML or empty responses are rejected as invalid PDF downloads', async () => {
  for (const blob of [new Blob(['<html>Error page</html>'], { type: 'text/html' }), new Blob([], { type: 'application/pdf' })]) {
    const downloads = [];
    const h = harness(attachmentsFile, { props: { post: { ...story, attachments: [pdfAttachment] } }, document: downloadDocument(downloads), fetch: () => ({ ok: true, status: 200, blob: async () => blob }) });
    await h.label('Download Community report.pdf').props.onClick(); h.render();
    assert.equal(downloads.length, 0);
    assert.ok(h.text().includes('did not return a PDF'));
  }
});

test('UI-PUBLISH-01: admins publish new stories immediately without a review confirmation', async () => {
  const navigations = [];
  const h = harness(editorFile, { navigate: (...args) => navigations.push(args), fetch: () => response({ success: true, data: { ...story, status: 'approved' } }, 201) });
  await h.settle();
  h.find(node => node.props.placeholder === 'Article Title...').props.onChange({ target: { value: 'Direct admin story' } }); h.render();
  h.find(node => node.type === 'BlogEditor').props.onChange('<p>Ready to publish.</p>'); h.render();
  h.button('Publish').props.onClick(); await h.settle();
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].url, '/api/admin/blogs'); assert.equal(h.calls[0].method, 'POST');
  assert.equal(JSON.parse(h.calls[0].body.get('data')).status, 'approved');
  assert.equal(h.find(node => node.type === 'ConfirmationModal').props.isOpen, false);
  assert.equal(navigations.at(-1)[0], '/admin');
});

test('UI-PUBLISH-02: publishing admin changes preserves published status and blocks duplicate clicks', async () => {
  const pending = deferred();
  const h = harness(editorFile, { location: { state: { editBlog: { ...story, status: 'approved' } } }, fetch: () => pending.promise });
  await h.settle();
  const publish = h.button('Publish Changes').props.onClick;
  publish(); publish(); h.render();
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].method, 'PUT');
  assert.equal(JSON.parse(h.calls[0].body.get('data')).status, 'approved');
  assert.equal(h.button('Publish Changes').props.disabled, true);
  pending.resolve(response({ editedBlog: { ...story, status: 'approved' } })); await h.settle();
});

test('UI-PUBLISH-03: ordinary authors still submit for review using the user endpoint', async () => {
  const h = harness(editorFile, { user: { _id: 'user-id', role: 'user' }, location: { state: { editBlog: story } }, fetch: () => response({ success: true, data: story }) });
  await h.settle(); h.button('Submit for Review').props.onClick(); h.render();
  assert.equal(h.calls.length, 0);
  const confirmation = h.find(node => node.type === 'ConfirmationModal');
  assert.equal(confirmation.props.isOpen, true);
  assert.match(confirmation.props.description, /admin will review/);
  await confirmation.props.onConfirm(); await h.settle();
  assert.equal(h.calls[0].url, '/api/blogs/story-1');
  assert.equal(JSON.parse(h.calls[0].body.get('data')).status, 'pending');
});

test('UI-PUBLISH-04: administrators can publish a saved draft from the management panel', async () => {
  const h = harness(moderationFile, { fetch: (url, init) => init.method ? response({ editedBlog: { ...story, status: 'approved' } }) : listResponse([{ ...story, status: 'draft' }]) });
  await h.settle(); h.button('View').props.onClick(); h.render();
  assert.match(h.text(), /Publishing Controls/);
  h.button('Publish').props.onClick(); await h.settle();
  const call = h.calls.find(call => call.method === 'PATCH');
  assert.equal(JSON.parse(call.body.get('data')).status, 'approved');
  assert.ok(h.text().includes('Unpublish to Draft'));
});

test('UI-EDITOR-A11Y-01: the story editor has a main landmark, associated form labels, and unskipped sidebar headings', async () => {
  const h = harness(editorFile, { location: { state: { editBlog: story } } });
  await h.settle();
  assert.equal(h.nodes().filter(node => node.type === 'main').length, 1);
  assert.equal(h.nodes().filter(node => node.type === 'h1').length, 1);
  assert.equal(h.nodes().some(node => node.type === 'h3'), false);
  assert.ok(h.nodes().filter(node => node.type === 'h2').length >= 4);
  for (const control of h.nodes().filter(node => ['input', 'textarea', 'select'].includes(node.type))) {
    assert.ok(control.props['aria-label'] || h.nodes().some(label => label.type === 'label' && label.props.htmlFor && label.props.htmlFor === control.props.id), `${control.type} ${control.props.id || control.props.type} needs an accessible name`);
  }
  assert.match(h.text(), /once your story is published/);
  assert.doesNotMatch(h.text(), /once your story is approved/);
});

test('UI-EDITOR-A11Y-02: rich text announces its name and multiline state; formatting controls stay named without duplicate extensions', () => {
  let editorOptions, starterOptions;
  const jsx = (type, props) => ({ type, props: props || {} });
  const editor = { isActive: () => false, can: () => ({ undo: () => false, redo: () => false }), getAttributes: () => ({}) };
  const extension = { configure: () => ({}) };
  const module = { exports: {} };
  const source = fs.readFileSync(path.resolve(__dirname, '../client/src/components/Blog/BlogEditor.tsx'), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  vm.runInNewContext(compiled, { exports: module.exports, module, require: name => {
    if (name === 'react') return { useState: value => [value, () => {}] };
    if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx };
    if (name === '@tiptap/react') return { useEditor: options => { editorOptions = options; return editor; }, EditorContent: 'EditorContent' };
    if (name === '@tiptap/starter-kit') return { __esModule: true, default: { configure: options => { starterOptions = options; return {}; } } };
    if (name === '@tiptap/extension-text-style') return { TextStyle: extension };
    if (name.startsWith('@tiptap/extension-')) return { __esModule: true, default: extension };
    if (name === 'lowlight') return { common: {}, createLowlight: () => ({}) };
    if (name === 'lucide-react') return new Proxy({}, { get: (_, key) => `icon-${String(key)}` });
    if (name.endsWith('.css')) return {};
    throw new Error('Unexpected editor dependency: ' + name);
  } });
  const tree = module.exports.default({ content: '<p>Article</p>', onChange() {} });
  assert.equal(editorOptions.editorProps.attributes.role, 'textbox');
  assert.equal(editorOptions.editorProps.attributes['aria-label'], 'Article content');
  assert.equal(editorOptions.editorProps.attributes['aria-multiline'], 'true');
  assert.equal(starterOptions.link, false);
  assert.equal(starterOptions.underline, false);
  const buttons = [];
  function visit(node) {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node?.props) return;
    if (typeof node.type === 'function') return visit(node.type(node.props));
    if (node.type === 'button') buttons.push(node);
    visit(node.props.children);
  }
  visit(tree);
  assert.ok(buttons.length >= 15);
  for (const button of buttons) assert.ok(button.props['aria-label']);
  assert.ok(buttons.some(button => button.props['aria-label'] === 'Bold'));
  assert.ok(buttons.some(button => button.props['aria-label'] === 'Add Link'));
});
