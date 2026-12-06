// Light on objects (docs/art/LIGHTING.md §3, issue #502): moving things (projections, the chest, pickups, loose cubes,
// the hands) take the rooms' shade and torch light, with no shadows. Each view is shot with the Graphics switch
// "Light on objects" on and off. Recorded with its metadata (.claude/skills/sotano-recordings/SKILL.md) under
// .local/recordings/object-light/.
//
//   node scripts/object-light-captures.mjs [SEED] [FLOOR]
//
// Views: the Sanctuary's chest (floor 0), and the biggest room of FLOOR with its projections, seen from inside it.
// The camera is held still in the page (God mode on).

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

const server = await createServer({ root, logLevel: 'error', server: { port: 0, hmr: false } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const url = `${server.resolvedUrls.local[0]}?test&seed=${encodeURIComponent(SEED)}`;
const warm = await browser.newPage();
await warm.goto(url, { waitUntil: 'load', timeout: 300000 });
await warm.close();

const rec = await startRecording(browser, {
  feature: 'object-light', slug: 'objects-on-off', issue: 502,
  title: 'Light on objects: the chest and the projections in the torch light, on and off',
  description: `One seed: the Sanctuary's chest on floor 0 and the projections of the biggest room of floor ${FLOOR}, with the Graphics switch "Light on objects" on and off. Passes when every frame is taken with no shader error.`,
  url, seed: SEED, designDoc: 'docs/art/LIGHTING.md', viewport: { width: 960, height: 540 },
});
const page = rec.page;
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (/Shader Error|VALIDATE_STATUS false|Program Info Log/i.test(m.text())) errors.push(m.text().slice(0, 400)); });
let result = 'pass', failure = null;

/** Holds the camera at `from` (feet) looking at `to`. */
const hold = (from, to) => page.evaluate(({ from, to }) => {
  const g = window.S.game, p = g.player;
  p.invulnT = 1e9;
  window.__view?.clear();
  const tick = () => {
    p.body.x = from[0]; p.body.y = from[1]; p.body.z = from[2]; p.body.vx = p.body.vy = p.body.vz = 0;
    const dx = to[0] - from[0], dy = to[1] - (from[1] + 1.6), dz = to[2] - from[2];
    p.yaw = Math.atan2(-dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz));
  };
  tick();
  const id = setInterval(tick, 16);
  window.__view = { clear: () => clearInterval(id) };
}, { from, to });
const objects = on => page.evaluate(on => { const g = window.S.game; if (g.lightObject !== on) g.act('light-object'); }, on);

try {
  await page.waitForFunction(() => window.S?.game?.dressing && window.S.game.floors?.has(0), null, { timeout: 180000 });
  await page.locator('#play').first().click();
  await sleep(1000);
  if (await page.locator('#play-new').first().isVisible().catch(() => false)) await page.locator('#play-new').first().click();
  await sleep(2500);
  await page.addStyleTag({ content: 'body > :not(canvas#game) {visibility:hidden !important}' });

  // the Sanctuary: its chest under the pendant
  const gift = await page.evaluate(() => {
    const r = window.S.game.floors.get(0).rooms.find(r => r.template === 'roots-gift');
    return { id: r.id, x0: r.x0, y0: r.y0, z0: r.z0, w: r.w, d: r.d };
  });
  await hold([gift.x0 + 2.5, gift.y0 + 0.01, gift.z0 + gift.d - 1.5], [gift.x0 + gift.w / 2, gift.y0 + 0.5, gift.z0 + gift.d / 2]);
  await sleep(1800);
  rec.step('the Sanctuary, light on objects on');
  await objects(true); await sleep(700);
  await rec.shot('sanctuary-on');
  await objects(false); await sleep(700);
  await rec.shot('sanctuary-off');
  await objects(true);

  // a floor below: the biggest room with projections, from inside its doorway side
  const room = await page.evaluate(k => {
    const g = window.S.game;
    if (!g.floors.has(k)) g.carve(k);
    const r = [...g.floors.get(k).rooms].filter(r => r.enemies?.length && r.type !== 'boss').sort((a, b) => b.w * b.d - a.w * a.d)[0];
    return r && { id: r.id, x0: r.x0, y0: r.y0, z0: r.z0, w: r.w, d: r.d, enemies: r.enemies.length };
  }, FLOOR);
  if (!room) throw new Error(`floor ${FLOOR} has no room with projections`);
  rec.element(`floor-${FLOOR}`, `room ${room.id}, ${room.w} × ${room.d}, ${room.enemies} projections`);
  await hold([room.x0 + 1.5, room.y0 + 0.01, room.z0 + 1.5], [room.x0 + room.w / 2, room.y0 + 0.9, room.z0 + room.d / 2]);
  await sleep(9000);
  // aim at the nearest projection that has finished forming, 2.5 blocks from it
  const target = await page.evaluate(r => {
    const g = window.S.game, p = g.player.body;
    const near = g.enemies.list.filter(e => e.body && e.hp > 0 && e.body.x > r.x0 && e.body.x < r.x0 + r.w && e.body.z > r.z0 && e.body.z < r.z0 + r.d)
      .sort((a, b) => Math.hypot(a.body.x - p.x, a.body.z - p.z) - Math.hypot(b.body.x - p.x, b.body.z - p.z))[0];
    return near && { x: near.body.x, y: near.body.y, z: near.body.z, h: near.body.h ?? 1, n: g.enemies.list.length };
  }, room);
  if (!target) throw new Error('no projection in the room');
  rec.element('projections', `${target.n} on the floor; aimed at one at ${target.x.toFixed(1)}, ${target.z.toFixed(1)}`);
  await page.evaluate(t => { for (const e of window.S.game.enemies.list) { e.frozenT = 1e9; } }, target);
  const dx = target.x - (room.x0 + 1.5), dz = target.z - (room.z0 + 1.5), l = Math.hypot(dx, dz) || 1;
  await hold([target.x - dx / l * 2.5, room.y0 + 0.01, target.z - dz / l * 2.5], [target.x, target.y + target.h * 0.6, target.z]);
  await sleep(1200);
  rec.step(`floor ${FLOOR}: room ${room.id}, light on objects on`);
  await rec.shot(`f${FLOOR}-on`);
  await objects(false); await sleep(700);
  rec.step(`floor ${FLOOR}: room ${room.id}, light on objects off`);
  await rec.shot(`f${FLOOR}-off`);
  await objects(true);
  if (errors.length) throw new Error(errors.slice(0, 3).join(' | '));
} catch (e) {
  result = 'fail';
  failure = String(e?.stack ?? e);
} finally {
  await rec.finish({ result, failure, run: { floor: FLOOR, seed: SEED } }).catch(() => {});
  console.log(rec.dir, result, failure ?? '');
  await browser.close();
  await server.close();
}
