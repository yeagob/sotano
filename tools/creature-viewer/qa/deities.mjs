import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { startRecording } from '../../../scripts/recording.mjs';

const NAMES = {
  panda: { toss: 'Lanza el bambú', press: 'Aplasta', sit: 'Se deja caer', yawn: 'Bostezo', shove: 'Empujón', thicket: 'Planta bambú', chew: 'Mastica despacio', peekaboo: 'Cucú', tumble: 'Voltereta', cradle: 'Abrazo', dive: 'Se lanza' },
  koala: { 'let-go': 'Suelta la rama', 'leaf-drop': 'Lluvia de hojas', 'scent-mark': 'Marca la rama', haze: 'Bruma de eucalipto', hug: 'Jaula de abrazo', joey: 'Salta la cría', bellow: 'Bramido', sigh: 'Suspiro', lullaby: 'Nana', 'hold-fast': 'Garras que cierran', dive: 'Se lanza', fade: 'Se desvanece' },
  elephant: { 'trunk-spray': 'Chorro de agua', 'trunk-swat': 'Trompazo', 'mud-wallow': 'Barro', 'dust-bath': 'Baño de polvo', 'memory-stone': 'Piedra', 'ear-fan': 'Abanico', 'low-rumble': 'Temblor', trumpet: 'Trompeta', 'heavy-water': 'Agua pesada', 'trunk-lift': 'Te levanta', dive: 'Se lanza' },
  lion: { roar: 'Rugido', crosswind: 'Viento cruzado', 'long-grass': 'Hierba alta', pounce: 'Salto', scrape: 'Zarpazo al suelo', 'dusk-call': 'Llamada', 'mane-flare': 'Melena al sol', 'noon-sun': 'Bostezo de mediodía', 'scruff-hold': 'Te agarra', dive: 'Se lanza' },
  horse: { stamp: 'Pisotón', gust: 'Coletazo', send: 'Llama a la manada', dust: 'Se revuelca', snort: 'Resoplido', leap: 'Gran salto', shake: 'Sacude la crin', gallop: 'Galope', wave: 'Relincho', panic: 'Estampida', snaking: 'Te rodea' },
};
const RESTS = { panda: ['Napping', 'Siesta'], koala: ['Asleep', 'Dormido'], elephant: ['Listening', 'Escucha'], lion: ['Basking', 'Al sol'], horse: ['Grazing', 'Pasta'] };

const [id, mode = 'viewer'] = process.argv.slice(2);
if (!NAMES[id] || !['viewer', 'game'].includes(mode)) throw Error('Usage: node tools/creature-viewer/qa/deities.mjs <id> [viewer|game]');
const viewer = mode === 'viewer', seed = 'S2AA-AABL';
const server = await createServer({ cacheDir: '.local/vite-deities' + (viewer ? '' : '-game'), server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0] + (viewer ? 'tools/creature-viewer/deities.html' : '?test&lang=es&seed=' + seed);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'] });
const rec = await startRecording(browser, {
  feature: 'deities-01l', slug: id + '-' + mode, issue: 1283, title: id + ' · ' + mode,
  description: 'The deity before and after, six views, faces, one warning per attack, and its own sanctuary in the real game.',
  designDoc: 'docs/design/built/sky/guardians/README.md', url, seed: viewer ? null : seed, navigate: false, viewport: viewer ? { width: 960, height: 640 } : { width: 1440, height: 960 },
});
const p = rec.page, errors = [];
p.setDefaultTimeout(110000);
p.on('pageerror', e => errors.push(e.message));
p.on('console', m => { if (/shader error|VALIDATE_STATUS false|frame\] failed/i.test(m.text())) errors.push(m.text()); });
const proof = rec.dir + '/proof/', out = 'docs/art/light-01l/deities/' + id + '/';
mkdirSync(proof, { recursive: true });
mkdirSync(out, { recursive: true });
const sheet = (name, list, columns) => execFileSync('montage', [...list.flatMap(([label, file]) => ['-label', label, proof + file]),
  '-tile', columns + 'x', '-geometry', '+4+4', '-background', '#0a0a13', '-fill', '#ded9ee', '-pointsize', '18', '-quality', '86', out + name]);

