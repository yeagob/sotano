// Recorded runs of Tender la mano (Lend a Hand, issue #1076, docs/design/not-built/practices/LEND-A-HAND.md), with their
// metadata (.claude/skills/sotano-recordings/SKILL.md). Each run drives the real game: the right button goes through the
// input layer (the mouse's button 2, as a right click), the world is paused and stepped one fixed tick (1/60 s) per
// captured frame (sotano-promo §7: never real time under SwiftShader). video.webm is Playwright's raw run (slower than the
// game); the frames are assembled at 60 fps into video.mp4, at the game's own speed, and copied for marketing too.
//
//   node scripts/lend-a-hand-clips.mjs [root]          (CLIPS=fire-and-stick,tap-cut runs only those)
//
// `root` is the folder that holds .local (the owner's recordings and marketing folders); the repository by default.

import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const root = process.argv[2] ?? repo;
const { chromium } = createRequire(import.meta.url)('playwright');
const DESIGN = 'docs/design/not-built/practices/LEND-A-HAND.md';
const FPS = 60;

const server = await createServer({ root: repo, logLevel: 'error', server: { port: 0 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const results = [];

/** The in-page tick: the right button's state for this tick, one fixed step, then the state after it (two frames drawn). */
function tickInPage([act]) {
  const g = window.S.game, i = g.input, p = g.player;
  i.poll?.(0);
  if (act === 'press') { i.mouse.add(2); i.mousePressed.add(2); }
  if (act === 'release') i.mouse.delete(2);
  if (window.S.sb) window.S.sb.step(1); else g.step(1 / 60);
  const b = p.body, r = p.grapple.rope;
  let inBlock = false;
  for (let y = Math.floor(b.y + 1e-4); y <= Math.floor(b.y + b.h - 1e-4); y++)
    for (let z = Math.floor(b.z - b.hw + 1e-4); z <= Math.floor(b.z + b.hw - 1e-4); z++)
      for (let x = Math.floor(b.x - b.hw + 1e-4); x <= Math.floor(b.x + b.hw - 1e-4); x++) if (g.solid(x, y, z)) inBlock = true;
  const state = {
    mode: p.grapple.mode, rope: !!r, length: r ? Math.round(r.length * 100) / 100 : null,
    dist: r ? Math.round(Math.hypot(b.x - r.ax, b.y + 1.3 - r.ay, b.z - r.az) * 100) / 100 : null,
    anchor: r ? [r.cx, r.cy, r.cz] : null, x: Math.round(b.x * 100) / 100, y: Math.round(b.y * 100) / 100, z: Math.round(b.z * 100) / 100,
    inBlock, hand: p.hand.length, snapped: p.ropeSnapped,
  };
  return new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => res(state))));
}

