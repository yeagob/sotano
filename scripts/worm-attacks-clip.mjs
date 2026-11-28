// A clip of the wild worm's three patterns (issue #354, the owner's rules after PR #412), recorded with its metadata
// (.claude/skills/sotano-recordings/SKILL.md): the appearance after the time in the desert (the tremor, the cracks, the
// leap), the bite (the jaws snapping in front of the player), the cobra crush (the head rears, the marker tracks, locks
// and the head falls), and the burrow ambush (it sinks and tunnels, vanishes, and rises again near the player).
//
//   node scripts/worm-attacks-clip.mjs [SEED]
//
// God mode is off so the hurts show; the script refills the player's health after each blow (noted in the steps). The
// player's place and view are set by the script (a camera rig in the page), never by a new control.

import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SEED = process.argv[2] ?? 'TMMG-Q8HF';
const { chromium } = createRequire(import.meta.url)('playwright');

const server = await createServer({ root, logLevel: 'error', server: { port: 0 } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const url = `${server.resolvedUrls.local[0]}?test&seed=${encodeURIComponent(SEED)}`;

const rec = await startRecording(browser, {
  feature: 'worm-desert',
  slug: 'three-attack-patterns',
  issue: 354,
  title: 'The wild worm\'s three patterns: burrow ambush, bite and cobra crush',
  description: 'From the bench\'s Desert button: the time in the desert, the tremor, the cracks and the leap; the jaws snapping on the player in the bite window; the cobra rearing, its marker tracking and locking, and the crush; then the worm sinking into its tunnel, vanishing and rising again near the player. Passes when each pattern is seen and its blow lands.',
  url,
  seed: SEED,
  designDoc: 'docs/design/built/levels/worm-desert/WORM.md',
  viewport: { width: 960, height: 540 },
  marketing: true,
});
const page = rec.page;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const game = (fn, arg) => page.evaluate(fn, arg);

async function until(what, cond, ms) {
  const end = Date.now() + ms;
  for (;;) {
    if (await page.evaluate(cond)) return;
    if (Date.now() > end) {
      const s = await game(() => { const w = window.S.game.worm; return { state: w.state, walked: w.walked, upFor: w.upFor, window: w.window }; }).catch(() => null);
      throw new Error(`timed out waiting for ${what} (${JSON.stringify(s)})`);
    }
    await sleep(100);
  }
}

/** The rig: each frame it sets the player's place and view for a framing ('mouth', 'cobra', 'tunnel'), or nothing. */
async function rig(view) {
  await game(v => {
    window.__rig = v;
    if (window.__rigOn) return;
    window.__rigOn = true;
    const g = window.S.game;
    const tick = () => {
      requestAnimationFrame(tick);
      const w = g.worm, p = g.player, b = p.body, s = w?.segments?.[0];
      if (!window.__rig || !w) return;
      const look = (x, y, z) => { const dx = x - b.x, dy = y - (b.y + 1.6), dz = z - b.z; p.yaw = Math.atan2(-dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
      const ground = (x, z) => g.dw.terrain.surfaceY + g.dw.terrain.height(Math.floor(x), Math.floor(z)) + 1;
      if (window.__rig === 'mouth' && s) {
        // standing on the sand just in front of the face: the opening, the teeth, the snap
        const x = s.x + s.hx * 4.2, z = s.z + s.hz * 4.2;
        b.x = x; b.z = z; b.y = ground(x, z); b.vx = b.vz = 0;
        look(s.x + s.hx * 30, s.top - 9, s.z + s.hz * 30);
        p.yaw += Math.PI;
      } else if (window.__rig === 'cobra') {
        // keep near the worm on the sand, facing it: the head rears, the marker is under the player
        const h = w.head;
        if (w.state === 'cruise') { const x = h.x - Math.sin(w.clock * 0.2) * 18, z = h.z + 18; b.x = x; b.z = z; b.y = ground(x, z); }
        if (w.marker && w.state === 'crush') look(w.marker.x, w.marker.y, w.marker.z);
        else look(h.x, h.y, h.z);
      } else if (window.__rig === 'tunnel' && s) {
        // over the tail, looking back along the track it breaks
        const t = w.segments[w.segments.length - 1];
        p.flying = true;
        b.x = t.x - t.hx * 26; b.z = t.z - t.hz * 26; b.y = t.top + 16;
        look(t.x - t.hx * 4, t.top - 6, t.z - t.hz * 4);
      }
    };
    tick();
  }, view);
}

const seen = new Map();
let watching = true;
const watch = (async () => {
  while (watching) {
    try {
      const now = await page.evaluate(() => {
        const read = id => { const e = document.getElementById(id); if (!e) return ''; const c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && Number(c.opacity) > 0.1 ? (e.textContent ?? '').trim() : ''; };
        const w = window.S?.game?.worm;
        return { toast: read('toast'), banner: read('banner'), achievement: read('achievement'), worm: w ? w.state : '', marker: w?.marker ? (w.marker.locked ? 'marker locked' : 'marker tracking') : '' };
      });
      for (const [name, text] of Object.entries(now)) if (text && seen.get(name) !== text) { seen.set(name, text); rec.element(name, text); }
    } catch { /* between frames */ }
    await sleep(150);
  }
})();

/** Health dealt since the last call: refills it, so the clip goes on. */
async function takeHurt() {
  return game(() => { const g = window.S.game, lost = g.maxHp - g.player.hp; g.player.hp = g.maxHp; return lost; });
}

let result = 'pass', failure = null, run = null;
try {
  await page.waitForFunction(() => window.S?.game?.worm !== undefined, null, { timeout: 120_000 });
  rec.step('the run is loaded (?test, a fixed seed)');
  await game(() => { const g = window.S.game; g.hud.closeScreen?.(g); g.input.engaged = true; });
  rec.step('test bench: Secret zones > Desert (God mode off, so the hurts show)');
  await page.click('#testbench-tab');
  await page.locator('#testbench button', { hasText: /^(Desert|Desierto)$/ }).first().click();
  await page.click('#testbench header button');
  await game(() => { const g = window.S.game; g.input.engaged = true; g.hud.closeScreen?.(g); g.player.yaw = Math.PI; g.player.pitch = -0.1; });

  rec.step('waiting in the desert: the first appearance of the run needs 35 s there');
  await until('the tremor and the cracks', () => window.S.game.worm.state === 'telegraph', 60_000);
  const first = await game(() => window.S.game.worm.appearances);
  rec.step(`the tremor rolls and the sand cracks toward the leap point (appearance ${first})`);
  await game(() => { const g = window.S.game, w = g.worm, b = g.player.body; g.player.yaw = Math.atan2(-(w.emerge[0] - b.x), -(w.emerge[1] - b.z)); g.player.pitch = -0.2; });
  await sleep(2500);
  await rec.shot('cracks');
  await until('the leap', () => window.S.game.worm.state === 'breach', 20_000);
  rec.step('it leaps at the player');
  await sleep(900);
  await rec.shot('leap');
  await until('bite mode', () => window.S.game.worm.state === 'cruise', 20_000);
  await takeHurt();
  const win = await game(() => window.S.game.worm.window);
  rec.step(`pattern B: the bite window is ${win.toFixed(1)} s; the player stands in front of the mouth`);
  await rig('mouth');
  const snaps0 = await game(() => window.S.game.worm.snaps);
  await sleep(4500);
  await rec.shot('bite');
  const bite = await game(() => window.S.game.worm.snaps);
  const bitten = await takeHurt();
  rec.step(`the jaws snapped ${bite - snaps0} times; the player lost ${bitten} health points to the bites (refilled)`);
  if (bitten <= 0) throw new Error('no bite landed');

  rec.step('pattern C: the player steps back onto the sand beside it; at 12 s up it rears like a cobra');
  await rig('cobra');
  await until('the cobra rearing', () => ['rear', 'aim', 'crush'].includes(window.S.game.worm.state), 20_000);
  await until('the marker tracking', () => window.S.game.worm.state === 'aim' && !!window.S.game.worm.marker, 5_000);
  await sleep(500);
  await rec.shot('cobra-aim');
  await until('the marker locked', () => window.S.game.worm.state === 'crush', 5_000);
  rec.step('the marker locks and the head falls; the player stays in the zone');
  await sleep(700);
  await rec.shot('cobra-strike');
  await until('the crush', () => window.S.game.worm.state === 'recover', 5_000);
  const crushed = await takeHurt();
  rec.step(`the crush landed: ${crushed} health points (three hearts are 24; refilled)`);
  if (crushed <= 0) throw new Error('the crush did not land');

  rec.step('pattern A: the window closes and it sinks into its tunnel, breaking a track');
  await until('the sink', () => window.S.game.worm.state === 'dive', 60_000);
  await rig('tunnel');
  await sleep(4000);
  await rec.shot('tunnel');
  await until('it vanishes', () => window.S.game.worm.state === 'hidden', 60_000);
  rec.step('it is gone: no longer drawn or in the world');
  await rig(null);
  await game(() => { const g = window.S.game, p = g.player, b = p.body, m = g.dw.terrain; p.flying = false; const x = b.x + 15, z = b.z; b.x = x; b.z = z; b.y = m.surfaceY + m.height(Math.floor(x), Math.floor(z)) + 2; p.pitch = -0.1; });
  rec.step('the player waits in the desert: the next appearance needs 30 s there');
  await until('the second tremor', () => window.S.game.worm.state === 'telegraph', 60_000);
  rec.step('the tremor again, and the cracks near the player: it rises where they are');
  await game(() => { const g = window.S.game, w = g.worm, b = g.player.body; g.player.yaw = Math.atan2(-(w.emerge[0] - b.x), -(w.emerge[1] - b.z)); g.player.pitch = -0.2; });
  await until('the second leap', () => window.S.game.worm.state === 'breach', 20_000);
  await sleep(900);
  await rec.shot('second-leap');
  rec.step('it leaps at the player again');
  await sleep(2000);
  run = await game(() => {
    const w = window.S.game.worm;
    return { firstWaitS: 35, waitS: 30, appearances: w.appearances, biteWindowsS: w.windows.map(x => Math.round(x * 10) / 10), biteRhythmS: [1.5, 1.0], snaps: w.snaps, cobra: { aimS: 0.9, strikeS: 1.4, zoneRadius: 6, hearts: 3 } };
  });
} catch (e) {
  result = 'fail';
  failure = e instanceof Error ? e.message : String(e);
} finally {
  watching = false;
  await watch;
  const meta = await rec.finish({ result, failure, run });
  console.log(JSON.stringify({ dir: rec.relativeDir, result: meta.result, failure: meta.failure, seconds: meta.durationSeconds }));
  await browser.close();
  await server.close();
}
process.exit(result === 'pass' ? 0 : 1);
