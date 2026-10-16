const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test } = require('node:test');

const helpers = import(pathToFileURL(path.resolve(__dirname, '../client/scripts/prerender-utils.mjs')).href);
const template = '<html><head><title>Home</title><meta name="description" content="home" /><meta property="og:title" content="Home" /><meta property="og:url" content="https://example.test/" /><link rel="canonical" href="https://example.test/" /><link rel="stylesheet" href="/assets/main.css" /></head><body><div id="root"></div><script type="module" src="/assets/main.js"></script></body></html>';
const metadata = { title: 'Programs & Education', description: 'Local learning and healthcare.' };

test('PRERENDER-01: public route output contains real content and route-specific metadata before JavaScript', async () => {
  const { renderDocument } = await helpers;
  const markup = '<div id="main-content"><main><h1>Our Programs</h1><a href="/get-involved">Get involved</a></main></div>';
  const html = renderDocument(template, markup, '/programs', metadata, 'https://foundation.example.test');
  assert.ok(html.includes(`<div id="root">${markup}</div>`));
  assert.match(html, /<title>Programs &amp; Education<\/title>/);
  assert.match(html, /rel="canonical" href="https:\/\/foundation\.example\.test\/programs"/);
  assert.match(html, /property="og:url" content="https:\/\/foundation\.example\.test\/programs"/);
  assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
  assert.equal((html.match(/name="description"/g) || []).length, 1);
  assert.ok(html.includes('type="module" src="/assets/main.js"'), 'Hydration entry is retained');
  assert.match(html, /<script[^>]*fetchpriority="low"/, 'Already-rendered content gets priority over hydration');
  assert.ok(template.includes('<div id="root"></div>'), 'Original fallback shell remains empty');
  assert.doesNotMatch(template, /fetchpriority="low"/, 'The empty fallback shell still prioritizes its rendering script');
});

test('PRERENDER-02: route CSS follows only related imports and avoids all-route eager loading', async () => {
  const { routeStyles } = await helpers;
  const manifest = {
    root: { isEntry: true, css: ['assets/main.css'], dynamicImports: ['home', 'admin'] },
    home: { imports: ['root', 'shared'], dynamicImports: ['carousel'], css: ['assets/home.css'] },
    shared: { imports: ['home'], css: ['assets/shared.css'] },
    carousel: { css: ['assets/carousel.css'] },
    admin: { css: ['assets/editor.css'] },
  };
  const styles = routeStyles(manifest, 'home', template);
  assert.match(styles, /home\.css/);
  assert.match(styles, /shared\.css/);
  assert.doesNotMatch(styles, /main\.css|carousel\.css|editor\.css/);
  assert.equal((styles.match(/shared\.css/g) || []).length, 1);
  assert.match(routeStyles({ ...manifest, about: { imports: ['root', 'carousel'] } }, 'about', template), /carousel\.css/, 'A route with a static carousel still receives its initial CSS');
});

