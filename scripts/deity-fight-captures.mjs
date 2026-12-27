import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const here = join(dirname(fileURLToPath(import.meta.url)), '..');
const [side, root, out, animal, ...scenes] = process.argv.slice(2);
if (!['before', 'after'].includes(side) || !animal) { console.error('deity-fight-captures: before|after <root> <out> <animal> [shield] [positive] [attack:<id>]'); process.exit(2); }
const { chromium } = createRequire(import.meta.url)('playwright');
const FLOOR = { panda: 1, koala: 2, elephant: 3, lion: 4, horse: 5 };
const folder = resolve(out, animal);
mkdirSync(folder, { recursive: true });

const stage = ({ animal, floor, kind, id }) => {
  const g = window.S.game, sky = g.sky;
  for (let f = 1; f < floor; f++) {
    const past = sky.creatures.deities.find(d => d.actor.side !== 'ally');
    past.deity.win();
    for (let n = 0; n < 60; n++) g.step();
    while (g.hud.bannerOpen) g.hud.confirmBanner();
  }
  const plan = sky.plans.floors.find(f => f.animal === animal);
  const e = sky.creatures.deities.find(d => d.def.animal === animal), b = e.actor.body, w = sky.set.world, d = e.deity;
  const solid = (x, y, z) => w.solid(Math.floor(x), Math.floor(y), Math.floor(z));
  let best = null;
  for (const place of plan.graph.places) {
    const p = sky.placeAt([place.x, place.y, place.z]), x = p[0] + 0.5, y = p[1], z = p[2] + 0.5;
    if (sky.floorAt(y) !== floor) continue;
    for (let k = 0; k < 8; k++) {
      const yaw = k * Math.PI / 4;
      let open = 0, ground = 0;
      for (const da of [-0.5, -0.25, 0, 0.25, 0.5]) for (const up of [0, 0.25, 0.5]) for (let s = 1; s <= 12; s++) {
        const a = yaw + da;
        if (solid(x - Math.sin(a) * s, y + 1.6 + up * s, z - Math.cos(a) * s)) break;
        open++;
      }
      for (let s = 1; s <= 10; s++) if (solid(x - Math.sin(yaw) * s, y - 0.5, z - Math.cos(yaw) * s)) ground++;
      const near = Math.hypot(x - plan.seat.x, z - plan.seat.z);
      const score = open + ground * 4 - near * 0.3;
      if (!best || score > best.score) best = { x, y, z, yaw, score };
    }
  }
  if (!best) return { error: 'no place' };
  const put = () => { g.player.spawnAt(best.x, best.y, best.z); g.player.yaw = best.yaw; g.player.pitch = 0.22; };
  put();
  document.querySelectorAll('#overlay, #debug, #toast, #test-fps, #testbench-tab').forEach(el => { el.style.display = 'none'; });
  const fight = window.fight = {
    e, aim: kind !== 'attack', tilt: 0.22, cast: false, pin: true, want: null,
    look() {
      const c = e.actor.body, m = g.player.body, dx = c.x - m.x, dz = c.z - m.z;
      g.player.yaw = Math.atan2(-dx, -dz);
      g.player.pitch = Math.atan2(c.y + c.h / 2 - m.y - g.player.eyeHeight, Math.hypot(dx, dz));
    },
    clear() {
      const c = e.actor.body, m = g.player.body, ey = m.y + 1.6;
      for (let s = 0.05; s < 0.85; s += 0.03) if (solid(m.x + (c.x - m.x) * s, ey + (c.y + 1.5 - ey) * s, m.z + (c.z - m.z) * s)) return false;
      return true;
    },
    step(n) {
      for (let i = 0; i < n; i++) {
        if (this.pin && d.core === 'Watching') d.restLeft = Math.max(d.restLeft, 1.5);
        if (this.pin && d.chaser) d.chaser.diveClock = 0;
        if (this.aim) this.look();
        else { g.player.yaw = best.yaw; g.player.pitch = this.tilt; }
        g.step();
      }
    },
  };
  const held = g.input.held.bind(g.input);
  g.input.held = a => (a === 'cast' ? fight.cast : held(a));
  let waited = 0, ready = false;
  for (; waited < 2400 && !ready; waited += 10) {
    fight.step(10);
    if (Math.hypot(g.player.body.x - best.x, g.player.body.z - best.z) > 3) put();
    const m = g.player.body, dist = Math.hypot(b.x - m.x, b.z - m.z), up = b.y - m.y;
    ready = waited > 300 && d.core === 'Watching' && (kind === 'attack' || !d.chaser && !e.def.hover || (dist > 3 && dist < 10 && Math.abs(up) < 6 && fight.clear()));
  }
  if (kind !== 'attack' && ready) {
    for (const m of sky.creatures.minions) if (m.floor === floor) m.actor.body.y -= 90;
    fight.step(1);
    sky.creatures.minions = [];
    put();
    const m = best, near = 4.8, tx = m.x - Math.sin(best.yaw) * near, tz = m.z - Math.cos(best.yaw) * near;
    if (d.chaser) {
      d.chaser.tick = () => {};
      d.chaser.hit = () => {};
      d.homePoint.x = tx;
      d.homePoint.z = tz;
      d.homePoint.y = m.y - (d.def.hover ?? 0) + 0.9;
    } else {
      const brain = window.horseBrain?.(e.actor);
      if (brain) { brain.shotReact = () => {}; brain.transitions = () => {}; brain.motion = null; }
      b.x = tx; b.z = tz; b.y = best.y;
    }
    fight.step(60);
    put();
    if (e.def.hover === null) { b.x = tx; b.z = tz; b.y = best.y; }
    fight.step(4);
  }
  if (kind === 'attack') {
    const choose = d.choose.bind(d), brain = window.horseBrain?.(e.actor);
    if (brain) {
      brain.offer = () => { brain.offered = id; return [window.horseAttacks.find(a => a.id === id)]; };
      b.x = best.x - Math.sin(best.yaw) * 9; b.z = best.z - Math.cos(best.yaw) * 9; b.y = best.y;
      brain.motion = null;
      brain.startle = () => {};
    }
    d.choose = () => { let a = null; for (let k = 0; k < 200; k++) { a = choose(); if (!a || a.id === id || brain) return a; } return a; };
    fight.pin = false;
    fight.run = () => { for (let i = 0; i < 900 && !(d.telegraphing && d.core === 'Attacking'); i++) { if (d.chaser) d.chaser.diveClock = 0; fight.step(1); } fight.look(); fight.tilt = g.player.pitch * 0.75; fight.step(1); };
  }
  return { ready, waited, at: [best.x, best.y, best.z], state: e.actor.state, dist: +Math.hypot(b.x - g.player.body.x, b.z - g.player.body.z).toFixed(1), up: +(b.y - g.player.body.y).toFixed(1) };
};

