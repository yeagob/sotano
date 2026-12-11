// A check of the worm's taming (issue #648, docs/design/built/levels/worm-desert/WORM.md), recorded with its metadata
// (.claude/skills/sotano-recordings/SKILL.md): the cobra that opens the first surfacing, the calm shown as the colour of
// the worm's joints (no bar) while good intentions hit the head, Remember Breathing's beam from above, a swallowed blast
// counted on its own in the boss slot, the tame card, "it obeys you" while steering, the head's rise on each press of
// jump, and the step off with the crouch (C). The run goes to .local (git-ignored):
//
//   node scripts/worm-tame-colour-clip.mjs [SEED]
//
// Moves placed by the script are noted in the steps: the step onto the head (the climb is worm-ride-clip.mjs), the calm
// set near its end after real hits (2000 points of force by hand take minutes), the blast set off in the mouth, and
// Remember Breathing given by id.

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
  feature: 'worm-desert',
  slug: 'tame-colour-blasts-crouch',
  issue: 648,
  title: 'The worm\'s cobra opening, its calm colour, its blast count, the tame card, the rise and the crouch step off',
  description: 'From the test bench\'s Desert with God mode: the first surfacing opens with the cobra; on the head, good intentions and Remember Breathing from above turn its joints from cold to gold, with no bar; a swallowed blast shows as its own count in the boss slot and taming still works after it; the tame card; "it obeys you" (text, no bar) while steering; jump lifts the head (capped) and the crouch (C) steps off, standing. Passes when each of these is observed.',
  url,
  seed: SEED,
  designDoc: 'docs/design/built/levels/worm-desert/WORM.md',
  viewport: { width: 960, height: 540 },
});
const page = rec.page;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const game = (fn, arg) => page.evaluate(fn, arg);

const seen = new Map();
let watching = true;
const watch = (async () => {
  while (watching) {
    try {
      const now = await page.evaluate(() => {
        const read = id => { const e = document.getElementById(id); if (!e) return ''; const c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && Number(c.opacity) > 0.1 ? (e.textContent ?? '').trim() : ''; };
        return { toast: read('toast'), banner: read('banner'), boss: read('boss') };
      });
      for (const [name, text] of Object.entries(now)) if (text && seen.get(name) !== text) { seen.set(name, text); rec.element(name, text); }
    } catch { /* between frames */ }
    await sleep(200);
  }
})();

async function until(what, cond, ms, arg) {
  const end = Date.now() + ms;
  for (;;) {
    if (await page.evaluate(cond, arg)) return;
    if (Date.now() > end) {
      const state = await page.evaluate(() => { const w = window.S.game.worm; return { worm: w?.state, rider: w?.rider?.seg ?? null, warmth: w?.warmth, tamed: w?.tamed }; }).catch(() => null);
      throw new Error(`timed out waiting for ${what} (${JSON.stringify(state)})`);
    }
    await sleep(100);
  }
}
const seat = () => game(() => { const g = window.S.game, s = g.worm.segments[0]; g.player.spawnAt(s.x, s.top + 0.2, s.z); g.player.yaw = Math.atan2(-s.hx, -s.hz); });
const slot = () => game(() => { const e = document.getElementById('boss'), d = e.querySelector('div'); return { shown: !e.hidden, text: e.textContent.trim(), barShown: !e.hidden && getComputedStyle(d).display !== 'none' }; });
const joints = () => game(() => '#' + window.S.game.wormView.joints.color.getHexString().toUpperCase());
const headTop = () => game(() => '#' + window.S.game.wormView.headTop.color.getHexString().toUpperCase());
const OWN = '#' + (await import('node:fs')).readFileSync(join(root, 'src/content/palette.ts'), 'utf8').match(/'mat\.ashlar\.dark':\s*'#([0-9a-fA-F]{6})'/)[1].toUpperCase();

