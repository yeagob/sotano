import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { createServer } from 'vite';
import { startRecording } from '../../../scripts/recording.mjs';

const [id, mode = 'viewer'] = process.argv.slice(2);
if (!id || !['viewer', 'game', 'compare'].includes(mode)) throw Error('Usage: node tools/creature-viewer/qa/presences.mjs <id> [viewer|game|compare]');
const viewer = mode !== 'game', seed = '4EAAAZGP';
if (viewer) await import('../prepare.mjs');
const server = await createServer({ cacheDir: '.local/vite-presence-' + mode, server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0] + (viewer ? 'tools/creature-viewer/?manual' : '?test&lang=es&seed=' + seed);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'] });
const rec = await startRecording(browser, {
  feature: id + '-presence-01l', slug: mode, issue: 1283, title: id + ' · ' + mode,
  description: 'Presence before and after, six views, moods, farewell and the real game lights.',
  designDoc: 'docs/art/light-01l/presences/README.md', url, seed: viewer ? null : seed, navigate: false,
  viewport: { width: 960, height: 640 },
});
const p = rec.page, errors = [];
p.setDefaultTimeout(180000);
p.on('pageerror', e => errors.push(e.message));
p.on('console', m => { if (/shader error|VALIDATE_STATUS false/i.test(m.text())) errors.push(m.text()); });
const proof = rec.dir + '/proof/', out = 'docs/art/light-01l/presences/' + id + '/';
mkdirSync(proof, { recursive: true });
mkdirSync(out, { recursive: true });
const save = (name, data) => writeFileSync(proof + name, Buffer.from(data.split(',')[1], 'base64'));
const sheet = (name, list, columns) => execFileSync('montage', [...list.flatMap(([label, file]) => ['-label', label, proof + file]),
  '-tile', columns + 'x', '-geometry', '+4+4', '-background', '#0a0a13', '-fill', '#ded9ee', '-pointsize', '18', '-quality', '86', out + name]);

async function turntable() {
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.lab);
  const stats = await p.evaluate(id => [0, 5].map(s => ({ s, ...lab.draw({ id, s, finish: 0, w: 480, h: 480, iso: true }) })), id);
  const shot = async (name, options) => save(name, await p.evaluate(o => {
    lab.draw({ s: 5, w: 560, h: 640, yaw: 0, pitch: 0, t: 0.5, finish: 0, mood: 0, zoom: 1.1, ...o });
    return lab.canvas.toDataURL();
  }, { id, ...options }));
  await shot('before.png', { s: 0, yaw: -0.5, pitch: 0.16 });
  await shot('after.png', { yaw: -0.5, pitch: 0.16 });
  sheet('before-after.webp', [['Antes', 'before.png'], ['Después', 'after.png']], 2);
  const q = Math.PI / 2;
  const faces = { Frente: [0, 0], Espalda: [2 * q, 0], Izquierda: [q, 0], Derecha: [-q, 0], Arriba: [0, q - 0.001], Abajo: [0, 0.001 - q] };
  const views = [];
  for (const [name, [yaw, pitch]] of Object.entries(faces)) { await shot(name + '.png', { yaw, pitch }); views.push([name, name + '.png']); }
  sheet('six-views.webp', views, 3);
  const { frames, states } = await p.evaluate(async id => {
    const { default: entry } = await import('/tools/creature-viewer/entries/presences/' + id + '.ts');
    const reel = [['Reposo', 0, 6, false], ['Intención positiva', 4, 2.4, false], ['Intención negativa', 1, 2.4, false], ['En silencio', 5, 2.4, false],
      ...(entry.action === false ? [] : [['Gesto', 0, 3, true]]), ...(id === 'boundary' ? [['Despierto', 7, 2.4, false]] : []), ['Despedida', 6, 1.6, false]]
      .filter(([label]) => label !== 'Despedida' || entry.farewell !== false);
    const frames = [], states = [], fps = 15;
    for (const [label, mood, seconds, action] of reel) {
      const picks = new Set([0.12, 0.35, 0.6, 0.82].map(k => Math.floor(k * seconds * fps)));
      let start = true;
      for (let i = 0; i < seconds * fps; i++) {
        lab.draw({ id, s: 5, w: 400, h: 460, yaw: -0.45, pitch: 0.14, zoom: 0.9, finish: 0, mood, motion: action ? 1 : 0, t: start ? 0 : i / fps });
        start = false;
        const data = lab.canvas.toDataURL('image/png');
        frames.push(data);
        if (picks.has(i)) states.push([label + ' ' + (i / fps).toFixed(1) + ' s', data]);
      }
    }
    return { frames, states };
  }, id);
  frames.forEach((data, i) => save('f' + String(i).padStart(4, '0') + '.png', data));
  states.forEach(([, data], i) => save('state' + i + '.png', data));
  sheet('motion-states.webp', states.map(([label], i) => [label, 'state' + i + '.png']), 4);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '15', '-i', proof + 'f%04d.png', '-c:v', 'libwebp_anim', '-quality', '68', '-loop', '0', out + 'motion.webp']);
  for (let i = 0; i < frames.length; i++) rmSync(proof + 'f' + String(i).padStart(4, '0') + '.png');
  return { stats };
}

