// Discover suites so new regression tests are included in CI and local runs.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const adminOnly = process.argv.includes('--admin');
const files = fs.readdirSync(__dirname).filter(name => name.endsWith('.test.cjs') && (!adminOnly || name.startsWith('admin-'))).sort();
fs.mkdirSync(path.join(__dirname, 'artifacts'), { recursive: true });
const result = spawnSync(process.execPath, ['--test', '--test-reporter=spec', '--test-reporter=junit', '--test-reporter-destination=stdout', `--test-reporter-destination=tests/artifacts/${adminOnly ? 'admin' : 'full'}-suite.xml`, ...files.map(name => `tests/${name}`)], { cwd: root, stdio: 'inherit' });
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
