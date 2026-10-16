#!/usr/bin/env node
// Cache only the exact, fixed Unsplash photos already used by the site.
// Explicit network step: node scripts/cache-source-images.cjs
// Existing files are kept; ordinary builds and image optimization are offline.
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const sharp = require('sharp');

const root = path.resolve(__dirname, '..');
const publicDir = path.join(root, 'client/public');
const sourceDir = path.join(publicDir, 'source-images');
const manifestFile = path.join(sourceDir, 'sources.json');
const referenceFiles = [
  'client/src/utils/data.ts',
  'client/src/pages/Home.tsx',
  'client/src/components/FoundationStory.tsx',
  'client/src/components/Blog/constants.tsx',
];

async function main() {
  await fs.mkdir(sourceDir, { recursive: true });
  let previous = { images: [] };
  try { previous = JSON.parse(await fs.readFile(manifestFile, 'utf8')); } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const references = new Map();
  for (const file of referenceFiles) {
    const source = await fs.readFile(path.join(root, file), 'utf8');
    for (const match of source.matchAll(/https:\/\/images\.unsplash\.com\/photo-[^'"\s)]+/g)) {
      const files = references.get(match[0]) || [];
      if (!files.includes(file)) files.push(file);
      references.set(match[0], files);
    }
  }

  const images = [];
  const failures = [];
  for (const [url, referencedBy] of [...references.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    try {
      const parsed = new URL(url);
      const key = crypto.createHash('sha256').update(url).digest('hex').slice(0, 12);
      const previousImage = previous.images.find(image => image.url === url);
      let source = previousImage?.source;
      let buffer;
      if (source) {
        try { buffer = await fs.readFile(path.join(publicDir, source)); } catch (error) {
          if (error.code !== 'ENOENT') throw error;
        }
      }
      if (!buffer) {
        const response = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: 'error', headers: { Accept: 'image/jpeg,image/webp;q=0.8' } });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const type = response.headers.get('content-type')?.split(';')[0];
        const extension = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/avif': 'avif', 'image/png': 'png' }[type];
        if (!extension) throw new Error(`Unexpected image type ${type}`);
        buffer = Buffer.from(await response.arrayBuffer());
        if (buffer.length > 10 * 1024 * 1024) throw new Error('Image exceeds 10 MiB download limit');
        await sharp(buffer).metadata();
        source = `source-images/${parsed.pathname.slice(1)}.${key}.${extension}`;
        await fs.writeFile(path.join(publicDir, source), buffer);
      }
      const metadata = await sharp(buffer).metadata();
      images.push({ url, source, provider: 'Unsplash', referencedBy, sha256: crypto.createHash('sha256').update(buffer).digest('hex'), bytes: buffer.length, width: metadata.width, height: metadata.height });
      console.log(`Cached ${parsed.pathname.slice(1)} (${Math.round(buffer.length / 1024)} KiB)`);
    } catch (error) {
      failures.push({ url, reason: error.message });
      console.error(`Unable to cache ${url}: ${error.message}`);
    }
  }
  await fs.writeFile(manifestFile, JSON.stringify({
    description: 'Source URLs and usage references for existing fixed site photographs. Photographs supplied by Unsplash; no photographer identity is inferred from the CDN URL. Cached originals are preserved for deterministic offline optimization.',
    images,
    failures,
  }, null, 2) + '\n');
  console.log(`Cached ${images.length} existing photographs; ${failures.length} failed.`);
  if (failures.length) process.exitCode = 1;
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