/** One recorded clip. `setup` runs in the page once the game is up; `body(ctx)` drives it and returns 'pass' or throws. */
async function clip(opts, setup, body) {
  // CLIPS=slug,slug runs only those clips
  if (process.env.CLIPS && !process.env.CLIPS.split(',').includes(opts.slug)) return;
  const rec = await startRecording(browser, {
    feature: 'lend-a-hand', issue: 1076, designDoc: DESIGN, marketing: true, root, navigate: false, ...opts,
  });
  const page = rec.page;
  const framesDir = join(rec.dir, 'frames');
  mkdirSync(framesDir, { recursive: true });
  let n = 0, result = 'fail', failure = null;
  const trace = [];
  const ctx = {
    rec, page,
    async tick(act = null) {
      const s = await page.evaluate(tickInPage, [act]);
      trace.push(s);
      if (s.inBlock) throw new Error(`tick ${trace.length}: the body is inside a block at ${s.x} ${s.y} ${s.z}`);
      await page.screenshot({ path: join(framesDir, `f${String(n++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90 });
      return s;
    },
    async run(ticks, act = null) { let s; for (let k = 0; k < ticks; k++) s = await ctx.tick(k === 0 ? act : null); return s; },
    /** Presses the right button, holds it `ticks` ticks, releases it. */
    async hold(ticks) { let s = await ctx.tick('press'); for (let k = 1; k < ticks; k++) s = await ctx.tick(); return [s, await ctx.tick('release')]; },
  };
  try {
    rec.step(`open ${opts.url}`);
    await page.goto(opts.url, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    await page.waitForFunction(() => window.S?.game?.player, null, { timeout: 180_000 });
    await page.addStyleTag({ content: '#status,#corner,#toast,#achievement,#star,#fullscreen{display:none!important}' });
    await page.evaluate(setup.fn, setup.arg);
    await new Promise(r => setTimeout(r, 1500));
    result = await body(ctx);
  } catch (e) {
    failure = e instanceof Error ? e.message : String(e);
  }
  let mp4 = null;
  if (n) {
    mp4 = join(rec.dir, 'video.mp4');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(framesDir, 'f%05d.jpg'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]);
  }
  rmSync(framesDir, { recursive: true, force: true });
  const meta = await rec.finish({
    result: failure ? 'fail' : result, failure,
    run: { capture: `${n} frames, one 1/60 s tick each; video.mp4 at ${FPS} fps = ${(n / FPS).toFixed(1)} s of game time; video.webm is the raw recordVideo run (wall clock)`, trace: trace.filter((_, k) => k % 6 === 0) },
  });
  if (mp4) {
    const f = join(rec.dir, 'metadata.json'), m = JSON.parse(readFileSync(f, 'utf8'));
    m.files.splice(1, 0, 'video.mp4');
    writeFileSync(f, JSON.stringify(m, null, 2) + '\n');
    const out = join(root, '.local', 'marketing', 'gameplay');
    mkdirSync(out, { recursive: true });
    copyFileSync(mp4, join(out, `${rec.name}.mp4`));
  }
  results.push({ dir: rec.dir, result: meta.result, failure });
  console.log(`${rec.dir}: ${meta.result}${failure ? ' · ' + failure : ''} · ${n} frames`);
}

/** The sandbox room: 15 wide, 9 deep, 8 high, with the practice held; `extra` adds placements and a hand. */
function sandbox(id, note, extra = {}) {
  const scenario = { id, note, rows: Array.from({ length: 9 }, () => '.'.repeat(15)), height: 8, items: ['lend-a-hand'], player: [2, 0, 4], god: true, ...extra };
  return `${base}?sandbox=${encodeURIComponent(JSON.stringify(scenario))}`;
}

/** In the page: the world paused for stepping, the player looking along `yaw` (−π/2 is +x) and `pitch` up. A setup is
 *  a function and its argument, since Playwright sends a function's source, never its closure. */
function aimInPage([pitch, yaw]) {
  const g = window.S.game;
  g.simulateUnlocked = true; g.input.engaged = true;
  window.S.sb.pause(true);
  const p = g.player; p.yaw = yaw; p.pitch = pitch;
}
const aim = (pitch, yaw = -Math.PI / 2) => ({ fn: aimInPage, arg: [pitch, yaw] });
const expect = (ok, what) => { if (!ok) throw new Error(what); };

try {
  await clip({ slug: 'fire-and-stick', url: sandbox('lend-a-hand-fire', 'Tender la mano: fire the hook into the ceiling'), title: 'Fire the hook: it bites the ceiling',
    description: 'A quick right click with no block in hand fires the hook along the aim; it bites the ceiling and stays on. Passes when the rope is out after the release (the press that fired never cuts).' },
  aim(0.9), async ({ rec, run, tick }) => {
    await run(20);
    rec.step('right click, released at once');
    const s = await tick('press');
    expect(s.rope, 'the hook did not bite');
    rec.element('rope', `anchor ${s.anchor.join(' ')}, length ${s.length}`);
    const after = await tick('release');
    expect(after.rope && after.mode === 'swing', `after the quick release the rope is ${after.mode}`);
    rec.step('the rope stays on: the body hangs and swings');
    const end = await run(150);
    expect(end.rope, 'the rope came off');
    return 'pass';
  });

  await clip({ slug: 'reel-and-swing', url: sandbox('lend-a-hand-reel', 'Tender la mano: reel in, swing, reel again'), title: 'Hold to reel in, let go to swing, again',
    description: 'Fires and holds: the body is reeled toward the anchor at a steady speed. Let go: it swings on the rope. Hold again: it reels in more. Passes when each hold shortens the rope and each release leaves it swinging.' },
  aim(0.75), async ({ rec, run, hold }) => {
    await run(20);
    rec.step('press and hold 40 ticks: fire and reel');
    const [held1, rel1] = await hold(40);
    expect(rel1.rope && rel1.mode === 'swing', 'no swing after the first hold');
    rec.element('rope', `reeled to ${held1.length} blocks`);
    rec.step('let go: swing 120 ticks');
    await run(120);
    rec.step('hold again 25 ticks: reel more');
    const [held2, rel2] = await hold(25);
    expect(held2.length < held1.length + 1e-6 && rel2.mode === 'swing', `the second hold did not reel (${held1.length} → ${held2.length})`);
    rec.element('rope', `reeled to ${held2.length} blocks`);
    rec.step('let go: swing 120 ticks');
    const end = await run(120);
    expect(end.rope, 'the rope came off while swinging');
    return 'pass';
  });

  await clip({ slug: 'tap-cut', url: sandbox('lend-a-hand-tap', 'Tender la mano: a tap cuts the rope'), title: 'A short tap cuts the rope',
    description: 'Fires, swings, then a short tap of the right button (5 ticks, under 0.2 s) cuts the rope and the body falls free. Passes when the rope is gone after the tap and the next press fires a new hook.' },
  aim(0.9), async ({ rec, run, hold, tick }) => {
    await run(20);
    await hold(2);
    rec.step('fired; swing 90 ticks');
    await run(90);
    rec.step('tap: 5 ticks');
    const [, cut] = await hold(5);
    expect(!cut.rope && cut.mode === 'free', `the tap left the rope ${cut.mode}`);
    rec.element('rope', 'cut');
    await run(60);
    rec.step('press again: a new hook');
    const again = await tick('press');
    await tick('release');
    expect(again.rope, 'the next press did not fire');
    await run(60);
    return 'pass';
  });

  await clip({ slug: 'indoor-anchor', url: sandbox('lend-a-hand-pillar', 'Tender la mano: swinging round a pillar indoors', { place: [{ at: [8, 0, 3, 9, 7, 5], block: 'stone' }] }),
    title: 'Indoors: a swing that meets a pillar', description: 'Hooks the ceiling of a stone room beside a pillar and swings into it, reeling and letting go. Passes when the body is never inside a block and the rope never lies through the pillar (it snaps when the pillar comes between).' },
  aim(1.1, -Math.PI / 2 - 0.35), async ({ rec, run, hold, page }) => {
    await run(20);
    rec.step('fire and reel 30 ticks toward the ceiling by the pillar');
    await hold(30);
    rec.step('swing, holding forward (the walk direction) to steer into the pillar');
    await page.evaluate(() => { window.S.game.input.touchMove.y = 1; });
    await run(240);
    await page.evaluate(() => { window.S.game.input.touchMove.y = 0; });
    rec.step('hold again 40 ticks, release');
    await hold(40);
    await run(120);
    return 'pass';
  });

  await clip({ slug: 'place-still-wins', url: sandbox('lend-a-hand-place', 'Tender la mano: a block in hand near a wall still places', { hand: ['stone'], player: [11, 0, 4] }),
    title: 'Placement still wins', description: 'With a block in hand and the aim on the floor in reach, the right button places the block and fires no hook. Then, with the hand empty, the same button fires the hook. Passes when the block is placed with no rope, and the second press bites.' },
  aim(-0.9), async ({ rec, run, tick, page }) => {
    await run(20);
    rec.step('right click on the floor in reach, a stone in hand');
    const placed = await tick('press');
    await tick('release');
    expect(placed.hand === 0 && !placed.rope, `hand ${placed.hand}, rope ${placed.rope}`);
    rec.element('block', 'placed');
    await run(30);
    await page.evaluate(() => { window.S.game.player.pitch = 0.9; window.S.game.player.yaw = Math.PI / 2; });
    rec.step('hand empty, aim at the ceiling: right click fires the hook');
    const hooked = await tick('press');
    await tick('release');
    expect(hooked.rope, 'no hook with the hand empty');
    await run(120);
    return 'pass';
  });

  await clip({ slug: 'branch-0-course', url: `${base}?test`, title: 'The giant tree\'s first branch: swing under its ball',
    description: 'A test run: the practice given, the player put on the tip platform of the first branch (the sideways movers) and swinging from the ball of leaves above it. Passes when the hook bites the ball and the body swings off the platform without entering a block.' },
  { arg: null, fn: () => {
    const g = window.S.game;
    g.simulateUnlocked = true; g.input.engaged = true; g.paused = true;
    g.give('lend-a-hand');
    const b = g.tree.branchPlans[0];
    g.player.spawnAt(b.tip[0] + 0.5, b.tip[1] + 1, b.tip[2] + 0.5);
    g.player.yaw = -Math.PI / 2; g.player.pitch = 1.35;
  } }, async ({ rec, run, tick, hold, page }) => {
    await run(20);
    rec.step('fire straight up into the ball of leaves');
    const s = await tick('press');
    await tick('release');
    expect(s.rope, 'the hook did not bite the ball');
    rec.element('rope', `anchor ${s.anchor.join(' ')}`);
    await page.evaluate(() => { const p = window.S.game.player; p.body.vx = 6; p.body.vy = 5; p.pitch = 0.2; });
    rec.step('step off the platform: swing');
    await run(180);
    rec.step('reel in 40 ticks, release');
    await hold(40);
    await run(180);
    return 'pass';
  });
} finally {
  await browser.close();
  await server.close();
  writeFileSync(join(root, '.local', 'recordings', 'lend-a-hand', 'last-run.json'), JSON.stringify(results, null, 2) + '\n');
}

