import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const checkout = resolve(process.argv[2] ?? here);
const out = resolve(process.argv[3] ?? join(here, 'tests/fixtures/old-runs'));
const added = [];
const bring = file => {
  const to = join(checkout, file);
  if (existsSync(to)) return;
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(join(here, file), to);
  added.push(to);
};
bring('tests/record-run.spec.ts');
bring('tests/helpers/stub.ts');
const folder = mkdtempSync(join(checkout, '.record-'));
const config = join(folder, 'vitest.config.mjs');
writeFileSync(config, `export default {
  define: { APP_VERSION: '"record"', DEVLOG_BRANCH: '""', EGO_TEST_PREVIEW: 'false' },
  test: { environment: 'node', include: ['tests/record-run.spec.ts'] },
};
`);
const run = spawnSync(process.execPath, [join(checkout, 'node_modules/vitest/vitest.mjs'), 'run', '--root', checkout, '--config', config], {
  cwd: checkout, stdio: 'inherit', env: { ...process.env, RECORD_OUT: out },
});
rmSync(folder, { recursive: true, force: true });
for (const file of added) rmSync(file);
process.exit(run.status ?? 1);
