/**
 * tsc only emits .js files, so static assets the server reads at runtime
 * (e.g. the donation certificate template) must be copied into dist/ after the
 * TypeScript build. Runs cross-platform via Node's fs — no shell `cp` needed.
 */
const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '..', 'src', 'assets');
const outDir = path.join(__dirname, '..', 'dist', 'assets');

if (!fs.existsSync(srcDir)) {
  console.log('[copy-assets] No src/assets directory — nothing to copy.');
  process.exit(0);
}

fs.mkdirSync(outDir, { recursive: true });
fs.cpSync(srcDir, outDir, { recursive: true });

const copied = fs.readdirSync(outDir);
console.log(`[copy-assets] Copied ${copied.length} asset(s) to dist/assets: ${copied.join(', ')}`);
