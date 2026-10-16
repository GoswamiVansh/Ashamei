import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

/** Verify emitted artifacts, not just source templates, on every production build. */
export async function verifyPrerenderBuild(outputRoot, routes, pageMetadata, origin) {
  const seenAssets = new Set();
  const pageHeadings = {
    '/': 'Direct Community Interventions Across India.',
    '/about': 'Our Foundation & Mission',
    '/programs': 'Our Thematic Areas',
    '/get-involved': 'Partner With Our Field Operations',
    '/contact': 'Partner With Our Field Operations',
    '/blogs': 'Our Blog & Stories',
    '/programs/csr-activities': 'Corporate Social Responsibility (CSR)',
  };
  const escapeHtml = value => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const fallback = await fs.readFile(path.join(outputRoot, 'app.html'), 'utf8');
  assert.match(fallback, /<div id="root"><\/div>/, 'Private/dynamic routes need an empty app shell');
  assert.doesNotMatch(fallback, /<h1(?:\s|>)/, 'Fallback must not contain the homepage');
  assert.match(fallback, /<link[^>]*rel="stylesheet"[^>]*href="\/assets\//, 'Client-only fallback retains external CSS');
  assert.doesNotMatch(fallback, /data-prerender-css|data-prerender-inline|fetchpriority="low"/, 'Client-only fallback has normal render priorities');
  assert.doesNotMatch(fallback, /rel="canonical"|property="og:url"/, 'Generic fallback does not claim the homepage URL');
  assert.doesNotMatch(fallback, /name="robots"[^>]*noindex/, 'Public dynamic articles must remain eligible for indexing');
  for (const pathname of routes) {
    const file = path.join(outputRoot, pathname === '/' ? 'index.html' : pathname.slice(1), ...(pathname === '/' ? [] : ['index.html']));
    const html = await fs.readFile(file, 'utf8');
    const metadata = pageMetadata(pathname);
    const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1];
    assert.ok(head, `${pathname}: document head exists`);
    assert.ok(html.includes('<div id="root"><'), `${pathname}: actual React HTML exists`);
    assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1, `${pathname}: one visible page heading is present without JavaScript`);
    const heading = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]*>/g, '').replaceAll('&amp;', '&').replaceAll('&#x27;', "'").replace(/\s+/g, ' ').trim();
    assert.equal(heading, pageHeadings[pathname] || metadata.title.split(' | ')[0], `${pathname}: heading matches the requested route (including its program slug)`);
    assert.doesNotMatch(html, /<!--\$[?!]-->/, `${pathname}: no incomplete streaming/loading boundary`);
    assert.equal((html.match(/<main(?:\s|>)/g) || []).length, 1, `${pathname}: one main landmark`);
    assert.ok(head.includes(`<title>${escapeHtml(metadata.title)}</title>`), `${pathname}: route title is present in the response`);
    assert.ok(head.includes(`name="description" content="${escapeHtml(metadata.description)}"`), `${pathname}: route description is present`);
    assert.equal((head.match(/<title>/g) || []).length, 1, `${pathname}: no duplicate title`);
    assert.equal((head.match(/name="description"/g) || []).length, 1, `${pathname}: no duplicate description`);
    assert.equal((head.match(/property="og:title"/g) || []).length, 1, `${pathname}: no duplicate social title`);
    if (origin) {
      assert.ok(head.includes(`rel="canonical" href="${new URL(metadata.canonicalPath || pathname, origin).href}"`), `${pathname}: correct canonical`);
      assert.equal((head.match(/rel="canonical"/g) || []).length, 1, `${pathname}: one canonical`);
    }
    assert.match(html, /<script[^>]*type="module"[^>]*src="\/assets\//, `${pathname}: hydration entry exists`);
    const inlinedStyles = [...head.matchAll(/<style data-prerender-css="([^"]+)">([\s\S]*?)<\/style>/g)];
    assert.ok(inlinedStyles.length > 0, `${pathname}: actual initial CSS is available without another request`);
    const styleLinks = [...head.matchAll(/<link[^>]*rel="stylesheet"[^>]*>/g)];
    assert.equal(styleLinks.length, inlinedStyles.length, `${pathname}: each inline stylesheet has one Vite deduplication marker`);
    for (const [link] of styleLinks) assert.match(link, / disabled data-prerender-inline/, `${pathname}: no render-blocking external stylesheet`);
    for (const [, href, css] of inlinedStyles) {
      const source = await fs.readFile(path.join(outputRoot, href.slice(1)), 'utf8');
      assert.equal(css, source.replace(/<\/style/gi, '\\3c /style'), `${pathname}: inline CSS matches its actual compiled asset`);
      assert.ok(styleLinks.some(([link]) => link.includes(`href="${href}"`)), `${pathname}: hydration recognizes ${href}`);
    }
    for (const match of html.matchAll(/(?:src|href)="(\/(?:assets|optimized|fonts)\/[^"?#]+)"/g)) seenAssets.add(match[1]);
  }
  for (const asset of seenAssets) await fs.access(path.join(outputRoot, asset.slice(1)));
  console.log(`Prerender smoke checks passed: ${routes.length} routes, unique headings/metadata, empty fallback and ${seenAssets.size} local assets.`);
}
