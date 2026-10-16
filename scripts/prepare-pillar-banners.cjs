// Convert the selected generated photos to responsive, locally served assets.
// Usage: node scripts/prepare-pillar-banners.cjs <source-map.json>
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

async function main() {
  const sources = JSON.parse(await fs.readFile(process.argv[2], 'utf8'));
  const destination = path.resolve(__dirname, '../client/public/pillar-banners');
  await fs.mkdir(destination, { recursive: true });
  for (const [name, source] of Object.entries(sources)) {
    if (!/^[a-z-]+$/.test(name)) throw new Error('Invalid banner name');
    for (const width of [640, 960, 1600, 2048]) {
      const output = path.join(destination, `${name}-${width}.webp`);
      await sharp(source).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 84, effort: 5 }).toFile(output);
    }
    console.log(`Prepared ${name} banner at 640, 960, 1600 and 2048 pixels`);
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
