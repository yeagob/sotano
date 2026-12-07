// The rooms' torch light on several floors (docs/art/LIGHTING.md §3, issue #502): for each floor, one room with torches,
// seen across from a corner, with the torch light on (held room, then cleared) and with the classic light. Recorded with
// its metadata (.claude/skills/sotano-recordings/SKILL.md) under .local/recordings/room-light/.
//
//   node scripts/room-light-captures.mjs [SEED] [FLOORS, comma separated]
//
// The page's own plan (render/dressing-plan.ts) picks the room. The camera is held still in the page (God mode on).
// Clearing a room for the lit frame is a debug step, recorded in the run's steps.

import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SEED = process.argv[2] ?? '4EAAAZGP';
const FLOORS = (process.argv[3] ?? '1,3,5,7,9').split(',').map(Number);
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
  feature: 'room-light', slug: 'floors', issue: 502,
  title: 'Torch light on several floors: held, cleared and classic',
  description: `One seed, floors ${FLOORS.join(', ')}: a room with torches seen from a corner, with the torch light while the room holds projections, once it is cleared, and the classic light. Passes when every floor has a room with torches and every frame is taken.`,
  url, seed: SEED, designDoc: 'docs/art/LIGHTING.md', viewport: { width: 960, height: 540 },
});
const page = rec.page;
let result = 'pass', failure = null;
const shots = [];

try {
  await page.waitForFunction(() => window.S?.game?.dressing && window.S.game.floors?.has(0), null, { timeout: 180000 });
  await page.locator('#play').first().click();
  await sleep(1000);
  if (await page.locator('#play-new').first().isVisible().catch(() => false)) await page.locator('#play-new').first().click();
  await sleep(2500);
  await page.addStyleTag({ content: 'body > :not(canvas#game) {visibility:hidden !important}' });
  for (const floor of FLOORS) {
    const room = await page.evaluate(async k => {
      const { planRoomDressing } = await import('/src/render/dressing-plan.ts');
      const g = window.S.game;
      if (!g.floors.has(k)) g.carve(k);
      const f = g.floors.get(k);
      // the biggest normal room with torches: the most to see
      const rooms = f.rooms.map(r => ({ r, p: planRoomDressing(r, g.world) })).filter(o => o.p.lamps.length && o.r.type !== 'boss')
        .sort((a, b) => b.r.w * b.r.d - a.r.w * a.r.d);
      const o = rooms[0];
      return o && { id: o.r.id, x0: o.r.x0, y0: o.r.y0, z0: o.r.z0, w: o.r.w, d: o.r.d, lamps: o.p.lamps.length };
    }, floor);
    if (!room) throw new Error(`floor ${floor} has no room with torches`);
    rec.element(`floor-${floor}`, `room ${room.id}, ${room.w} × ${room.d}, ${room.lamps} torches`);
    // from just inside one corner, across to the opposite one
    await page.evaluate(r => {
      const g = window.S.game, p = g.player;
      p.invulnT = 1e9;
      window.__view?.clear();
      const from = [r.x0 + 1.2, r.y0 + 0.01, r.z0 + 1.2], to = [r.x0 + r.w - 1, r.y0 + 1.2, r.z0 + r.d - 1];
      const tick = () => {
        p.body.x = from[0]; p.body.y = from[1]; p.body.z = from[2]; p.body.vx = p.body.vy = p.body.vz = 0;
        const dx = to[0] - from[0], dy = to[1] - (from[1] + 1.6), dz = to[2] - from[2];
        p.yaw = Math.atan2(-dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz));
        g.hands.scene.visible = false;
      };
      tick();
      const id = setInterval(tick, 16);
      window.__view = { clear: () => clearInterval(id) };
      g.roomState.get(r.id) && (g.roomState.get(r.id).cleared = false);
      if (g.roomLight) g.roomLight.enabled = true;
    }, room);
    await sleep(1500);
    rec.step(`floor ${floor}: room ${room.id} held`);
    shots.push(await rec.shot(`f${floor}-held`));
    await page.evaluate(id => { const st = window.S.game.roomState.get(id); if (st) st.cleared = true; }, room.id);
    await sleep(1400);
    rec.step(`floor ${floor}: room ${room.id} cleared (debug)`);
    shots.push(await rec.shot(`f${floor}-cleared`));
    await page.evaluate(() => { const g = window.S.game; if (g.roomLight) g.roomLight.enabled = false; });
    await sleep(600);
    shots.push(await rec.shot(`f${floor}-classic`));
  }
} catch (e) {
  result = 'fail';
  failure = String(e?.stack ?? e);
} finally {
  await rec.finish({ result, failure, run: { floors: FLOORS, seed: SEED } }).catch(() => {});
  console.log(rec.dir, result, failure ?? '');
  await browser.close();
  await server.close();
}
