import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

// Production build only. Run desktop and mobile sequentially to avoid CPU
// contention, retain full reports, and never alter Lighthouse's throttling.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index < 0 ? fallback : args[index + 1];
};
const url = new URL(option('--url', 'http://localhost:8080/'));
if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Use an HTTP(S) audit URL.');
const label = option('--label', 'current').replace(/[^a-z0-9_-]/gi, '-');
const modes = option('--mode', 'both') === 'both' ? ['desktop', 'mobile'] : [option('--mode', 'both')];
if (modes.some(mode => !['desktop', 'mobile'].includes(mode))) throw new Error('Mode must be desktop, mobile or both.');
const repeats = Number(option('--runs', '1'));
if (!Number.isInteger(repeats) || repeats < 1 || repeats > 5) throw new Error('Runs must be between 1 and 5.');
const directory = path.join(root, 'tests/artifacts/performance');
await fs.mkdir(directory, { recursive: true });
const results = [];
for (const mode of modes) {
  for (let run = 1; run <= repeats; run++) {
    const output = path.join(directory, `${label}-${mode}-${run}`);
    const cli = ['node_modules/lighthouse/cli/index.js', url.href, '--quiet', '--chrome-flags=--headless=new',
      '--output=json', '--output=html', `--output-path=${output}`];
    if (mode === 'desktop') cli.push('--preset=desktop');
    console.log(`Auditing ${mode}, run ${run}/${repeats}: ${url.href}`);
    await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, cli, { cwd: root, stdio: 'inherit', windowsHide: true });
      child.on('error', reject);
      child.on('exit', code => code === 0 ? resolve() : reject(new Error(`Lighthouse exited ${code}`)));
    });
    const report = JSON.parse(await fs.readFile(`${output}.report.json`, 'utf8'));
    if (report.runtimeError) throw new Error(`Audit failed: ${report.runtimeError.code}`);
    const result = { mode, run, lighthouseVersion: report.lighthouseVersion, fetchTime: report.fetchTime,
      url: report.finalDisplayedUrl, scores: Object.fromEntries(Object.entries(report.categories).map(([key, value]) => [key, Math.round(value.score * 100)])),
      metrics: Object.fromEntries(['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift', 'speed-index', 'total-byte-weight'].map(key => [key, report.audits[key]?.numericValue])),
      reports: { json: path.relative(root, `${output}.report.json`), html: path.relative(root, `${output}.report.html`) } };
    results.push(result);
    console.log(JSON.stringify(result));
  }
}
await fs.writeFile(path.join(directory, `${label}-summary.json`), JSON.stringify(results, null, 2));
