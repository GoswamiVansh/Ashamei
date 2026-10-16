#!/usr/bin/env node
// Resize the existing transparent brand artwork for browser tabs; keep its source.
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const sharp = require('sharp');

async function optimizeFavicon() {
  const publicDir = path.resolve(__dirname, '../client/public');
  const input = await fs.readFile(path.join(publicDir, 'ashamei-favicon.png'));
  const hash = crypto.createHash('sha256').update(input).update('favicon-64-contain-palette256-v1').digest('hex').slice(0, 12);
  const file = `favicon.${hash}.64.png`;
  await fs.mkdir(path.join(publicDir, 'optimized'), { recursive: true });
  const result = await sharp(input)
    .resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ palette: true, colours: 256, quality: 100, effort: 10 })
    .toFile(path.join(publicDir, 'optimized', file));
  console.log(`Favicon: ${input.length} bytes -> ${result.size} bytes; /optimized/${file}`);
  return `/optimized/${file}`;
}

module.exports = optimizeFavicon;
if (require.main === module) optimizeFavicon().catch(error => { console.error(error); process.exitCode = 1; });