test('PRERENDER-07: real initial CSS is inline and retains inert Vite deduplication markers', async () => {
  const { inlinePageStyles } = await helpers;
  const requested = [];
  const html = await inlinePageStyles(template, async href => {
    requested.push(href);
    return '.hero { color: #042f2e; } .example::after { content: "</style><script>bad()</script>"; }';
  });
  assert.deepEqual(requested, ['/assets/main.css']);
  assert.match(html, /<style data-prerender-css="\/assets\/main\.css">\.hero \{ color: #042f2e; \}/);
  assert.match(html, /<link rel="stylesheet" href="\/assets\/main\.css" disabled data-prerender-inline \/>/);
  assert.doesNotMatch(html, /<\/style><script>bad/);
  assert.match(html, /content: "\\3c \/style>/, 'CSS containing a closing style tag remains inside the stylesheet');
  assert.match(template, /href="\/assets\/main\.css" \/>/, 'The client-only fallback template retains its normal linked CSS');
  assert.doesNotMatch(template, /data-prerender-css|disabled/);
});

test('PRERENDER-03: incomplete render or already-filled shell fails the build instead of publishing mismatched HTML', async () => {
  const { renderDocument } = await helpers;
  assert.throws(() => renderDocument(template, '<p>Loading</p>', '/', metadata), /Incomplete prerender/);
  assert.throws(() => renderDocument(template.replace('<div id="root"></div>', '<div id="root">Old content</div>'), '<h1>Title</h1>', '/', metadata), /empty Vite application shell/);
});

test('PRERENDER-04: text metadata is escaped and an unconfigured build never invents a canonical hostname', async () => {
  const { withMetadata } = await helpers;
  const html = withMetadata(template, '/about', { title: '<script>bad()</script>', description: '" onload="bad()' });
  assert.doesNotMatch(html, /<script>bad\(\)<\/script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /content="&quot; onload=&quot;bad\(\)"/);
  assert.doesNotMatch(html, /rel="canonical"|property="og:url"/);
});

test('PRERENDER-05: a contact alias points to its canonical involvement page in response metadata', async () => {
  const { withMetadata } = await helpers;
  const html = withMetadata(template, '/contact', { ...metadata, canonicalPath: '/get-involved' }, 'https://foundation.example.test');
  assert.match(html, /rel="canonical" href="https:\/\/foundation\.example\.test\/get-involved"/);
  assert.doesNotMatch(html, /href="https:\/\/foundation\.example\.test\/contact"/);
});

test('PRERENDER-06: Vercel serves the matching static route and never hydrates an account route against Home HTML', () => {
  const config = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../vercel.json'), 'utf8'));
  const resolve = pathname => config.rewrites.find(rule => new RegExp(`^${rule.source}$`).test(pathname))?.destination;
  assert.equal(config.trailingSlash, false);
  for (const pathname of ['/', '/about', '/programs', '/programs/health-sector', '/programs/research-development-education', '/programs/livelihood-financial-inclusion', '/programs/csr-activities', '/programs/financial-assistance', '/get-involved', '/contact', '/blogs']) {
    assert.equal(resolve(pathname), pathname === '/' ? '/index.html' : `${pathname}/index.html`, pathname);
  }
  for (const pathname of ['/login', '/signup', '/admin', '/profile', '/forgot-password', '/reset-password', '/blogs/a-published-story', '/page-not-found']) {
    assert.equal(resolve(pathname), '/app.html', pathname);
  }
  for (const pathname of ['/api/auth/session', '/uploads/photo.png', '/assets/missing.js', '/optimized/missing.avif', '/fonts/missing.woff2', '/robots.txt', '/sitemap.xml', '/llms.txt', '/.well-known/ai-catalog.json']) {
    assert.equal(resolve(pathname), undefined, `${pathname}: missing resources must not receive HTML`);
  }
});

test('PRERENDER-08: the generic fallback has no invented URL identity and does not blanket-noindex dynamic articles', async () => {
  const { clientOnlyDocument } = await helpers;
  const html = clientOnlyDocument(template);
  assert.match(html, /<div id="root"><\/div>/);
  assert.match(html, /href="\/assets\/main\.css"/);
  assert.match(html, /src="\/assets\/main\.js"/);
  assert.doesNotMatch(html, /rel="canonical"|property="og:url"|noindex/);
  assert.match(template, /rel="canonical"/, 'Public route template is not mutated');
  assert.throws(() => clientOnlyDocument(template.replace('<div id="root"></div>', '<div id="root"><h1>Home</h1></div>')), /empty application shell/);
});

test('PRERENDER-09: known document aliases redirect to actual public routes on both hosts without redirecting the app shell', () => {
  const config = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../vercel.json'), 'utf8'));
  const nginx = fs.readFileSync(path.resolve(__dirname, '../client/nginx.conf'), 'utf8');
  const map = nginx.match(/map \$request_uri \$canonical_document_path \{([\s\S]*?)\n\}/)?.[1];
  assert.ok(map, 'Use the original request so internal public index resolution cannot loop');
  const nginxRules = [...map.matchAll(/^\s+~(\S+)\s+(\S+);$/gm)].map(([, pattern, destination]) => ({ pattern: new RegExp(pattern), destination }));
  const nginxRedirect = pathname => nginxRules.find(rule => rule.pattern.test(pathname))?.destination;
  const publicRewrites = config.rewrites.filter(rule => rule.destination !== '/app.html');
  assert.equal(config.redirects.length, publicRewrites.length);
  assert.equal(nginxRules.length, publicRewrites.length);
  for (const { source, destination: document } of publicRewrites) {
    assert.deepEqual(config.redirects.find(rule => rule.source === document), { source: document, destination: source, permanent: true });
    assert.equal(nginxRedirect(document), source);
    assert.equal(nginxRedirect(`${document}?campaign=a%20b&from=email`), source);
    assert.equal(nginxRedirect(source), undefined, 'Normal public route does not redirect');
  }
  for (const pathname of ['/app.html', '/login', '/admin', '/about/index.html/more', '/about/index.html2', '/blogs/article/index.html', '/assets/index.html']) {
    assert.equal(nginxRedirect(pathname), undefined, pathname);
    assert.ok(!config.redirects.some(rule => rule.source === pathname), pathname);
  }
  assert.match(nginx, /absolute_redirect off;/, 'Relative redirects preserve Docker ports and external HTTPS');
  assert.match(nginx, /return 308 \$canonical_document_path\$is_args\$args;/, 'Original query string is retained once');
});
