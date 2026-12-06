// The family eyes' halo and the friends' light in dark rooms (docs/art/LIGHTING.md §5, §10; issue #502). Two dark rooms of
// one floor, each held from a corner by a still camera:
//   1. a projection that the room holds: its eyes with the halo off, then on (the halo is the faint cold glow of the eye);
//   2. a peaceful creature (a friend): its light with the practice light off, then on (the friend's warm light is slight).
// Recorded with its metadata (.claude/skills/sotano-recordings/SKILL.md) under .local/recordings/eye-glow/.
//
//   node scripts/eye-glow-captures.mjs [SEED] [FLOOR]
//
// The rooms are not cleared, so their torches stay unlit: the only light is the one under test. Spawning the two bodies
// and holding the camera are debug steps, recorded in the run's steps. Both are restored when the run ends.

import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SEED = process.argv[2] ?? '4EAAAZGP';
const FLOOR = Number(process.argv[3] ?? 3);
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
  feature: 'eye-glow', slug: 'dark-rooms', issue: 502,
  title: 'Projections are findable by their eyes; friends give a slight light',
  description: `Floor ${FLOOR}, seed ${SEED}: a projection in a dark room with its eyes' halo off and on, and a peaceful creature in a second dark room with the practice light off and on. Passes when both rooms are dark, the halo is visible on the projection's eyes and the friend's light is seen on the walls near it.`,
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

  const rooms = await page.evaluate(async k => {
    const g = window.S.game;
    if (!g.floors.has(k)) g.carve(k);
    const f = g.floors.get(k);
    const pick = f.rooms.filter(r => r.type !== 'boss').sort((a, b) => b.w * b.d - a.w * a.d).slice(0, 2);
    return pick.map(r => ({ id: r.id, x0: r.x0, y0: r.y0, z0: r.z0, w: r.w, d: r.d }));
  }, FLOOR);
  if (rooms.length < 2) throw new Error(`floor ${FLOOR} has fewer than two rooms`);
  const [proj, friend] = rooms;

  // the projection: a hostile one with a cold family eye, placed in the middle of its room
  const projEnemy = await page.evaluate(async ({ r, k }) => {
    const g = window.S.game;
    const { ENEMY_BY_ID } = await import('/src/content/enemies/index.ts');
    const { hasEyeGlow } = await import('/src/render/eye-glow.ts');
    const def = [...ENEMY_BY_ID.values()].find(d => d.kind !== 'boss' && (d.model ?? []).some(hasEyeGlow) && (d.minFloor ?? 0) <= k && k <= (d.maxFloor ?? 13));
    if (!def) return null;
    const x = r.x0 + r.w / 2, y = r.y0 + 1, z = r.z0 + r.d / 2;
    const e = g.spawnEnemy(def.id, g.rooms.get(r.id), 900, x, y, z);
    if (e) e.spawning = 0;
    return e ? { id: e.id, def: def.id, x, y, z } : null;
  }, { r: proj, k: FLOOR });
  if (!projEnemy) throw new Error('no projection with a cold eye for this floor');
  rec.element('projection', `${projEnemy.def} in room ${proj.id}`);

  // the friend: a peaceful creature (faction neutral, tag creature) in the second room
  const friendEnemy = await page.evaluate(async r => {
    const g = window.S.game;
    const { CREATURE_BY_ID } = await import('/src/content/creatures/index.ts');
    const def = [...CREATURE_BY_ID.values()].find(d => d.kind !== 'boss');
    if (!def) return null;
    // beside the left wall, in the camera's view, so its light (2.5 blocks) falls on the walls it stands by
    const x = r.x0 + 1.6, y = r.y0 + 1, z = r.z0 + r.d / 2;
    const e = g.enemies.spawn(def, g.actors.newId(), r.id, x, y, z, def.hp, def.speed, 0, new Set(['creature']));
    e.faction = 'neutral'; e.spawning = 0;
    g.actors.add(e);
    return { id: e.id, def: def.id, x, y, z };
  }, friend);
  if (!friendEnemy) throw new Error('no creature to show');
  rec.element('friend', `${friendEnemy.def} in room ${friend.id}`);
  rec.step(`projection ${projEnemy.def} and friend ${friendEnemy.def} placed, rooms not cleared (dark)`);
  await sleep(1500);

  // hold the camera from a corner of a room, looking across it at a body (the bodies are kept on their spots)
  const hold = (r, target, body, cam = null) => page.evaluate(({ r, target, body, cam }) => {
    const g = window.S.game, p = g.player;
    window.__hold?.stop?.();
    p.invulnT = 1e9;
    const from = cam ?? [r.x0 + 1.2, r.y0 + 0.01, r.z0 + 1.2];
    const to = [target.x, target.y + 0.9, target.z];
    const tick = () => {
      p.body.x = from[0]; p.body.y = from[1]; p.body.z = from[2]; p.body.vx = p.body.vy = p.body.vz = 0;
      const dx = to[0] - from[0], dy = to[1] - (from[1] + 1.6), dz = to[2] - from[2];
      p.yaw = Math.atan2(-dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      g.hands.scene.visible = false;
      const e = g.enemies.get(body.id);
      if (e) { e.body.x = body.x; e.body.y = body.y; e.body.z = body.z; e.body.vx = e.body.vy = e.body.vz = 0; }
    };
    tick();
    const id = setInterval(tick, 16);
    window.__hold = { stop: () => clearInterval(id) };
  }, { r, target, body, cam });

  // the halo's material is shared by every cold eye: its opacity is the switch
  const halo = (on) => page.evaluate(async on => {
    const { eyeGlowMaterial, EYE_GLOW_OPACITY } = await import('/src/render/eye-glow.ts');
    const { pal } = await import('/src/content/palette.ts');
    eyeGlowMaterial(pal('cold.white')).opacity = on ? EYE_GLOW_OPACITY : 0;
  }, on);

  // 1. the projection's room: the halo off, then on
  await hold(proj, projEnemy, projEnemy);
  await sleep(1400);
  await halo(false);
  await sleep(300);
  rec.step(`floor ${FLOOR}: projection room ${proj.id}, halo off`);
  shots.push(await rec.shot('projection-halo-off'));
  await halo(true);
  await sleep(400);
  rec.step(`floor ${FLOOR}: projection room ${proj.id}, halo on`);
  shots.push(await rec.shot('projection-halo-on'));

  // 2. the friend's room: the practice light (where friends' light is switched) off, then on
  // a few blocks off, from the room's near edge, so the friend's pool (2.5 blocks) lands on the walls in view
  await hold(friend, friendEnemy, friendEnemy, [friend.x0 + 6, friend.y0 + 0.01, friend.z0 + 1.2]);
  await sleep(1400);
  await page.evaluate(() => { window.S.game.lightPractice = false; });
  await sleep(400);
  rec.step(`floor ${FLOOR}: friend room ${friend.id}, practice light off`);
  shots.push(await rec.shot('friend-light-off'));
  await page.evaluate(() => { window.S.game.lightPractice = true; });
  await sleep(400);
  rec.step(`floor ${FLOOR}: friend room ${friend.id}, practice light on (the friend lights the walls)`);
  shots.push(await rec.shot('friend-light-on'));
} catch (e) {
  result = 'fail';
  failure = String(e?.stack ?? e);
} finally {
  await page.evaluate(() => {
    window.__hold?.stop?.();
    if (window.S?.game) window.S.game.lightPractice = true;
  }).catch(() => {});
  await rec.finish({ result, failure, run: { floor: FLOOR, seed: SEED } }).catch(() => {});
  console.log(rec.dir, result, failure ?? '');
  await browser.close();
  await server.close();
}