async function turntable() {
  await p.goto(url);
  await p.waitForFunction(() => window.deity);
  let clock = 0, n = 0;
  const shot = async options => {
    clock += 43;
    const { data, stats } = await p.evaluate(o => { const stats = window.deity.draw(o); return { stats, data: window.deity.canvas.toDataURL() }; }, { id, t: clock + 1.5, w: 420, h: 440, dist: 10, aim: 1.75, ratio: 0.5, ...options });
    const file = 's' + n++ + '.png';
    writeFileSync(proof + file, Buffer.from(data.split(',')[1], 'base64'));
    return { file, stats };
  };
  const q = Math.PI / 2, view = { yaw: -0.5, pitch: 0.12, w: 640, h: 660, dist: 8.8 };
  const before = await shot({ before: true, ...view }), after = await shot(view);
  const front = { w: 640, h: 660, dist: 8.8 };
  sheet('before-after.webp', [['Antes', before.file], ['Después', after.file], ['Antes, de frente', (await shot({ before: true, ...front })).file], ['Después, de frente', (await shot(front)).file]], 2);
  const faces = [['Frente', 0, 0], ['Espalda', 2 * q, 0], ['Izquierda', q, 0], ['Derecha', -q, 0], ['Arriba', 0, q - 0.001], ['Abajo', 0, 0.001 - q]];
  const views = [];
  for (const [label, yaw, pitch] of faces) views.push([label, (await shot({ yaw, pitch })).file]);
  sheet('six-views.webp', views, 3);
  const [rest, restLabel] = RESTS[id];
  const looks = [];
  for (const [label, o] of [['Neutra', {}], ['Parpadea', { t: 43 * 200 + 4.2 }], ['Vigila de cerca', { ratio: 1 }], ['Sonrisa (intención positiva)', { smile: 1 }], ['Tranquila (escudo)', { block: 1, fromX: 1 }], ['Descansa', { state: 'Recovering' }], [restLabel, { state: rest }], ['Aliada', { state: 'Won', ratio: 1 }]]) {
    looks.push([label, (await shot({ dist: 7.6, aim: 1.9, ...o })).file]);
  }
  sheet('expressions.webp', looks, 4);
  const warnings = [], attacks = [];
  for (const [warning, label] of Object.entries(NAMES[id])) {
    const o = { warning, warn: 1, w: 320, h: 330, dist: 11.5, aim: 1.85 };
    warnings.push([label, (await shot(o)).file], [label + ', de lado', (await shot({ ...o, yaw: 1.2 })).file]);
    attacks.push([label, (await shot({ ...o, strike: 0.6 })).file]);
  }
  sheet('warnings.webp', warnings, 6);
  sheet('strikes.webp', attacks, 4);
  const far = [];
  for (const warning of Object.keys(NAMES[id])) far.push([NAMES[id][warning], (await shot({ warning, warn: 1, w: 200, h: 170, dist: 15, fov: 16, aim: 1.7 })).file]);
  sheet('distance.webp', far, 6);
  const frames = await p.evaluate(async ({ id, moves, rest }) => {
    const out = [], fps = 12;
    let t = 1000;
    const draw = o => { t += 1 / fps; window.deity.draw({ id, w: 320, h: 330, dist: 10.5, aim: 1.8, yaw: -0.3, pitch: 0.08, ratio: 0.5, t, ...o }); out.push(window.deity.canvas.toDataURL('image/webp', 0.9)); };
    for (let i = 0; i < 2 * fps; i++) draw({});
    for (let i = 0; i < 1.6 * fps; i++) draw({ smile: Math.max(0, 1 - i / fps / 1.2) });
    for (let i = 0; i < 1.2 * fps; i++) draw({ block: Math.max(0, 1 - i / fps / 0.9), fromX: 1 });
    for (const warning of moves) {
      for (let i = 0; i < 1.4 * fps; i++) draw({ warning, warn: Math.min(1, i / fps / 1.1) });
      for (let i = 0; i < 0.5 * fps; i++) draw({ warning, warn: 1, strike: Math.max(0.01, 1 - i / fps / 0.5) });
      for (let i = 0; i < 0.4 * fps; i++) draw({});
    }
    for (let i = 0; i < 1.5 * fps; i++) draw({ state: rest });
    return out;
  }, { id, moves: Object.keys(NAMES[id]), rest });
  frames.forEach((data, i) => writeFileSync(proof + 'f' + String(i).padStart(4, '0') + '.webp', Buffer.from(data.split(',')[1], 'base64')));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '12', '-i', proof + 'f%04d.webp', '-c:v', 'libwebp_anim', '-quality', '45', '-loop', '0', out + 'motion.webp']);
  return { before: before.stats, after: after.stats };
}

