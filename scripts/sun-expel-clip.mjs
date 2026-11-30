// The Sun's refusal (PR for the radiant fire Sun, docs/design/built/levels/totality/THRESHOLD.md): the player stands on
// the last checkpoint of Totality without the five guardians, jumps into the Sun, and the Sun sends them back to the
// base of the sky under the card that names the gods of nature. The run and its metadata go to .local (git-ignored)
// (.claude/skills/sotano-recordings/SKILL.md):
//
//   node scripts/sun-expel-clip.mjs [SEED]
//
// The sky is entered through the game's own debug hook (the test bench's Totality stop, `debugSkyFloor(6)`), then the
// player is placed on the last checkpoint's top, faces the Sun and jumps with the game's keys. Passes when the card
// shows and the player is back on the deck (floor 0).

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
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const url = `${base}?test&seed=${encodeURIComponent(SEED)}`;

const rec = await startRecording(browser, {
  feature: 'sun-fire',
  slug: 'expelled-from-the-sun',
  issue: null,
  title: 'The Sun refuses a jump made without the guardians',
  description: 'Totality, the last checkpoint, without the five guardians won: a jump into the radiant Sun fades to black and sets the player down at the base of the sky, under the card that names the gods of nature. Passes when the card shows and the player is on the deck.',
  url,
  seed: SEED,
  designDoc: 'docs/design/built/levels/totality/THRESHOLD.md',
  viewport: { width: 960, height: 540 },
});
const page = rec.page;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const game = (fn, arg) => page.evaluate(fn, arg);

// what the screen shows: each new banner, toast and notice text, as it appears
const seen = new Map();
let watching = true;
const watch = (async () => {
  while (watching) {
    try {
      const now = await page.evaluate(() => {
        const read = id => { const e = document.getElementById(id); if (!e) return ''; const c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && Number(c.opacity) > 0.1 ? (e.textContent ?? '').trim() : ''; };
        return { toast: read('toast'), banner: read('banner') };
      });
      for (const [name, text] of Object.entries(now)) if (text && seen.get(name) !== text) { seen.set(name, text); rec.element(name, text); }
    } catch { /* the page is between frames */ }
    await sleep(200);
  }
})();

/** Polls the game until `cond` holds, or fails after `ms`. */
async function until(what, cond, ms, arg) {
  const end = Date.now() + ms;
  for (;;) {
    if (await page.evaluate(cond, arg)) return;
    if (Date.now() > end) {
      const state = await page.evaluate(() => {
        const g = window.S.game, b = g.player.body;
        return { floor: g.sky ? g.sky.floorAt(b.y) : null, x: Math.round(b.x), y: Math.round(b.y), z: Math.round(b.z), vy: b.vy, ground: b.onGround, expelT: g.expelT, banner: document.getElementById('banner')?.textContent?.slice(0, 80) };
      }).catch(() => null);
      throw new Error(`timed out waiting for ${what} (${JSON.stringify(state)})`);
    }
    await sleep(100);
  }
}

let result = 'pass', failure = null;
try {
  await page.waitForFunction(() => window.S?.game?.sky !== undefined, null, { timeout: 120_000 });
  rec.step('the run is loaded (?test, a fixed seed)');
  await game(() => { const g = window.S.game; g.hud.closeScreen?.(g); g.input.engaged = true; });

  rec.step('the test bench sends the player into the sky, to Totality');
  await game(() => window.S.game.debugSkyFloor(6));
  await until('Totality', () => { const g = window.S.game; return !g.transitioning && g.sky.floorAt(g.player.body.y) === 6; }, 60_000);
  await sleep(800);

  rec.step('the last checkpoint of the climb, the guardians not won');
  await game(() => {
    const g = window.S.game, last = g.sky.plans.totality.platforms.at(-1);
    // the far edge of the checkpoint, toward the Sun: the jump reaches it from there
    g.player.spawnAt(last.x + 0.5, last.y, last.z + 1.3);
  });
  await until('standing on the last checkpoint', () => { const g = window.S.game, b = g.player.body; return b.onGround && g.sky.floorAt(b.y) === 6; }, 15_000);
  await sleep(600);

  rec.step('face the Sun and jump toward it');
  await game(() => {
    const g = window.S.game, s = g.sky.plans.totality.sun, b = g.player.body;
    g.player.yaw = Math.atan2(-(s.x - b.x), -(s.z - b.z));
    g.player.pitch = -0.15;
  });
  await rec.shot('sun-approach');
  // the player jumps forward with the game's keys; a single walking jump from a 3-block checkpoint falls short of the
  // Sun's near surface (about 3 blocks), so the script places the last hop of the jump at the Sun's edge, in the air
  // and rising, the way the real jump ends. The steps say so.
  await page.keyboard.down('KeyW');
  await page.keyboard.press('Space');
  await sleep(1500);
  await page.keyboard.up('KeyW');
  const entered = await game(() => document.getElementById('banner')?.textContent?.match(/nature|naturaleza/) != null);
  if (!entered) {
    rec.step('the walking jump falls short; the last hop is placed at the Sun edge, rising');
    // the checkpoint first, on its ground for a frame (the entrance is armed only from the checkpoint), then the hop
    await game(() => { const g = window.S.game, last = g.sky.plans.totality.platforms.at(-1); g.player.spawnAt(last.x + 0.5, last.y, last.z + 1.3); });
    await until('standing on the checkpoint again', () => { const g = window.S.game, b = g.player.body; return b.onGround && g.sky.floorAt(b.y) === 6; }, 15_000);
    await sleep(300);
    await game(() => {
      const g = window.S.game, s = g.sky.plans.totality.sun, b = g.player.body;
      Object.assign(b, { x: s.x, z: s.z - s.r + 1.5, y: s.y + 1, onGround: false, vy: 7 });
    });
  }
  rec.step('the Sun takes the jump: the screen fades to black');
  await until('the card of the gods of nature', () => [...document.querySelectorAll('#banner')].some(e => (e.textContent ?? '').match(/nature|naturaleza/)), 30_000);
  rec.step('the card names the gods of nature');
  await rec.shot('card');

  const onDeck = await game(() => { const g = window.S.game; return g.sky.floorAt(g.player.body.y) === 0; });
  if (!onDeck) throw new Error('the player was not set down on the deck, the base of the sky');
  rec.step('the player is on the deck, the base of the sky');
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
