import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { startRecording } from '../../../scripts/recording.mjs';

const [id, mode = 'sandbox'] = process.argv.slice(2);
if (!id) throw Error('Usage: node tools/creature-viewer/qa/bosses.mjs <id> [viewer]');
const viewer = mode === 'viewer';
if (viewer) await import('../prepare.mjs');
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } });
await server.listen();
const url = 'http://127.0.0.1:' + server.httpServer.address().port
  + (viewer ? '/tools/creature-viewer/?manual' : '/?sandbox=blank&lang=es');
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'] });
const rec = await startRecording(browser, {
  feature: id + '-01l', slug: mode, issue: 1259, title: id + ' · ' + mode,
  description: 'Six faces, eyes and states of the 01L boss, and its real attacks and phases.',
  designDoc: 'docs/design/built/bosses/' + id.toUpperCase() + '.md', url, seed: viewer ? null : 42,
  navigate: false, viewport: { width: 960, height: 640 },
});
const p = rec.page, errors = [];
p.on('pageerror', e => errors.push(e.message));
const dir = rec.dir + '/proof/';
mkdirSync(dir, { recursive: true });
const save = (name, data) => writeFileSync(dir + name + '.png', Buffer.from(data.split(',')[1], 'base64'));

async function turntable() {
  await p.waitForFunction(() => window.lab);
  const shot = async (name, options) => {
    const { image, stats } = await p.evaluate(o => {
      const stats = lab.draw({ s: 5, w: 640, h: 520, yaw: 0, pitch: 0, finish: 0, zoom: 1.05, iso: false, ...o });
      return { image: lab.canvas.toDataURL(), stats };
    }, { id, ...options });
    save(name, image);
    return stats;
  };
  const q = Math.PI / 4, three = { yaw: -0.55, pitch: 0.22 };
  await shot('01-base', { ...three, s: 0 });
  await shot('02-new', three);
  for (const [i, yaw] of [0, 2, 4, 6].entries()) await shot('03-face-' + i, { yaw: yaw * q });
  await shot('04-top', { pitch: Math.PI / 2 });
  await shot('04-under', { pitch: -Math.PI / 2 });
  for (const [i, yaw] of [1, 3, 5, 7].entries()) await shot('05-corner-' + i, { yaw: yaw * q, pitch: 0.3 });
  await shot('06-low', { yaw: 0.5, pitch: -0.6 });
  for (const side of [-1, 1]) await shot('07-close' + side, { yaw: side * 0.6, pitch: 0.05, zoom: 0.62 });
  await shot('08-windup', { ...three, motion: 1, t: 1.3 });
  for (const finish of [3, 4, 5]) await shot('09-finish-' + finish, { ...three, finish });
  const cost = [];
  for (const s of [0, 5]) cost.push(await p.evaluate(o => lab.draw(o), { id, s, iso: true, finish: 0, w: 480, h: 320 }));
  return { cost };
}

