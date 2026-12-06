// Before and after captures of the room dressing (docs/art/DECISIONS.md §15, issue #502): one seed and one floor, a dry
// room with its wall lamp (unlit while its room has projections, lit once it is cleared) and a damp room with moss in its
// corners. Each view is shot with the dressing on (after) and off (before). Recorded with its metadata
// (.claude/skills/sotano-recordings/SKILL.md) under .local/recordings/room-dressing/.
//
//   node scripts/room-dressing-captures.mjs [SEED] [FLOOR]
//
// The page's own plan (render/dressing-plan.ts, read through the dev server) picks the rooms, so the captures show what
// the code decides. The camera is held still in the page (God mode on). The lit frame forces the lamp's room to cleared
// (a debug step, recorded in the run's steps): the clear itself is not played here.

import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SEED = process.argv[2] ?? '4EAAAZGP';
const FLOOR = Number(process.argv[3] ?? 1);
const { chromium } = createRequire(import.meta.url)('playwright');
const sleep = ms => new Promise(r => setTimeout(r, ms));

const server = await createServer({ root, logLevel: 'error', server: { port: 0 } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const url = `${server.resolvedUrls.local[0]}?test&seed=${encodeURIComponent(SEED)}`;

// the first load transforms the whole game for the dev server (slow); warm it once, so the recorded load is quick
const warm = await browser.newPage();
await warm.goto(url, { waitUntil: 'load', timeout: 300000 });
await warm.close();

const rec = await startRecording(browser, {
  feature: 'room-dressing',
  slug: 'lamps-before-after',
  issue: 502,
  title: 'Wall fire lamps, dirt and moss: a dry room and a damp room, before and after',
  description: 'One seed, one floor: a dry room with its wall lamp (dark while the room holds projections, lit once cleared) and a damp room with moss in its corners. Each is shot with the dressing off (before) and on (after). Passes when the page plan finds both kinds of room on the floor and every frame is taken.',
  url,
  seed: SEED,
  designDoc: 'docs/art/DECISIONS.md',
  viewport: { width: 960, height: 540 },
});
const page = rec.page;

let result = 'pass', failure = null;
const ready = async () => {
  await page.waitForFunction(() => window.S?.game?.dressing && window.S.game.floors?.has(0), null, { timeout: 180000 });
  await page.locator('#play').first().click();
  await sleep(1000);
  // a saved run in this browser asks whether a new run replaces it: the capture always starts a new run of its seed
  if (await page.locator('#play-new').first().isVisible().catch(() => false)) await page.locator('#play-new').first().click();
  await sleep(2500);
  // a floor below the roots loads on its own only when the player goes down; load it here for the capture
  await page.evaluate(k => { const g = window.S.game; if (!g.floors.has(k)) g.carve(k); }, FLOOR);
  await sleep(1500);
};
const plan = () => page.evaluate(async k => {
  const { planRoomDressing } = await import('/src/render/dressing-plan.ts');
  const g = window.S.game;
  const f = g.floors.get(k);
  if (!f) return [];
  return f.rooms.map(r => {
    const p = planRoomDressing(r, g.world);
    return {
      id: r.id, type: r.type, damp: p.damp, lamp: p.lamps[0] ?? null, lamps: p.lamps.length, moss: p.moss.length, dirt: p.dirt.length,
      cleared: !!g.roomState.get(r.id)?.cleared, x0: r.x0, y0: r.y0, z0: r.z0, w: r.w, d: r.d,
    };
  });
}, FLOOR);

/** The camera held still in the page: `from` and `to` are world points, God mode on, no movement. */
const hold = async (from, to) => {
  await page.evaluate(({ from, to }) => {
    const p = window.S.game.player;
    p.invulnT = 1e9;
    window.__roomView?.clear();
    const tick = () => {
      p.body.x = from[0]; p.body.y = from[1]; p.body.z = from[2];
      p.body.vx = p.body.vy = p.body.vz = 0;
      const dx = to[0] - from[0], dy = to[1] - (from[1] + 1.6), dz = to[2] - from[2];
      p.yaw = Math.atan2(-dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    };
    tick();
    const id = setInterval(tick, 16);
    window.__roomView = { clear: () => clearInterval(id) };
  }, { from, to });
  await sleep(900);
};

try {
  await ready();
  const rooms = await plan();
  const dry = rooms.find(r => r.lamp && r.cleared) ?? rooms.find(r => r.lamp);
  const damp = rooms.find(r => r.damp && r.moss > 0);
  rec.element('plan', `${rooms.length} rooms on floor ${FLOOR}; dry with a lamp: ${dry?.id ?? 'none'}; damp with moss: ${damp?.id ?? 'none'}`);
  if (!dry || !damp) throw new Error('the floor has no dry lamp room or no damp room with moss: pick another seed or floor');

  // the dry room: the lamp is on a wall, the camera stands 2.4 blocks in front and 2 to its side, looking at the flame
  const lamp = dry.lamp;
  const ix = lamp.side === 'x-' ? 1 : lamp.side === 'x+' ? -1 : 0;
  const iz = lamp.side === 'z-' ? 1 : lamp.side === 'z+' ? -1 : 0;
  const ox = lamp.side === 'x+' ? lamp.x + 1 : lamp.side === 'x-' ? lamp.x : lamp.x + 0.5;
  const oz = lamp.side === 'z+' ? lamp.z + 1 : lamp.side === 'z-' ? lamp.z : lamp.z + 0.5;
  const dryFrom = [ox + ix * 2.4 - iz * 2, dry.y0 + 0.01, oz + iz * 2.4 + ix * 2];
  const dryTo = [ox + ix * 0.3, lamp.y + 0.5, oz + iz * 0.3];
  await hold(dryFrom, dryTo);
  rec.step(`framed the lamp of room ${dry.id}`);
  if (!dry.cleared) {
    await sleep(400);
    await rec.shot('dry-unlit');
  }
  await page.evaluate(id => { window.S.game.roomState.get(id).cleared = true; }, dry.id);
  rec.step(`room ${dry.id} cleared (debug, for the lit frame)`);
  await sleep(1200);
  await rec.shot('dry-lit-after');
  await page.evaluate(() => window.S.game.dressing.dispose());
  await sleep(300);
  await rec.shot('dry-lit-before');

  // the damp room: from its middle towards one corner, where the moss lies
  await page.reload();
  await ready();
  const cx = damp.x0 + damp.w / 2, cz = damp.z0 + damp.d / 2;
  await hold([cx, damp.y0 + 0.01, cz], [damp.x0 + 0.5, damp.y0 + 0.05, damp.z0 + 0.5]);
  rec.step(`framed the moss corner of room ${damp.id}`);
  await rec.shot('damp-after');
  await page.evaluate(() => window.S.game.dressing.dispose());
  await sleep(300);
  await rec.shot('damp-before');
} catch (e) {
  result = 'fail';
  failure = String(e?.stack ?? e);
} finally {
  await rec.finish({ result, failure, run: { floor: FLOOR, seed: SEED } }).catch(() => {});
  await browser.close();
  await server.close();
}
