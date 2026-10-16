const escapeHtml = value => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const withoutPageUrl = html => html.replace(/\s*<link\s+rel="canonical"[^>]*>/g, '').replace(/\s*<meta\s+property="og:url"[^>]*>/g, '');

/** Generic fallback URLs must not initially identify themselves as Home. */
export function clientOnlyDocument(template) {
  if (!template.includes('<div id="root"></div>')) throw new Error('Client-only fallback requires an empty application shell.');
  return withoutPageUrl(template);
}

export function withMetadata(html, pathname, metadata, origin) {
  let result = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(metadata.title)}</title>`);
  const tags = [
    ['name', 'description', metadata.description],
    ['property', 'og:title', metadata.title],
    ['property', 'og:description', metadata.description],
    ['property', 'og:type', 'website'],
    ['name', 'twitter:title', metadata.title],
    ['name', 'twitter:description', metadata.description],
  ];
  for (const [attribute, key, value] of tags) {
    const tag = `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`;
    const expression = new RegExp(`<meta\\s+${attribute}="${key}"[^>]*>`, 'g');
    result = expression.test(result) ? result.replace(expression, tag) : result.replace('</head>', `  ${tag}\n  </head>`);
  }
  result = withoutPageUrl(result);
  if (origin) {
    const url = escapeHtml(new URL(metadata.canonicalPath || pathname, origin).href);
    result = result.replace('</head>', `  <link rel="canonical" href="${url}" />\n  <meta property="og:url" content="${url}" />\n  </head>`);
  }
  return result;
}

export function routeStyles(manifest, moduleId, template) {
  const styles = new Set();
  const visited = new Set();
  function visit(id) {
    if (visited.has(id)) return;
    visited.add(id);
    const chunk = manifest[id];
    if (!chunk) return;
    for (const css of chunk.css || []) styles.add(css);
    // Only the initial route's static graph is rendered. Lazy sections and
    // unrelated routes load their own CSS when their JavaScript is requested.
    for (const dependency of chunk.imports || []) visit(dependency);
  }
  visit(moduleId);
  return [...styles].filter(css => !template.includes(`/${css}`)).map(css => `<link rel="stylesheet" crossorigin href="/${css}" />`).join('\n');
}

/** Inline initial page styles without making Vite download them again at hydration. */
export async function inlinePageStyles(html, readStylesheet) {
  const links = [...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/g)];
  for (const [link] of links) {
    const href = link.match(/\bhref="(\/assets\/[^"?#]+\.css)"/)?.[1];
    if (!href) continue;
    const css = await readStylesheet(href);
    // A literal closing tag inside a CSS string/comment must not end <style>.
    const safeCss = css.replace(/<\/style/gi, '\\3c /style');
    // A disabled stylesheet present at parse time does not fetch. Retaining its
    // URL lets Vite's preload helper detect that this CSS is already available.
    // The real styles are inline and remain applied after client navigation.
    const marker = link.replace(/\s*\/?>$/, ' disabled data-prerender-inline />');
    html = html.replace(link, () => `<style data-prerender-css="${escapeHtml(href)}">${safeCss}</style>\n  ${marker}`);
  }
  return html;
}

export function renderDocument(template, markup, pathname, metadata, origin, styles = '') {
  if (!template.includes('<div id="root"></div>')) throw new Error('Prerender requires the empty Vite application shell.');
  if (!markup.includes('<h1') || !markup.includes('id="main-content"')) throw new Error(`Incomplete prerender for ${pathname}`);
  return withMetadata(template, pathname, metadata, origin)
    .replace('</head>', `${styles}\n  </head>`)
    // Content is already visible; prioritize its images/fonts before hydration.
    .replace(/<script\b[^>]*\btype="module"[^>]*>/g, tag => tag.replace(/>$/, ' fetchpriority="low">'))
    .replace('<div id="root"></div>', () => `<div id="root">${markup}</div>`);
}