async function sandbox() {
  await p.waitForFunction(() => window.S?.sb, null, { timeout: 60000 });
  const { images, ...report } = await p.evaluate(async id => {
    const { game: g, sb } = S;
    sb.load({ id: 'gate', floor: id === 'shadow' ? 9 : 1, seed: 42, rows: Array(15).fill('.'.repeat(27)),
      height: 8, player: [12, 0, 7], god: true });
    sb.pause(true);
    g.frame = () => {};
    g.player.yaw = Math.PI / 2;
    g.drawBackdrop();
    for (let n = 0; n < 250; n++) {
      g.chunks.update();
      if (g.chunks.prepareBackdrop(g.camera, 34) && g.chunks.meshes.blocks.size) break;
      await new Promise(resolve => setTimeout(resolve, 30));
    }
    sb.spawn(id, 5, 0, 7);
    const e = g.enemies.list.find(e => e.def === id), v = g.enemies.viewOf(e.id);
    const r = g.renderer, camera = g.camera, images = {}, history = [];
    const middle = id === 'downpour' ? 1.5 : 0.9;
    const near = (yaw = 0.5, dist = 4.6, lift = 1.7) => {
      const eye = camera.position.clone(), turn = camera.quaternion.clone();
      const at = v.group.position, a = v.group.rotation.y + yaw;
      camera.position.set(at.x + Math.sin(a) * dist, Math.max(at.y + lift, 1.2), at.z + Math.cos(a) * dist);
      camera.lookAt(at.x, at.y + middle, at.z);
      camera.updateMatrixWorld();
      r.clear(); r.render(g.scene, camera);
      const image = r.domElement.toDataURL();
      camera.position.copy(eye); camera.quaternion.copy(turn);
      return image;
    };
    const player = () => {
      const eye = g.player.eye, x = e.body.x - eye.x, z = e.body.z - eye.z;
      g.player.yaw = Math.atan2(-x, -z);
      g.player.pitch = Math.atan2(e.body.y + middle - eye.y, Math.hypot(x, z));
      g.drawBackdrop();
      return r.domElement.toDataURL();
    };
    let ending;
    const run = (n, label) => {
      let since = 0;
      const kept = e.hp;
      for (let i = 0; i < n; i++) {
        e.hp = kept;
        sb.step(1);
        if (!e.alive) {
          if (id === 'shadow' && e.tags.has('stillness')) { ending = 'stillness'; break; }
          throw Error('Unexpected release');
        }
        const last = history.at(-1);
        since = last?.state === e.state && last.move === e.move && last.stage === e.stage ? since + 1 : 0;
        if (!since) history.push({ stage: e.stage, state: e.state, move: e.move });
        const name = label + '-' + e.state + (e.state === 'move' ? '' : e.move);
        const ready = ['windup', 'aim'].includes(e.state) ? e.pulse > 0.85 : since === 4;
        if (label && !images[name] && ready) images[name] = near();
        if (label && !images[label + '-swell'] && e.state === 'move' && e.pulse > 0.45) images[label + '-swell'] = near();
      }
    };
    const world = { hw: e.body.hw, h: e.body.h };
    run(150);
    images['0-player'] = player();
    images['0-rest'] = near();
    e.tags.delete('asleep');
    const home = { ...e.body };
    const packed = v.group.children.find(m => m.material?.vertexColors);
    const colours = () => Array.from(packed.geometry.getAttribute('color').array).join();
    const plain = colours(), halos = () => v.halos.filter(h => h.visible).length, states = { hostile: halos() };
    e.frozen = 0.4; run(2);
    images['1-frost'] = near();
    run(50);
    if (v.frost || colours() !== plain) throw Error('Thaw did not restore the body');
    const { buildModel } = await import('/src/entities/enemies.ts');
    for (const tier of ['yellow', 'red']) {
      const twin = buildModel(e.spec, tier, true, true);
      twin.group.position.copy(v.group.position);
      twin.group.quaternion.copy(v.group.quaternion);
      v.group.parent.add(twin.group);
      v.group.visible = false;
      images['1-' + tier] = near();
      twin.group.removeFromParent();
      v.group.visible = true;
    }
    e.flash = 0.2; run(1);
    images['1-hit'] = near();
    e.faction = 'self'; run(1);
    images['1-ally'] = near();
    states.ally = halos();
    e.faction = 'projection'; run(1);
    states.relapse = halos();
    if (colours() !== plain || states.ally || states.hostile !== states.relapse) throw Error(JSON.stringify(states));
    run(700, 'a');
    for (const [label, share] of [['b', 0.5], ['c', 0.2]]) {
      Object.assign(e.body, { x: home.x, z: home.z, vx: 0, vz: 0 });
      if (id === 'shadow') {
        const { x, y, z } = g.player.body;
        Object.assign(e.body, { x: x + 3, y, z });
      }
      e.hp = e.maxHp * share;
      run(700, label);
      if (label === 'c' && !history.some(h => h.move >= 0)) {
        Object.assign(e.body, { x: g.player.body.x + 5, z: g.player.body.z, vx: 0, vz: 0 });
        run(240, label);
      }
    }
    if (e.body.hw !== world.hw || e.body.h !== world.h) throw Error('Body changed');
    camera.position.set(v.group.position.x, v.group.position.y + 1, v.group.position.z + 6);
    camera.lookAt(v.group.position.x, v.group.position.y + 1, v.group.position.z);
    camera.updateMatrixWorld();
    r.clear(); r.render(v.group, camera);
    const { calls, triangles } = r.info.render;
    if (r.getContext().getError()) throw Error('WebGL error');
    return { images, history: history.map(h => [h.stage, h.state, h.move].join(':')).join(' '), states,
      surface: e.spec.surface, ending, calls, triangles };
  }, id);
  for (const [name, data] of Object.entries(images)) save(name, data);
  return report;
}

try {
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const report = await (viewer ? turntable() : sandbox());
  if (errors.length) throw Error(errors.join(', '));
  rec.element(id, viewer ? 'turntable' : 'room');
  console.log(rec.relativeDir, JSON.stringify(report));
  await rec.finish({ result: 'pass', run: report });
} catch (e) {
  console.error(e);
  await rec.finish({ result: 'fail', failure: e.message });
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