let result = 'pass', failure = null;
try {
  await page.waitForFunction(() => window.S?.game?.worm !== undefined, null, { timeout: 120_000 });
  rec.step('the run is loaded (?test, a fixed seed)');
  await game(() => { const g = window.S.game; g.hud.closeScreen?.(g); g.input.engaged = true; });
  rec.step('open the test bench, turn God mode on, press Secret zones > Desert');
  await page.click('#testbench-tab');
  await page.locator('#testbench button', { hasText: /God mode|Modo dios/ }).first().click();
  await page.locator('#testbench button', { hasText: /^(Desert|Desierto)( \(.+\))?$/ }).first().click();
  await page.click('#testbench header button');
  await game(() => { const g = window.S.game; g.input.engaged = true; g.hud.closeScreen?.(g); });
  await sleep(1500);
  await game(() => { const p = window.S.game.player; p.yaw = Math.PI; p.pitch = -0.05; });
  rec.step('stand on the deep sand north-west of the basin centre (placed by the script, away from the diamond castle) and wait there');
  await game(() => { const g = window.S.game, w = g.worm, x = w.cx - 45, z = w.cz - 45; g.player.spawnAt(x, g.dw.terrain.groundAt(x, z) + 1.2, z); });
  await sleep(1500);
  await game(() => { window.S.game.worm.walked = window.S.game.worm.waitNeeded - 3; });

  await until('the crack telegraph', () => window.S.game.worm.state === 'telegraph', 40_000);
  await game(() => { const g = window.S.game, w = g.worm, b = g.player.body; g.player.yaw = Math.atan2(-(w.emerge[0] - b.x), -(w.emerge[1] - b.z)); g.player.pitch = 0.25; });
  await until('the cobra rising', () => window.S.game.worm.state === 'rear', 30_000);
  rec.step(`the opening of the first surfacing: the head rises out of the sand like a cobra (opening ${await game(() => window.S.game.worm.opening)})`);
  await sleep(900);
  await rec.shot('cobra-rise');
  await until('the aim', () => window.S.game.worm.state === 'aim', 10_000);
  await rec.shot('cobra-aim');
  if ((await slot()).shown) throw new Error('the boss slot showed before any hit');
  if ((await joints()) !== OWN) throw new Error(`the joints are not their own colour before any hit: ${await joints()}`);
  await until('the swim', () => window.S.game.worm.state === 'cruise', 20_000);
  rec.step('the worm swims; wait while its body comes out of the cobra arch');
  await sleep(10_000);

  rec.step('onto the head (placed by the script)');
  await seat();
  await until('the rider on the head', () => window.S.game.worm.rider?.seg === 0, 10_000);
  if ((await slot()).shown) throw new Error('the boss slot showed with no hit yet');
  rec.step('fire good intentions down at the head');
  await game(() => { const g = window.S.game; g.player.pitch = -1.35; g.input.mouse.add(0); });
  await until('a first counted hit', () => window.S.game.worm.warmth > 0, 20_000);
  await sleep(2500);
  await game(() => window.S.game.input.mouse.delete(0));
  const early = await joints();
  if (early === OWN) throw new Error('the joints did not take the calm colour while hitting the head');
  if ((await slot()).barShown) throw new Error('a bar showed for the calm');
  rec.step(`the joints take the calm colour: ${early} (own ${OWN}), the head's top ${await headTop()}; no bar at the top`);
  if ((await headTop()) !== early) throw new Error('the head\'s top did not take the calm colour');
  await rec.shot('colour-early');

  rec.step('a bomb goes off in its mouth (placed by the script): the blast count shows on its own');
  await game(() => { const g = window.S.game, s = g.worm.segments[0]; g.wormBlast(s.x + s.hx * 4, s.top - 8, s.z + s.hz * 4); });
  await sleep(400);
  const blasts = await slot();
  rec.step(`the boss slot: ${blasts.text} (a bar: ${blasts.barShown}); blasts ${await game(() => window.S.game.worm.mouthBlasts)}, calm ${await game(() => window.S.game.worm.warmth)}`);
  if (!blasts.shown || !/1\/3/.test(blasts.text) || blasts.barShown) throw new Error('the swallowed blast is not shown as its own count');
  await rec.shot('blast-count');

  rec.step('the script sets the calm to 900 of 2000 (time), then Remember Breathing (given by id) breathes down at the head');
  await game(() => { const g = window.S.game; g.worm.warmth = 900; g.give('kiai'); g.hud.dismissBanner?.(); });
  await sleep(1200);
  await game(() => { const g = window.S.game; g.hud.dismissBanner?.(); g.input.engaged = true; });
  await game(() => {
    const w = window.S.game.worm, breath = w.breath.bind(w);
    window.__breaths = [];
    w.breath = (pts, pos, dmg) => { const r = breath(pts, pos, dmg); window.__breaths.push({ from: pts[0].y, top: w.segments[0]?.top, rider: w.rider?.seg ?? null, pos, dmg, r: r?.answer ?? null }); return r; };
  });
  rec.step(`the weapon: ${await game(() => window.S.game.weapon?.id ?? 'intent')}`);
  const before = await game(() => window.S.game.worm.warmth);
  if ((await game(() => window.S.game.worm.rider?.seg ?? -1)) !== 0) await seat();
  await game(() => { const g = window.S.game; g.player.pitch = -1.4; g.input.mouse.add(0); });
  await sleep(2600);
  await game(() => window.S.game.input.mouse.delete(0));
  await sleep(500);
  await rec.shot('bar-breath');
  await sleep(700);
  const after = await game(() => window.S.game.worm.warmth);
  rec.step(`Remember Breathing from above: ${before.toFixed(1)} -> ${after.toFixed(1)}; breaths ${JSON.stringify(await game(() => window.__breaths.slice(0, 3).concat([{ n: window.__breaths.length }])))}`);
  if (!(after > before)) throw new Error('Remember Breathing from above did not calm it');
  const mid = await joints();
  rec.step(`the joints now: ${mid} (early ${early})`);
  if (mid === early || mid === OWN) throw new Error('the calm colour did not move on');
  await rec.shot('colour-mid');

  rec.step('the script sets the calm to 1990, then one more breath tames it (after the swallowed blast)');
  await game(() => { window.S.game.worm.warmth = 1990; });
  if ((await game(() => window.S.game.worm.rider?.seg ?? -1)) !== 0) await seat();
  await game(() => { const g = window.S.game; g.player.pitch = -1.4; g.input.mouse.add(0); });
  await sleep(2600);
  await game(() => window.S.game.input.mouse.delete(0));
  await until('a tame worm', () => window.S.game.worm.tamed, 15_000);
  await sleep(500);
  await rec.shot('tamed-card');
  const card = await game(() => document.getElementById('banner')?.textContent?.trim() ?? '');
  rec.step(`the tame card: ${card}`);
  if (!/obeys|obedece/.test(card)) throw new Error('no clear tame message');
  await page.keyboard.press('Enter');
  await sleep(800);
  await game(() => { const g = window.S.game; g.hud.dismissBanner?.(); g.input.engaged = true; g.player.pitch = -0.15; });
  const full = await slot(), gold = await joints();
  rec.step(`steering: ${full.text} (a bar: ${full.barShown}); joints ${gold}`);
  if (!full.shown || !/obeys|obedece/.test(full.text) || full.barShown) throw new Error('the slot does not show the worm under control, as text');
  if (gold !== '#F2C14E') throw new Error('a tame worm\'s joints are not gold');
  await rec.shot('under-control');

  rec.step('press jump five times: the head rises a step each time, up to its cap');
  let lift = 0;
  for (let i = 0; i < 5; i++) { await page.keyboard.press('Space'); await sleep(120); lift = Math.max(lift, await game(() => window.S.game.worm.lift)); }
  await sleep(300);
  await rec.shot('rise');
  rec.step(`the highest lift: ${lift} blocks (cap 9); the rider is still seated: ${await game(() => window.S.game.worm.seated)}`);
  if (lift > 9 || !(await game(() => window.S.game.worm.seated))) throw new Error('the rise passed its cap or threw the rider off');
  await sleep(3500);
  rec.step('press the crouch (C): the rider steps off, standing');
  await page.keyboard.press('KeyC');
  await until('the dismount', () => window.S.game.worm.rewarded, 10_000);
  await sleep(1500);
  const stance = await game(() => ({ crouching: window.S.game.player.crouching, latch: window.S.game.input.held('crouch') }));
  rec.step(`after the step off: ${JSON.stringify(stance)}`);
  if (stance.crouching || stance.latch) throw new Error('the crouch spent on stepping off left the body crouched');
  await rec.shot('dismount');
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
