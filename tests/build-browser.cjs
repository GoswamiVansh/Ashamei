// Override ignored developer .env.local values: the fixture must use its own API.
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const client = path.resolve(__dirname, '../client');
const env = { ...process.env, VITE_API_URL: '/' };
for (const entry of ['typescript/bin/tsc', 'vite/bin/vite.js']) {
  const result = spawnSync(process.execPath, [path.join(client, 'node_modules', entry), ...(entry.includes('vite') ? ['build'] : [])], { cwd: client, env, stdio: 'inherit' });
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const prerender = spawnSync(process.execPath, [path.join(client, 'scripts', 'prerender.mjs')], { cwd: client, env, stdio: 'inherit' });
if (prerender.error) console.error(prerender.error.message);
if (prerender.status !== 0) process.exit(prerender.status ?? 1);