async function play() {
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.S?.game?.floors.has(0));
  await p.locator('#play').first().click();
  await p.evaluate(() => window.S.game.debugSky());
  await p.waitForFunction(() => window.S.game.realm === 'sky' && !window.S.game.gate.busy);
  await p.addStyleTag({ content: 'body *:not(canvas):not(:has(canvas)),#corner{visibility:hidden!important}#boss,#corner{display:none!important}' });
  const spot = await p.evaluate(async id => {
    const { buildModel } = await import('/src/entities/enemies.ts');
    const { DEITIES_BEFORE } = await import('/tools/creature-viewer/deities-entries.ts');
    const g = window.S.game, r = g.sky, c = r.creatures;
    for (let i = 0; i < 5 && r.plans.floors[i]?.animal !== id; i++) c.deityOf(r.plans.floors[i].animal).win();
    const floor = r.plans.floors.findIndex(f => f.animal === id);
    if (floor < 0) throw Error('No sanctuary for ' + id);
    const d = c.deityOf(id), b = d.actor.body, w = r.set.world;
    c.update(0.016, floor + 1);
    const s = r.plans.floors[floor].seat;
    b.x = s.x + 0.5; b.y = s.y + (d.def.hover ?? 0); b.z = s.z + 0.5;
    const clear = (x, y, z) => { let hit = 0; const nx = (z - b.z), nz = (b.x - x), n = Math.hypot(nx, nz); for (const h of [0.1, 1.2, 2.3, 3.4]) for (const s of [-2, -1.2, 0, 1.2, 2]) for (let k = 0; k < 40; k++) { const u = k / 40, tx = b.x + nx / n * s, tz = b.z + nz / n * s; if (w.solid(Math.floor(x + (tx - x) * u), Math.floor(y + (b.y + h - y) * u), Math.floor(z + (tz - z) * u))) hit++; } return hit; };
    const home = { x: b.x, y: b.y, z: b.z }, solid = (x, y, z) => w.solid(Math.floor(x), Math.floor(y), Math.floor(z));
    const find = () => { let best = null;
    for (const dist of [8.5, 7.5, 6.5]) for (const dy of [1.2, 0.4, 2.2, 3.2]) for (let k = 0; k < 48; k++) {
      const a = k / 48 * 2 * Math.PI, x = b.x + Math.sin(a) * dist, z = b.z + Math.cos(a) * dist, y = b.y + dy;
      const free = !w.solid(Math.floor(x), Math.floor(y), Math.floor(z)) && !w.solid(Math.floor(x), Math.floor(y + 1.6), Math.floor(z));
      const cost = clear(x, y + 1.6, z) + (free ? 0 : 99) + Math.abs(dy - 1.2);
      if (!best || cost < best.cost) best = { x, y, z, a, cost };
    }
    return best; };
    let best = find();
    const spots = [];
    for (let dx = -9; dx <= 9; dx++) for (let dz = -9; dz <= 9; dz++) for (let dy = -4; dy <= 4; dy++) spots.push([dx, dy, dz]);
    spots.sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
    for (const [dx, dy, dz] of best.cost > 5 ? spots : []) {
      const x = home.x + dx, y = home.y + dy, z = home.z + dz;
      let flat = true;
      for (let i = -1; i <= 1 && flat; i++) for (let j = -1; j <= 1 && flat; j++) { if (!solid(x + i, y - 0.5, z + j)) flat = false; for (let h = 0; h < 4; h++) if (solid(x + i, y + h + 0.1, z + j)) flat = false; }
      if (!flat) continue;
      b.x = x; b.y = y; b.z = z;
      const spot = find();
      if (spot.cost < best.cost) best = { ...spot, moved: [dx, dy, dz] };
      if (best.cost <= 1) break;
    }
    b.x = home.x + (best.moved?.[0] ?? 0); b.y = home.y + (best.moved?.[1] ?? 0); b.z = home.z + (best.moved?.[2] ?? 0);
    const at = { x: b.x, y: b.y, z: b.z };
    g.teleport(best.x, best.y, best.z);
    c.update = () => {};
    g.hands.scene.visible = false;
    const view = c.view.items.get(d.actor.id), inner = view.holder.children[0];
    const entry = DEITIES_BEFORE[id];
    const was = buildModel({ model: [...entry.list] }), old = was.group;
    const oldParts = new Map([['@holder', old], ...[...was.parts].filter(([, q]) => q[0]).map(([name, q]) => [name, q[0]])]);
    old.visible = false;
    view.holder.add(old);
    old.traverse(o => { o.userData.roomLight = false; });
    let time = d.clock;
    window.pose = o => {
      Object.assign(d, { warning: null, warn: 0, strike: 0, smile: 0, block: 0, ...o, yaw: best.a });
      d.actor.state = o.state ?? 'Watching';
      inner.visible = !o.before; old.visible = !!o.before;
      if (o.before) entry.pose(oldParts, { state: 'Watching', t: d.clock, ratio: 0.5 });
      old.rotation.y = best.a;
      if (!o.before) for (let i = 0; i < 40; i++) {
        time += 1 / 60;
        window.S.progress(view.parts, 0.5, { actor: d.actor, telegraphing: null, time, warning: d.warning, warn: d.warn, strike: d.strike, smile: d.smile, block: d.block, blockFrom: { x: 0.8, y: 0.1, z: 0.4 }, yaw: best.a });
      }
    };
    const models = await import('/tools/creature-viewer/deities-entries.ts');
    window.S.progress = (viewParts, ratio, show) => models.DEITIES_AFTER[id].pose(viewParts, { state: show.actor.state, t: show.time, warning: show.warning, warn: show.warn, ratio }, show);
    window.sameLight = () => {
      let shaded = 0;
      view.holder.traverse(o => { if (o.isMesh && o.material.customProgramCacheKey().includes('room-light')) shaded++; });
      return shaded === 0;
    };
    const hold = () => {
      const q = g.player.body, eye = 1.6;
      q.x = best.x; q.y = best.y; q.z = best.z; q.vx = q.vy = q.vz = 0;
      b.x = at.x; b.y = at.y; b.z = at.z;
      view.holder.position.set(at.x, at.y, at.z);
      const dx = at.x - q.x, dz = at.z - q.z;
      g.player.yaw = Math.atan2(-dx, -dz);
      g.player.pitch = Math.atan2(at.y + 1.7 - q.y - eye, Math.hypot(dx, dz));
      requestAnimationFrame(hold);
    };
    hold();
    return { floor: floor + 1, cost: best.cost, at, eye: best };
  }, id);
  const shots = [], warnings = Object.entries(NAMES[id]);
  const take = async (label, o) => {
    await p.evaluate(o => window.pose(o), o);
    if (!await p.evaluate(() => window.sameLight())) throw Error('The two models are not in the same light');
    await p.waitForTimeout(1500);
    const file = 'g' + shots.length + '.png';
    await p.screenshot({ path: proof + file, clip: { x: 340, y: 230, width: 760, height: 560 } });
    shots.push([label, file]);
  };
  await p.evaluate(() => window.pose({}));
  await p.waitForTimeout(5000);
  await take('Antes, en juego', { before: true });
  await take('Después, en juego', {});
  await take('Sonrisa', { smile: 1 });
  await take('Aviso: ' + warnings[0][1], { warning: warnings[0][0], warn: 1 });
  sheet('gameplay.webp', shots, 2);
  return spot;
}

try {
  const report = await (viewer ? turntable() : play());
  if (errors.length) throw Error(errors.slice(0, 5).join('\n'));
  rec.element(id, JSON.stringify(report));
  await rec.finish({ result: 'pass', run: report });
  console.log(rec.relativeDir, JSON.stringify(report));
} catch (e) {
  console.error(e);
  await rec.finish({ result: 'fail', failure: String(e) });
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
