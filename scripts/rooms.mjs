import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, '.local/rooms');
const args = process.argv.slice(2), words = args.filter(a => !a.startsWith('--')).flatMap(a => a.split(',')).filter(Boolean);
if (args.includes('--help')) {
  console.log('npm run rooms -- [floor…] [room id…] [--live] [--shots]\n  5 6          every room of floors 5 and 6\n  three-pots   one room, with its versions\n  --live       also the real game with projections, about 2 seconds a room\n  --shots      also two pictures of each room in .local/rooms/shots');
  process.exit(0);
}
const floors = words.filter(w => /^\d$/.test(w)), rooms = words.filter(w => !/^\d$/.test(w));
const run = (file, name) => {
  rmSync(join(out, name), { recursive: true, force: true });
  const r = spawnSync('npx', ['vitest', 'run', file, '-t', 'every room'], {
    cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, ROOM_FLOORS: floors.join(), ROOMS: rooms.join(), ROOM_REPORT: join(out, name), ROOM_LIVE: '1' },
  });
  const read = k => { const f = join(out, name, `floor-${k}.json`); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : []; };
  const list = [1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap(read);
  if (!list.length || r.status) console.log(list.some(q => q.fails.length) ? '' : r.stdout + r.stderr);
  return { list, failed: r.status !== 0 };
};

const played = run('tests/rooms-played.test.ts', 'played');
for (const r of played.list) {
  console.log(`${r.fails.length ? '✗' : '✓'} ${r.floor} ${r.id} · ${r.size} · ${r.crossing} · nooks ${r.nooks.join('; ') || 'none'} · up to ${r.highest} · ${r.faces} faces · nearest ${r.like} ${Math.round(r.share * 100)} %`);
  for (const f of r.fails) console.log(`    ✗ ${f}`);
  for (const n of r.notes) console.log(`    · ${n}`);
}
console.log(`\n${played.list.length} rooms and versions, ${played.list.filter(r => r.fails.length).length} with something to fix`);
let failed = played.failed;
if (args.includes('--live')) {
  const live = run('tests/rooms-live.test.ts', 'live');
  for (const r of live.list) {
    console.log(`${r.fails.length ? '✗' : '✓'} ${r.floor} ${r.id} · ${r.met} projections · open after ${r.cleared} s`);
    for (const f of r.fails) console.log(`    ✗ ${f}`);
    for (const n of r.notes) console.log(`    · ${n}`);
  }
  console.log(`\n${live.list.length} rooms and versions fought, ${live.list.filter(r => r.fails.length).length} with something to fix`);
  failed ||= live.failed;
}
if (args.includes('--shots')) failed = spawnSync('node', [join(root, 'scripts/rooms-shots.mjs'), ...words], { cwd: root, stdio: 'inherit' }).status !== 0 || failed;
process.exit(failed ? 1 : 0);
