import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build, loadEnv } from 'vite';
import { clientOnlyDocument, inlinePageStyles, renderDocument, routeStyles } from './prerender-utils.mjs';
import { verifyPrerenderBuild } from './prerender-smoke.mjs';

const clientRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputRoot = path.join(clientRoot, 'dist');
// Build-only server modules stay outside the public output and are never served.
const rendererRoot = path.join(clientRoot, 'node_modules', '.cache', 'ashamei-prerender');
await build({
  root: clientRoot,
  configFile: path.join(clientRoot, 'vite.config.ts'),
  build: {
    ssr: path.join(clientRoot, 'src', 'entry-server.tsx'),
    outDir: rendererRoot,
    emptyOutDir: true,
    copyPublicDir: false,
    manifest: false,
  },
  logLevel: 'warn',
});

const { render, pageMetadata, normalizeSiteOrigin } = await import(pathToFileURL(path.join(rendererRoot, 'entry-server.js')).href);
const template = await fs.readFile(path.join(outputRoot, 'index.html'), 'utf8');
const manifest = JSON.parse(await fs.readFile(path.join(outputRoot, '.vite', 'manifest.json'), 'utf8'));
const env = loadEnv('production', clientRoot, 'VITE_');
const origin = normalizeSiteOrigin(env.VITE_SITE_URL);
const routes = {
  '/': 'src/pages/Home.tsx',
  '/about': 'src/pages/About.tsx',
  '/programs': 'src/pages/Programs.tsx',
  '/programs/health-sector': 'src/pages/ProgramDetail.tsx',
  '/programs/research-development-education': 'src/pages/ProgramDetail.tsx',
  '/programs/livelihood-financial-inclusion': 'src/pages/ProgramDetail.tsx',
  '/programs/csr-activities': 'src/pages/ProgramDetail.tsx',
  '/programs/financial-assistance': 'src/pages/ProgramDetail.tsx',
  '/get-involved': 'src/pages/GetInvolved.tsx',
  '/contact': 'src/pages/GetInvolved.tsx',
  '/blogs': 'src/pages/Blogs.tsx',
};
if (!template.includes('<div id="root"></div>')) throw new Error('Prerender requires the empty Vite application shell.');
// Non-static routes must load an empty shell, not another route's rendered HTML.
await fs.writeFile(path.join(outputRoot, 'app.html'), clientOnlyDocument(template));
const stylesheets = new Map();
const readStylesheet = async href => {
  if (!stylesheets.has(href)) stylesheets.set(href, await fs.readFile(path.join(outputRoot, href.slice(1)), 'utf8'));
  return stylesheets.get(href);
};
for (const [pathname, moduleId] of Object.entries(routes)) {
  const markup = await render(pathname);
  const document = renderDocument(template, markup, pathname, pageMetadata(pathname), origin, routeStyles(manifest, moduleId, template));
  const html = await inlinePageStyles(document, readStylesheet);
  const destination = path.join(outputRoot, pathname === '/' ? 'index.html' : pathname.slice(1), ...(pathname === '/' ? [] : ['index.html']));
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.writeFile(destination, html);
}
await verifyPrerenderBuild(outputRoot, Object.keys(routes), pageMetadata, origin);
console.log(`Prerendered ${Object.keys(routes).length} public routes with their real React content.`);
