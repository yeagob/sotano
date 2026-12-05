// Clips of Irimi's dash feel (issue #306, DASH.md §4), recorded with their metadata
// (.claude/skills/sotano-recordings/SKILL.md): the speed streaks, the aura and the camera push on a dash forward, back,
// left and right, a dash through a block it breaks, and the two checks that the view returns to normal when the pause
// menu opens or the player dies mid-dash.
//
//   node scripts/irimi-feel-clip.mjs
//
// The sandbox's irimi-corridor scenario, widened to 15 x 13 so the side dashes run their full 4.5 blocks. The world is
// paused and stepped one fixed tick (1/60 s) per captured frame (sotano-promo §7: never real time under SwiftShader):
// Playwright's recordVideo keeps the raw run (video.webm, slower than the game, because each tick waits for its
// screenshot), and the frames are assembled at 60 fps into video.mp4, which plays at the game's own speed.
// The HUD's corner, counters, hotbar and toasts are hidden; the reticle, the hands, the pause menu and the death card stay.

import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)('playwright');
const DESIGN = 'docs/design/built/practices/DASH.md';
const FPS = 60;

const server = await createServer({ root, logLevel: 'error', server: { port: 0 } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const url = `${server.resolvedUrls.local[0]}?sandbox=irimi-corridor`;

let BASE = 75;
const ROWS = Array.from({ length: 13 }, () => '.'.repeat(15));

/** One clip: a recording, a frame folder, a stepped world; `body` drives it and returns the result. */
async function clip(opts, body) {
  const rec = await startRecording(browser, { feature: 'irimi-feel', issue: 306, url, designDoc: DESIGN, ...opts });
  const page = rec.page;
  const framesDir = join(rec.dir, 'frames');
  mkdirSync(framesDir, { recursive: true });
  const fovs = [];
  let n = 0;
  const ctx = {
    rec, page,
    game: (fn, arg) => page.evaluate(fn, arg),
    /** Steps the world `ticks` fixed ticks (or holds it, `hold`), one captured frame each. */
    async tick(ticks = 1, hold = false, dashDir = null) {
      for (let i = 0; i < ticks; i++) {
        const s = await page.evaluate(([h, d]) => {
          const g = window.S.game;
          // the gesture and its step in one call: a frame in between would end the input frame and drop it
          if (d) g.input.gesture('dash', d, 'keyboard');
          if (!h) window.S.sb.step(1);
          return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => {
            const list = g.particles.list;
            r({ fov: Math.round(g.camera.fov * 100) / 100, streaks: list.filter(p => p.len).length, aura: list.filter(p => !p.len && Math.abs(p.s - 0.07) < 1e-6).length, dashT: g.player.dashT });
          })));
        }, [hold, i === 0 ? dashDir : null]);
        fovs.push(s.fov);
        ctx.last = s;
        await page.screenshot({ path: join(framesDir, `f${String(n++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
      }
      return ctx.last;
    },
    /** A dash in `dir`, stepped to its end and through the push's settle; returns what was measured. */
    async dash(dir) {
      let peak = 0, streaks = 0, aura = 0;
      for (let i = 0; i < 24; i++) {
        const s = await ctx.tick(1, false, i === 0 ? dir : null);
        peak = Math.max(peak, s.fov); streaks = Math.max(streaks, s.streaks); aura = Math.max(aura, s.aura);
      }
      return { peak, streaks, aura, after: ctx.last.fov };
    },
    seconds: s => Math.round(s * FPS),
    fovs,
  };
  let result = 'fail', failure = null;
  try {
    await page.waitForFunction(() => window.S?.sb && window.S.game?.player, null, { timeout: 120_000 });
    await page.addStyleTag({ content: '#status,#corner,#hand,#toast,#banner,#achievement,#star,#fullscreen{display:none!important}' });
    await page.evaluate(rows => {
      const g = window.S.game;
      window.S.sb.load({ id: 'irimi-feel-clip', note: 'irimi-corridor widened', items: ['irimi'], rows, player: [7, 0, 6], god: true });
      g.simulateUnlocked = true; g.input.engaged = true;
      window.S.sb.pause(true);
      const p = g.player; p.yaw = -Math.PI / 2; p.pitch = -0.22;
      return g.fovNow;
    }, ROWS).then(f => { BASE = f; });
    rec.step('load irimi-corridor, widened to 15 x 13 (Irimi, God mode), world paused and stepped 1/60 s per frame, HUD corner and counters hidden');
    await new Promise(r => setTimeout(r, 1500));
    result = await body(ctx);
  } catch (e) {
    failure = e instanceof Error ? e.message : String(e);
  }
  const frames = n;
  // the frames at the game's own speed, H.264
  let mp4 = null;
  if (frames) {
    mp4 = join(rec.dir, 'video.mp4');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(framesDir, 'f%05d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]);
  }
  rmSync(framesDir, { recursive: true, force: true });
  const meta = await rec.finish({
    result: failure ? 'fail' : result, failure,
    run: { capture: `${frames} frames, one 1/60 s tick each; video.mp4 at ${FPS} fps = ${(frames / FPS).toFixed(1)} s of game time; video.webm is the raw recordVideo run (wall clock)`, fovBase: BASE, fovPerFrame: fovs },
  });
  if (mp4) {
    // the mp4 is written beside the run; add it to the metadata's files
    const { readFileSync, writeFileSync } = await import('node:fs');
    const f = join(rec.dir, 'metadata.json'), m = JSON.parse(readFileSync(f, 'utf8'));
    m.files.splice(1, 0, 'video.mp4');
    writeFileSync(f, JSON.stringify(m, null, 2) + '\n');
  }
  console.log(`${rec.relativeDir}: ${meta.result}${failure ? ' ' + failure : ''} · ${frames} frames · mp4 ${mp4 ? statSync(mp4).size : 0} bytes`);
  return meta;
}

const near = (a, b) => Math.abs(a - b) < 0.01;
const atBase = f => near(f, BASE);

// (a) and (b): four directions, then a dash through a block
await clip({
  slug: 'four-directions-and-block',
  title: 'Irimi: streaks, aura and camera push forward, back, left and right, then a dash through a block',
  description: 'Four dashes from the middle of a widened irimi-corridor, forward, back, left and right, each followed by a short pause; then a two-high, three-wide stone wall is placed ahead and a forward dash breaks the two blocks in its way and carries on. Passes when every dash widens the view (8 degrees forward, 4 to the sides), lays the aura, lays streaks only forward, returns the view to its base value, and the blocks in the way of the dash are gone with the player past them.',
}, async ({ rec, game, tick, dash, seconds }) => {
  const fails = [];
  await tick(seconds(1.5));
  for (const dir of ['forward', 'back', 'left', 'right']) {
    rec.step(`dash ${dir}`);
    const m = await dash(dir);
    rec.element('camera push', `fov ${BASE} -> ${m.peak} -> ${m.after}`);
    rec.element('aura', `${m.aura} aura motes alive at most`);
    rec.element('speed streaks', `${m.streaks} streaks alive at most`);
    const want = BASE + (dir === 'forward' ? 8 : 4);
    if (!(m.peak > BASE && m.peak <= want + 0.01)) fails.push(`${dir}: peak fov ${m.peak}`);
    if (!atBase(m.after)) fails.push(`${dir}: fov after ${m.after}`);
    if (!m.aura) fails.push(`${dir}: no aura`);
    if ((dir === 'forward') !== (m.streaks > 0)) fails.push(`${dir}: streaks ${m.streaks}`);
    rec.step('pause between dashes');
    await tick(seconds(3));
  }
  rec.step('place a two-high stone wall three blocks ahead (cols 10, rows 5 to 7, h 0 and 1)');
  const at = await game(() => window.S.sb.here());
  await game(([x, z]) => window.S.sb.box(x + 3, 0, z - 1, x + 3, 1, z + 1, 'stone'), [at[0], at[2]]);
  await tick(seconds(2));
  rec.step('dash forward into the wall');
  const before = await game(() => window.S.game.player.body.x);
  const m = await dash('forward');
  await tick(seconds(0.8));
  rec.step('the script turns the view round (1 s) to show the hole the dash punched');
  const turn = seconds(1);
  for (let i = 1; i <= turn; i++) {
    await game(k => { const p = window.S.game.player; p.yaw = -Math.PI / 2 + Math.PI * (0.5 - 0.5 * Math.cos(Math.PI * k)); }, i / turn);
    await tick();
  }
  await tick(seconds(2));
  const after = await game(([x, z]) => ({ px: window.S.game.player.body.x, hole: ![0, 1].some(h => { const g = window.S.game, r = g.floors.get(g.depth).rooms[0]; return g.solid(r.x0 + x + 3, r.y0 + h, r.z0 + z); }), sides: [-1, 1].every(dz => [0, 1].every(h => { const g = window.S.game, r = g.floors.get(g.depth).rooms[0]; return g.solid(r.x0 + x + 3, r.y0 + h, r.z0 + z + dz); })) }), [at[0], at[2]]);
  rec.element('block broken', after.hole ? `the two stone blocks in the dash's way are gone${after.sides ? '; the sides of the wall, off its way, stand' : ''}` : 'the wall in its way still stands');
  rec.element('camera push', `fov ${BASE} -> ${m.peak} -> ${m.after}`);
  if (!after.hole) fails.push('the wall in the way of the dash still stands');
  if (!(after.px - before > 4)) fails.push(`the dash covered only ${(after.px - before).toFixed(2)} blocks`);
  if (fails.length) throw new Error(fails.join('; '));
  return 'pass';
});

// the pause menu opened mid-dash, then closed
await clip({
  slug: 'pause-mid-dash',
  title: 'Irimi: the pause menu opened mid-dash returns the view to normal',
  description: 'A forward dash; four ticks in, the pause menu opens (the mouse is released), held for a second, then closed. Passes when the field of view is back at its base value on the first paused frame, stays there through the pause and after play resumes, and the dash then finishes its way.',
}, async ({ rec, game, tick, seconds, page }) => {
  const fails = [];
  await tick(seconds(0.8));
  rec.step('dash forward');
  await tick(1, false, 'forward');
  const mid = await tick(3);
  rec.element('camera push', `fov ${mid.fov} mid-dash`);
  if (!(mid.fov > BASE)) fails.push(`no push mid-dash (${mid.fov})`);
  rec.step('open the pause menu (release the mouse)');
  await game(() => { const g = window.S.game; g.simulateUnlocked = false; g.input.engaged = false; });
  const held = await tick(seconds(1.2), true);
  const menu = await page.evaluate(() => { const e = document.getElementById('overlay'); return e && getComputedStyle(e).display !== 'none' ? (e.innerText || '').trim().split('\n').slice(0, 3).join(' / ') : ''; });
  rec.element('pause menu', menu || '(no overlay shown)');
  rec.element('camera push', `fov ${held.fov} while paused`);
  if (!atBase(held.fov)) fails.push(`fov while paused ${held.fov}`);
  rec.step('close the pause menu (play again)');
  await game(() => { const g = window.S.game; g.simulateUnlocked = true; g.input.engaged = true; });
  let worst = BASE;
  for (let i = 0; i < seconds(1.2); i++) { const s = await tick(); worst = Math.max(worst, s.fov); }
  rec.element('camera push', `fov at most ${worst} after the pause`);
  if (!atBase(worst)) fails.push(`fov after the pause ${worst}`);
  if (fails.length) throw new Error(fails.join('; '));
  return 'pass';
});

// a death mid-dash
await clip({
  slug: 'death-mid-dash',
  title: 'Irimi: a death as the dash ends returns the view to normal',
  description: 'A forward dash; on the tick it ends, with the push at its peak, God mode is lifted and a lethal hit lands, so the death card shows. Passes when the field of view is back at its base value on the death screen and stays there.',
}, async ({ rec, game, tick, seconds, page }) => {
  const fails = [];
  await tick(seconds(0.8));
  rec.step('dash forward');
  let s = await tick(1, false, 'forward');
  while (s.dashT > 0) s = await tick();
  rec.element('camera push', `fov ${s.fov} as the dash ends`);
  if (!(s.fov > BASE)) fails.push(`no push as the dash ends (${s.fov})`);
  rec.step('lift God mode and land a lethal hit (the dash\'s invulnerability has ended)');
  const dead = await game(() => { const g = window.S.game, p = g.player; p.invulnT = 0; g.damagePlayer(999, 'item', 'lab', p.id); return p.dead; });
  if (!dead) fails.push('the player did not die');
  const held = await tick(seconds(2), true);
  const card = await page.evaluate(() => { const e = document.getElementById('death'); return e && getComputedStyle(e).display !== 'none' ? (e.innerText || '').trim().split('\n').slice(0, 2).join(' / ') : ''; });
  rec.element('death card', card || '(no death card shown)');
  rec.element('camera push', `fov ${held.fov} on the death screen`);
  if (!atBase(held.fov)) fails.push(`fov on the death screen ${held.fov}`);
  if (fails.length) throw new Error(fails.join('; '));
  return 'pass';
});

await browser.close();
await server.close();