const server = await createServer({ root: resolve(root), configFile: join(resolve(root), 'vite.config.ts'), cacheDir: join(here, '.local', `vite-fight-${side}`), server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage', '--no-sandbox'] });
const rec = await startRecording(browser, {
  feature: 'deities-fight', slug: `${animal}-${side}`, issue: 1283, title: `${animal}: shield, positive hit and attack, ${side}`,
  description: `Stages the ${animal} in the real sky on a fixed seed and steps the world: a negative stream, a positive stream and one attack.`,
  url, designDoc: 'docs/design/built/sky/guardians/README.md', seed: 'SKYBARK7', viewport: { width: 960, height: 540 }, navigate: false,
});
const page = rec.page, errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.setDefaultTimeout(100000);
try {
  for (const scene of scenes) {
    const [kind, id] = scene.split(':');
    await page.goto(`${url}?seed=SKYBARK7&sky`);
    await page.waitForFunction(() => window.S?.game?.inSky, null, { polling: 200 });
    await page.evaluate(() => { window.S.game.simulateUnlocked = true; window.S.game.paused = true; });
    await page.evaluate(async () => { const m = await import('/src/sky/creatures/deities/horse.ts'); window.horseBrain = m.horseBrain; window.horseAttacks = m.HORSE_ATTACKS; });
    const at = await page.evaluate(stage, { animal, floor: FLOOR[animal], kind, id });
    rec.step(`${scene} staged ${JSON.stringify(at)}`);
    console.log(scene, JSON.stringify(at));
    if (at.error) throw new Error(at.error);
    await page.waitForFunction(() => !window.S.game.sky.set.chunks.busy, null, { polling: 200 });
    if (kind === 'shield' || kind === 'positive') {
      await page.evaluate(k => {
        const g = window.S.game;
        if ((k === 'shield') !== (g.polarity === 'negative')) g.togglePolarity();
      }, kind);
    } else await page.evaluate(() => window.fight.run());
    const frames = kind === 'attack' ? 36 : 30, ticks = kind === 'attack' ? 6 : 3;
    const tmp = join(here, '.local', 'fight', `${animal}-${kind}-${side}`);
    rmSync(tmp, { recursive: true, force: true });
    mkdirSync(tmp, { recursive: true });
    const files = [];
    for (let i = 0; i < frames; i++) {
      const png = await page.evaluate(({ ticks, cast }) => {
        const g = window.S.game;
        window.fight.cast = cast;
        window.fight.step(ticks);
        g.frame(0.0001);
        g.renderer.domElement.getContext('webgl2');
        const c = document.createElement('canvas');
        c.width = 960; c.height = 540;
        c.getContext('2d').drawImage(g.renderer.domElement, 0, 0, 960, 540);
        return c.toDataURL('image/png').split(',')[1];
      }, { ticks, cast: kind !== 'attack' && i >= 2 && i < 20 });
      const file = join(tmp, `${String(i).padStart(3, '0')}.png`);
      writeFileSync(file, Buffer.from(png, 'base64'));
      files.push(file);
    }
    rec.element(scene, await page.evaluate(() => `${window.fight.e.actor.state} hits ${window.fight.e.actor.hits}`));
    rec.step(`${scene} saved`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', kind === 'attack' ? '10' : '10', '-i', join(tmp, '%03d.png'), '-vf', 'scale=640:-1', '-loop', '0', '-c:v', 'libwebp_anim', '-quality', '62', join(folder, `${kind}-${side}.webp`)]);
    const picks = kind === 'attack' ? [0, 5, 10, 15, 22, 30] : [4, 7, 9, 12, 18, 24];
    const inputs = picks.flatMap(k => ['-i', files[k]]);
    const cells = picks.map((_, k) => `[${k}:v]scale=640:-1[c${k}]`).join(';');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', `${cells};${picks.map((_, k) => `[c${k}]`).join('')}xstack=inputs=6:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0`, '-frames:v', '1', '-quality', '80', join(folder, `${kind}-${side}-sheet.webp`)]);
  }
  console.log('page errors', errors.length, errors.slice(0, 3));
  console.log((await rec.finish({ result: errors.length ? 'fail' : 'pass', failure: errors[0] }))?.dir ?? rec.dir);
} catch (e) {
  console.error(e);
  await rec.finish({ result: 'fail', failure: String(e) });
  process.exitCode = 1;
}
await browser.close();
await server.close();
