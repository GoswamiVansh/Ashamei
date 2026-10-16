const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('../client/node_modules/typescript');

function load(relativePath, globals = {}) {
  const filename = path.resolve(__dirname, '..', relativePath);
  const module = { exports: {} };
  const javascript = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  vm.runInNewContext(javascript, {
    module, exports: module.exports, URL, ...globals,
    require: name => load(path.relative(path.resolve(__dirname, '..'), path.resolve(path.dirname(filename), name.endsWith('.ts') ? name : `${name}.ts`)), globals),
  });
  return module.exports;
}

function headDocument() {
  const children = [];
  return {
    title: '',
    createElement(tag) {
      return { tag, attributes: {}, setAttribute(name, value) { this.attributes[name] = value; }, remove() { children.splice(children.indexOf(this), 1); } };
    },
    head: {
      children,
      appendChild(element) { children.push(element); },
      querySelector(selector) {
        const [, tag, key, value] = selector.match(/^(\w+)\[(\w+)="([^"]+)"\]$/);
        return children.find(element => element.tag === tag && (element.attributes[key] || element[key]) === value) || null;
      },
    },
  };
}

test('SEO-01: metadata uses distinct public page descriptions and actual program slugs', () => {
  const { publicPageMetadata, pageMetadata } = load('client/src/utils/seo.ts');
  const source = fs.readFileSync(path.resolve(__dirname, '../client/src/utils/data.ts'), 'utf8').split('export const teamMembers')[0];
  const slugs = [...source.matchAll(/slug: '([^']+)'/g)].map(match => match[1]);
  assert.equal(slugs.length, 5);
  for (const slug of slugs) {
    const metadata = publicPageMetadata[`/programs/${slug}`];
    assert.ok(metadata, `Published program ${slug} has metadata`);
    assert.equal(metadata.noindex, undefined);
  }
  const descriptions = Object.values(publicPageMetadata).map(page => page.description);
  assert.equal(new Set(descriptions).size, descriptions.length);
  assert.equal(pageMetadata('/about/').title, pageMetadata('/about').title);
});

test('SEO-02: authentication, account and unknown routes are excluded from indexing', () => {
  const { pageMetadata } = load('client/src/utils/seo.ts');
  for (const route of ['/login', '/signup', '/forgot-password', '/reset-password', '/admin', '/profile', '/myblogs', '/addBlog', '/nonexistent', '/programs/nonexistent']) {
    assert.equal(pageMetadata(route).noindex, true, route);
  }
  assert.equal(pageMetadata('/blogs/published-story').noindex, undefined);
  assert.equal(pageMetadata('/contact').canonicalPath, '/get-involved');
});

test('SEO-03: canonical configuration accepts only HTTP origins without credentials or URL suffixes', () => {
  const { normalizeSiteOrigin } = load('client/src/utils/seo.ts');
  assert.equal(normalizeSiteOrigin(' https://foundation.example.test/ '), 'https://foundation.example.test');
  assert.equal(normalizeSiteOrigin('http://localhost:8080'), 'http://localhost:8080');
  for (const value of [undefined, '', 'bad', '/relative', 'javascript:alert(1)', 'https://name:secret@example.test', 'https://example.test/path', 'https://example.test?key=value', 'https://example.test/#token']) {
    assert.equal(normalizeSiteOrigin(value), undefined, String(value));
  }
});

test('SEO-04: SPA navigation replaces metadata, strips tracking URL suffixes and removes private canonicals', () => {
  const document = headDocument();
  const { applyPageMetadata, pageMetadata } = load('client/src/utils/seo.ts', { document });
  const origin = 'https://foundation.example.test';
  applyPageMetadata(pageMetadata('/about'), '/about', origin);
  const firstCount = document.head.children.length;
  applyPageMetadata(pageMetadata('/programs'), '/programs/', origin);
  assert.equal(document.head.children.length, firstCount, 'No duplicate tags accumulate');
  assert.equal(document.title, 'Our Programs | Ashamei Foundation');
  assert.equal(document.head.querySelector('link[rel="canonical"]').href, `${origin}/programs`);
  assert.equal(document.head.querySelector('meta[property="og:url"]').content, `${origin}/programs`);
  applyPageMetadata(pageMetadata('/contact'), '/contact', origin);
  assert.equal(document.head.querySelector('link[rel="canonical"]').href, `${origin}/get-involved`);
  applyPageMetadata(pageMetadata('/reset-password'), '/reset-password', origin);
  assert.equal(document.head.querySelector('meta[name="robots"]').content, 'noindex, follow');
  assert.equal(document.head.querySelector('link[rel="canonical"]'), null);
  assert.equal(document.head.querySelector('meta[property="og:url"]'), null);
  applyPageMetadata(pageMetadata('/'), '/', undefined);
  assert.equal(document.head.querySelector('link[rel="canonical"]'), null, 'No production hostname is invented');
});

test('SEO-05: generated sitemap contains every published static route and excludes private, duplicate and invented content', () => {
  const { seoPlugin } = load('client/seoPlugin.ts');
  const plugin = seoPlugin('https://foundation.example.test');
  const files = [];
  plugin.generateBundle.call({ emitFile: file => files.push(file) });
  const robots = files.find(file => file.fileName === 'robots.txt').source;
  const sitemap = files.find(file => file.fileName === 'sitemap.xml').source;
  assert.match(robots, /^User-agent: \*\nAllow: \/\n/);
  assert.match(robots, /Sitemap: https:\/\/foundation\.example\.test\/sitemap\.xml/);
  const { publicPageMetadata } = load('client/src/utils/seo.ts');
  assert.equal((sitemap.match(/<loc>/g) || []).length, Object.keys(publicPageMetadata).length);
  assert.ok(sitemap.includes('https://foundation.example.test/programs/health-sector'));
  assert.doesNotMatch(sitemap, /\/admin|\/login|\/contact|\/reset-password|localhost|<lastmod>/);
  assert.equal(plugin.transformIndexHtml()[0].attrs.href, 'https://foundation.example.test/');
});

test('SEO-06: an unconfigured build has valid robots and no fabricated sitemap; invalid config fails the build', () => {
  const { seoPlugin } = load('client/seoPlugin.ts');
  const plugin = seoPlugin();
  const files = [];
  plugin.generateBundle.call({ emitFile: file => files.push(file) });
  assert.equal(files.length, 4);
  assert.equal(files[0].source, 'User-agent: *\nAllow: /\n');
  assert.equal(plugin.transformIndexHtml().length, 0);
  assert.throws(() => seoPlugin('https://example.test/path'), /VITE_SITE_URL/);
});

test('SEO-07: discovery documents describe real public content and advertise no unimplemented agent tools', async () => {
  const { seoPlugin } = load('client/seoPlugin.ts');
  const files = [];
  seoPlugin('https://foundation.example.test').generateBundle.call({ emitFile: file => files.push(file) });
  const overview = files.find(file => file.fileName === 'llms.txt').source;
  assert.match(overview, /^# Ashamei Foundation\n/);
  assert.match(overview, /\[About Us\]\(https:\/\/foundation\.example\.test\/about\)/);
  assert.match(overview, /does not publish an agent API or MCP server/);
  const catalog = files.find(file => file.fileName === '.well-known/ai-catalog.json').source;
  assert.equal(catalog, files.find(file => file.fileName === '.well-known/ard.json').source);
  const parsed = JSON.parse(catalog);
  assert.equal(parsed.specVersion, '1.0');
  assert.equal(parsed.host.displayName, 'Ashamei Foundation');
  assert.deepEqual(parsed.entries, []);
});