async function compare() {
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.lab);
  const versions = [['Original', 0], ['V1', 6], ['V2', 5]], views = [['frente', 0, 0], ['tres-cuartos', -0.5, 0.16]];
  const shots = [];
  for (const [view, yaw, pitch] of views) for (const [name, s] of versions) {
    const file = 'compare-' + view + '-' + name + '.png';
    save(file, await p.evaluate(o => {
      lab.draw({ w: 560, h: 640, t: 0, finish: 0, mood: 0, zoom: 1.1, ...o });
      lab.draw({ w: 560, h: 640, t: 0.1, finish: 0, mood: 0, zoom: 1.1, ...o });
      return lab.canvas.toDataURL();
    }, { id, s, yaw, pitch }));
    shots.push([name, file]);
  }
  sheet('three-versions.webp', shots, 3);
  return { stats: await p.evaluate(id => [0, 6, 5].map(s => ({ s, ...lab.draw({ id, s, finish: 0, w: 480, h: 480, iso: true }) })), id) };
}

async function play() {
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.S?.game?.floors.has(0));
  await p.locator('#play').first().click();
  if (await p.locator('#play-new').first().isVisible().catch(() => false)) await p.locator('#play-new').first().click();
  const { images, ...report } = await p.evaluate(async id => {
    const { buildModel } = await import('/src/entities/enemies.ts');
    const { default: entry } = await import('/tools/creature-viewer/entries/presences/' + id + '.ts');
    const g = window.S.game;
    g.paused = true;
    g.frame = () => {};
    const own = () => g.enemies.list.find(e => e.alive && e.def === id && (e.room < 0 || g.rooms.get(e.room).floor > 0));
    for (let k = g.maxDepth + 1; k <= 9 && !own(); k++) g.enterFloor(k, g.player.body);
    let e = own(), native = !!e;
    if (id === 'boundary') for (let k = g.maxDepth + 1; k <= 5; k++) g.enterFloor(k, g.player.body);
    if (!e) {
      const host = g.enemies.list.find(x => x.alive && x.def === 'listener');
      if (!host) throw Error('No quiet room found');
      e = g.sandboxSpawn(id, host.body.x, host.body.y, host.body.z);
      e.room = host.room;
      g.enemies.viewOf(host.id).group.visible = false;
      host.hidden = true;
    }
    const pool = id === 'boundary' ? g.enemies.list.filter(x => x.def === id && [1, 2, 3, 4, 5].includes(g.rooms.get(x.room)?.floor)) : [e];
    const spotsAll = [];
    for (e of pool) {
    const body = e.body, room = g.rooms.get(e.room);
    for (let i = 0; i < 6 && !g.solid(Math.floor(body.x), Math.floor(body.y) - 1, Math.floor(body.z)); i++) body.y--;
    const solid = (x, y, z) => g.solid(Math.floor(x), Math.floor(y), Math.floor(z));
    for (const r of id === 'gardener' ? [2] : [3.6, 3.2, 3.9, 4.2, 2.8]) for (const dy of [0, 1, -1, -2, -3]) for (let i = 0; i < 32; i++) {
      const a = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 16, x = Math.floor(body.x + Math.sin(a) * r) + 0.5, z = Math.floor(body.z + Math.cos(a) * r) + 0.5, y = body.y + dy;
      if (solid(x, y, z) || solid(x, y + 1, z) || !solid(x, y - 1, z)) continue;
      const see = (h, w) => Array.from({ length: 20 }, (_, k) => k / 20).every(k => !solid(x + (body.x + w * Math.cos(a) - x) * k, y + 1.62 + (body.y + h - y - 1.62) * k, z + (body.z - w * Math.sin(a) - z) * k));
      if (![[0.9, -0.6], [0.9, 0.6], [2.4, -0.6], [2.4, 0.6], [0.1, 0], [1.6, 0], [0.3, -0.5], [0.3, 0.5]].every(([h, w]) => see(h, w))) continue;
      const open = [-2.5, -2, -1.5, -1, 1, 1.5, 2, 2.5].filter(w => see(1.2, w)).length;
      spotsAll.push({ x, y, z, e, dy, r, open, d: Math.hypot(x - body.x, z - body.z), score: open - Math.abs(dy) * 0.8 });
    }
    }
    if (!spotsAll.length) throw Error('No clear view');
    const spot = spotsAll.filter(q => id !== 'gardener' || q.d < 2.3).sort((a, b) => b.score - a.score)[0];
    e = spot.e;
    const body = e.body, room = g.rooms.get(e.room), heading = Math.atan2(spot.x - body.x, spot.z - body.z);
    g.teleport(spot.x, spot.y, spot.z);
    g.room = e.room;
    e.face = heading;
    g.enemies.lastDt = 1 / 60;
    g.enemies.eye = g.player.eye;
    const aim = () => {
      const eye = g.player.eye, dx = body.x - eye.x, dz = body.z - eye.z;
      g.player.yaw = Math.atan2(-dx, -dz);
      g.player.pitch = Math.atan2(body.y + body.h * (id === 'gardener' ? 0.7 : 0.5) - eye.y, Math.hypot(dx, dz));
    };
    aim();
    g.drawBackdrop();
    for (let i = 0; i < 400; i++) {
      g.chunks.update();
      if (g.chunks.prepareBackdrop(g.camera, 34) && g.chunks.meshes.blocks.size) break;
      await new Promise(r => setTimeout(r, 25));
    }
    const view = g.enemies.viewOf(e.id), cam = g.camera, render = g.renderer, images = {};
    const run = seconds => { for (let i = 0; i < seconds * 60; i++) g.enemies.draw(e); };
    const capture = name => {
      aim();
      g.enemies.draw(e);
      g.objectScan = 0;
      g.drawBackdrop();
      g.presentRoomLighting();
      g.roomLight.update(cam.position.x, cam.position.y, cam.position.z);
      g.updateDynamicLights();
      render.clear();
      render.render(g.scene, cam);
      images[name] = render.domElement.toDataURL();
      return { calls: render.info.render.calls, triangles: render.info.render.triangles };
    };
    run(1);
    const after = capture('game-after.png');
    const base = buildModel({ ...e.spec, model: entry.before, surface: undefined, joints: undefined, motion: undefined }, 'black', false, false);
    base.mats.forEach(m => m.emissive.copy(view.mats[0].emissive));
    base.group.position.copy(view.group.position);
    base.group.rotation.copy(view.group.rotation);
    view.group.parent.add(base.group);
    view.group.scale.setScalar(1);
    const drawn = g.enemies.draw;
    g.enemies.draw = () => {};
    view.group.visible = false;
    const before = capture('game-before.png');
    base.group.removeFromParent();
    if (entry.v1) {
      const old = buildModel({ ...e.spec, ...entry.v1 }, 'black', false, true);
      old.mats.forEach((m, i) => m.emissive.copy((view.mats[i] ?? view.mats[0]).emissive));
      if (old.facetFinish) old.facetFinish.value = 1;
      old.group.position.copy(view.group.position);
      old.group.rotation.copy(view.group.rotation);
      old.rig?.play(entry.v1.motion, { imagination: true, dt: 0, stage: 0, move: -1, act: 0, speed: 0, health: 0.5, flash: 0, warm: false, kin: 'peace', allied: false, pulse: 0, signs: { silent: 0, met: 0, leaving: 0 } }, () => {});
      view.group.parent.add(old.group);
      capture('game-v1.png');
      old.group.removeFromParent();
    }
    view.group.visible = true;
    g.enemies.draw = drawn;
    g.enemies.presenceIntention(e, true);
    run(0.35);
    capture('game-positive.png');
    run(1.5);
    g.enemies.presenceIntention(e, false);
    e.tags.add('silent');
    run(0.8);
    capture('game-silent.png');
    if (id === 'boundary') {
      e.tags.delete('silent');
      run(1);
      e.faction = 'projection';
      e.pulse = 0;
      run(0.8);
      capture('game-awake.png');
      for (let i = 0; i < 40; i++) { e.pulse = Math.min(0.8, i / 40); run(1 / 60); }
      capture('game-pulse.png');
    }
    if (render.getContext().getError()) throw Error('WebGL error');
    return { images, native, depth: room?.floor ?? null, lights: !!g.roomLight.enabled, before, after };
  }, id);
  for (const [name, data] of Object.entries(images)) save(name, data);
  if (images['game-v1.png']) sheet('three-versions-game.webp', [['Original', 'game-before.png'], ['V1', 'game-v1.png'], ['V2', 'game-after.png']], 3);
  sheet('gameplay.webp', [['Antes, en juego', 'game-before.png'], ['Después, en juego', 'game-after.png'], ['Intención positiva', 'game-positive.png'], ['En silencio', 'game-silent.png'], ...(id === 'boundary' ? [['Despierto', 'game-awake.png'], ['Despierto, antes de lanzar', 'game-pulse.png']] : [])], 2);
  return report;
}

try {
  const report = await (mode === 'compare' ? compare() : viewer ? turntable() : play());
  if (errors.length) throw Error(errors.join('\n'));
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
