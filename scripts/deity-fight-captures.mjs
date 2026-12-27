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

const stage = ({ animal, floor, dist }) => {
  const g = window.S.game, sky = g.sky, plan = sky.plans.floors.find(f => f.animal === animal);
  const e = sky.creatures.deities.find(d => d.def.animal === animal), b = e.actor.body, w = sky.set.world;
  const solid = (x, y, z) => w.solid(Math.floor(x), Math.floor(y), Math.floor(z));
  const near = sky.placeAt([Math.floor(b.x + dist), plan.seat.y, Math.floor(b.z)]);
  g.player.spawnAt(near[0] + 0.5, near[1], near[2] + 0.5);
  for (let i = 0; i < 90; i++) g.step();
  let best = null;
  for (let k = 0; k < 48; k++) for (const R of [dist, dist + 1, dist - 1, dist + 2]) {
    const a = k * Math.PI / 24, x = b.x + R * Math.sin(a), z = b.z + R * Math.cos(a);
    const p = sky.placeAt([Math.floor(x), Math.floor(b.y), Math.floor(z)]);
    if (sky.floorAt(p[1]) !== floor || Math.hypot(p[0] + 0.5 - x, p[2] + 0.5 - z) > 1.5) continue;
    let blocked = 0;
    for (let s = 0.05; s < 0.8; s += 0.03) for (const h of [0.4, 1.5, 2.6]) {
      if (solid(p[0] + 0.5 + (b.x - p[0] - 0.5) * s, p[1] + 1.6 + (b.y + h - p[1] - 1.6) * s, p[2] + 0.5 + (b.z - p[2] - 0.5) * s)) blocked++;
    }
    const score = blocked * 5 + Math.abs(p[1] - b.y) + Math.abs(R - dist) * 0.2;
    if (!best || score < best.score) best = { p, score, blocked };
  }
  if (!best) return { error: 'no place' };
  g.player.spawnAt(best.p[0] + 0.5, best.p[1], best.p[2] + 0.5);
  document.querySelectorAll('#overlay, #debug, #toast, #test-fps, #testbench-tab').forEach(el => { el.style.display = 'none'; });
  window.fight = {
    e, aim: true, cast: false, pin: true, shown: null, busy: '',
    look() {
      const c = e.actor.body, m = g.player.body, dx = c.x - m.x, dz = c.z - m.z;
      g.player.yaw = Math.atan2(-dx, -dz);
      g.player.pitch = Math.atan2(c.y + c.h / 2 - m.y - g.player.eyeHeight, Math.hypot(dx, dz));
    },
    step(n) {
      for (let i = 0; i < n; i++) {
        if (this.pin && e.actor.state === 'Watching') e.deity.wait = 50;
        if (this.aim) this.look();
        g.step();
      }
    },
  };
  const held = g.input.held.bind(g.input);
  g.input.held = a => (a === 'cast' ? window.fight.cast : held(a));
  window.fight.step(60);
  return { blocked: best.blocked, state: e.actor.state, dist: Math.hypot(b.x - g.player.body.x, b.z - g.player.body.z), up: b.y - g.player.body.y };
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
    const at = await page.evaluate(stage, { animal, floor: FLOOR[animal], dist: animal === 'horse' ? 9 : kind === 'attack' ? 9 : 4.5 });
    rec.step(`${scene} staged ${JSON.stringify(at)}`);
    console.log(scene, JSON.stringify(at));
    if (at.error) throw new Error(at.error);
    await page.waitForFunction(() => !window.S.game.sky.set.chunks.busy, null, { polling: 200 });
    if (kind === 'shield' || kind === 'positive') {
      await page.evaluate(k => {
        const g = window.S.game;
        if ((k === 'shield') !== (g.polarity === 'negative')) g.togglePolarity();
      }, kind);
    } else await page.evaluate(id => {
      const f = window.fight, d = f.e.deity, def = f.e.def.attacks.find(a => a.id === id);
      f.pin = false;
      f.waitFor = () => { d.wait = 0; };
      d.rest = d.rest ?? 0;
      const others = f.e.def.attacks;
      f.e.def.attacks = [{ ...def, from: 0, ready: def.ready }];
      if (d.def && d.def !== f.e.def) d.def = { ...d.def, attacks: f.e.def.attacks };
      d.wait = 0.4;
      f.others = others;
    }, id);
    const frames = kind === 'attack' ? 54 : 30, ticks = kind === 'attack' ? 6 : 3;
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
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', kind === 'attack' ? '10' : '10', '-i', join(tmp, '%03d.png'), '-vf', 'scale=640:-1', '-loop', '0', '-c:v', 'libwebp_anim', '-quality', '62', join(folder, `${kind}-${side}.webp`)]);
    const picks = kind === 'attack' ? [4, 12, 18, 24, 30, 42] : [2, 6, 8, 11, 16, 24];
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
