import type { Plugin } from 'vite';
import { normalizeSiteOrigin, publicPageMetadata } from './src/utils/seo.ts';

/** Crawlable infrastructure is generated for the actual configured deployment. */
export function seoPlugin(configuredOrigin?: string): Plugin {
  const origin = normalizeSiteOrigin(configuredOrigin);
  if (configuredOrigin?.trim() && !origin) {
    throw new Error('VITE_SITE_URL must be an http(s) origin without a path, query, fragment or credentials.');
  }
  const escapeXml = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[char]!));
  return {
    name: 'ashamei-seo',
    transformIndexHtml() {
      if (!origin) return [];
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: `${origin}/` }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:url', content: `${origin}/` }, injectTo: 'head' },
      ];
    },
    generateBundle() {
      // Allow crawling account URLs so crawlers can read their noindex directive.
      // robots.txt is not an access-control mechanism; API auth enforces privacy.
      this.emitFile({
        type: 'asset', fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n${origin ? `\nSitemap: ${origin}/sitemap.xml\n` : ''}`,
      });
      this.emitFile({
        type: 'asset', fileName: 'llms.txt',
        source: `# Ashamei Foundation\n\n> Ashamei Foundation is a community development organization working across healthcare, education, livelihoods, corporate social responsibility and financial assistance in India.\n\nThis website presents the foundation's programs, team, community stories and ways to get involved. Visitor enquiries, volunteer applications and partnership applications are submitted through the Get Involved page. Account holders can submit stories for review. Administrative actions require an authorized account. The website does not publish an agent API or MCP server.\n\n## Public pages\n\n${Object.entries(publicPageMetadata).map(([path, page]) => `- [${page.title.split(' | ')[0]}](${origin ? new URL(path, origin).href : path}): ${page.description}`).join('\n')}\n`,
      });
      // No agent protocols are implemented. An empty capability catalog is
      // intentional; the readable site overview lives in llms.txt. Serve the
      // predecessor path too for clients using the ARD 1.0 catalog convention.
      const catalog = JSON.stringify({
        specVersion: '1.0',
        host: { displayName: 'Ashamei Foundation', ...(origin ? { documentationUrl: `${origin}/llms.txt` } : {}) },
        entries: [],
      }, null, 2) + '\n';
      for (const fileName of ['.well-known/ard.json', '.well-known/ai-catalog.json']) {
        this.emitFile({ type: 'asset', fileName, source: catalog });
      }
      if (origin) this.emitFile({
        type: 'asset', fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(publicPageMetadata).map(path => `  <url><loc>${escapeXml(new URL(path, origin).href)}</loc></url>`).join('\n')}\n</urlset>\n`,
      });
    },
  };
}
