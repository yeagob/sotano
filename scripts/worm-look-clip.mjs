// A short clip of the deep desert's worm as it looks now (issue #354, owner review of PR #412), recorded with its
// metadata (.claude/skills/sotano-recordings/SKILL.md): the front of its copper head and the toothed mouth, its side
// with no flicker between plates, the track it burrows through the sand, and the mouth from the rider's place.
//
//   node scripts/worm-look-clip.mjs [SEED]
//
// The camera follows the worm: a small loop in the page sets the player's place and view every frame (the player flies,
// God mode on), so the views are framed, not played. The worm moves and burrows by itself.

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
  slug: 'head-mouth-burrow',
  issue: 354,
  title: 'The worm\'s copper head, its toothed mouth, its plates and its burrow',
  description: 'Frames the deep desert\'s worm after the owner\'s review of PR #412: the front of the copper head with its great toothed mouth, the side of the body with no flicker between plates, the sunken track it burrows through the sand, and the mouth seen from the rider\'s place. Passes when every view is framed and the track is measured below the sand\'s formula.',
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
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await sleep(100);
  }
}

/** Frames the camera every frame: `view` is 'front', 'side', 'track' or 'ride' (or null to stop). */
async function frame(view) {
  await game(v => {
    const g = window.S.game;
    window.__wormView = v;
    if (window.__wormLoop) return;
    window.__wormLoop = true;
    const tick = () => {
      requestAnimationFrame(tick);
      const w = g.worm, s = w?.segments?.[0], p = g.player;
      if (!window.__wormView || !s) return;
      const look = (x, y, z) => {
        const dx = x - p.body.x, dy = y - (p.body.y + 1.6), dz = z - p.body.z;
        p.yaw = Math.atan2(-dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      };
      const mid = s.top - 8, put = (x, y, z) => { p.body.x = x; p.body.y = y; p.body.z = z; p.body.vx = p.body.vy = p.body.vz = 0; };
      if (window.__wormView === 'front') { put(s.x + s.hx * 30, mid - 1, s.z + s.hz * 30); look(s.x + s.hx * 4.5, mid, s.z + s.hz * 4.5); }
      else if (window.__wormView === 'side') { const m = w.segments[4]; put(m.x - m.hz * 30, m.top + 4, m.z + m.hx * 30); look(m.x, m.top - 4, m.z); }
      else if (window.__wormView === 'track') { const t = w.segments[w.segments.length - 1]; put(t.x - t.hx * 28, t.top + 14, t.z - t.hz * 28); look(t.x - t.hx * 6, t.top - 8, t.z - t.hz * 6); }
      else if (window.__wormView === 'ride') { put(s.x + s.hx * 3.7, s.top + 0.2, s.z + s.hz * 3.7); look(s.x + s.hx * 5.4, s.top - 2.2, s.z + s.hz * 5.4); }
    };
    tick();
  }, view);
}

let result = 'pass', failure = null;
let watching = true;
const seen = new Map();
const watch = (async () => {
  while (watching) {
    try {
      const now = await page.evaluate(() => {
        const read = id => { const e = document.getElementById(id); if (!e) return ''; const c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && Number(c.opacity) > 0.1 ? (e.textContent ?? '').trim() : ''; };
        return { toast: read('toast'), banner: read('banner'), achievement: read('achievement') };
      });
      for (const [name, text] of Object.entries(now)) if (text && seen.get(name) !== text) { seen.set(name, text); rec.element(name, text); }
    } catch { /* between frames */ }
    await sleep(200);
  }
})();

try {
  await page.waitForFunction(() => window.S?.game?.worm !== undefined, null, { timeout: 120_000 });
  rec.step('the run is loaded (?test, a fixed seed)');
  await game(() => { const g = window.S.game; g.hud.closeScreen?.(g); g.input.engaged = true; });
  rec.step('test bench: God mode on, Secret zones > Desert');
  await page.click('#testbench-tab');
  await page.locator('#testbench button', { hasText: /God mode|Modo dios/ }).first().click();
  await page.locator('#testbench button', { hasText: /^(Desert|Desierto)$/ }).first().click();
  await page.click('#testbench header button');
  await game(() => { const g = window.S.game; g.input.engaged = true; g.hud.closeScreen?.(g); });
  await until('the worm swimming', () => window.S.game.worm.state === 'cruise', 60_000);
  rec.step('the worm leapt and swims; the camera now follows it (the player flies, framed by the script)');
  await game(() => { window.S.game.player.flying = true; });
  // let the body leave the leap's arch and the burrowing make a track
  await until('the back level', () => { const t = window.S.game.worm.segments.map(s => s.top); return Math.max(...t) - Math.min(...t) < 3.5; }, 40_000);

  rec.step('the front of the head: copper, a great square mouth with teeth all round it');
  await frame('front');
  await sleep(4000);
  await rec.shot('front');
  rec.step('the side of the body: plates and inset joints, nothing flickering');
  await frame('side');
  await sleep(4000);
  await rec.shot('side');
  rec.step('the track it burrows: the sand fell into the holes and settled lower');
  await frame('track');
  await sleep(4000);
  await rec.shot('track');
  const sunk = await game(() => {
    const g = window.S.game, m = g.dw.terrain, w = g.worm, t = w.segments[w.segments.length - 1];
    let n = 0, low = 0;
    for (let d = 4; d < 30; d += 2) {
      const x = Math.floor(t.x - t.hx * d), z = Math.floor(t.z - t.hz * d), formula = m.surfaceY + m.height(x, z);
      let y = formula + 4;
      while (y > formula - 20 && g.dw.get(x, y, z) === 0) y--;
      n++; if (y <= formula - 3) low++;
    }
    return { n, low };
  });
  rec.step(`measured behind the tail: ${sunk.low} of ${sunk.n} columns sunk 3 blocks or more below the sand's formula`);
  if (sunk.low === 0) throw new Error('no burrowed track behind the worm');
  rec.step('the mouth from the rider\'s place on the head');
  await frame('ride');
  await sleep(3500);
  await rec.shot('ride');
  await frame(null);
} catch (e) {
  result = 'fail';
  failure = e instanceof Error ? e.message : String(e);
} finally {
  watching = false;
  await watch;
  const meta = await rec.finish({ result, failure });
  console.log(JSON.stringify({ dir: rec.relativeDir, result: meta.result, failure: meta.failure, seconds: meta.durationSeconds }));
  await browser.close();
  await server.close();
}
process.exit(result === 'pass' ? 0 : 1);
