import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { startRecording } from '../../../scripts/recording.mjs';

const [id, mode] = process.argv.slice(2);
if (!id) throw Error('Usage: node tools/creature-viewer/qa/creatures.mjs <id> [viewer]');
const viewer = mode === 'viewer';
if (viewer) await import('../prepare.mjs');
const server = await createServer({ cacheDir: '.local/vite-creatures', server: { host: '127.0.0.1', port: 0, hmr: false } });
await server.listen();
const host = 'http://127.0.0.1:' + server.httpServer.address().port;
const url = host + (viewer ? '/tools/creature-viewer/?manual' : '/?sandbox=blank&lang=es');
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'] });
const slug = viewer ? 'viewer' : 'sandbox';
const rec = await startRecording(browser, {
  feature: id + '-01l', slug, issue: 1259, title: id + ' · ' + slug,
  description: 'Check seams and joints from every side. Follow the walk, frost, thaw and hit, and compare draws with the original.',
  designDoc: 'docs/art/light-01l/README.md', url, seed: viewer ? null : 42, navigate: false,
  viewport: { width: 960, height: 640 },
});
const p = rec.page, errors = [];
p.on('pageerror', e => errors.push(e.message));
const dir = rec.dir + '/proof/';
mkdirSync(dir, { recursive: true });
const save = (name, data) => writeFileSync(dir + name + '.png', Buffer.from(data.split(',')[1], 'base64'));

async function turntable() {
  await p.waitForFunction(() => window.lab);
  rec.step('Render the original, six faces, four headings and the states');
  const stats = await p.evaluate(id => [0, 5].map(s => ({ s, ...lab.draw({ id, s, finish: 0, w: 480, h: 320, iso: true }) })), id);
  const shot = async (label, options) => save(label, await p.evaluate(o => {
    lab.draw({ s: 5, w: 640, h: 520, yaw: 0, pitch: 0, t: Math.PI / 6, finish: 0, zoom: 1, ...o });
    return lab.canvas.toDataURL();
  }, { id, ...options }));
  const q = Math.PI / 2;
  for (const s of [0, 5]) await shot('a-compare-' + s, { s, yaw: -0.55, pitch: 0.2 });
  const faces = { front: [0, 0], back: [2 * q, 0], left: [q, 0], right: [-q, 0], top: [0, q - 0.001], bottom: [0, 0.001 - q] };
  for (const [name, [yaw, pitch]] of Object.entries(faces)) await shot('b-' + name, { yaw, pitch });
  for (const [i, yaw] of [-0.7, 0.7, 2.4, -2.4].entries()) await shot('c-turn-' + i, { yaw, pitch: 0.45 });
  for (const yaw of [-0.7, 0.7]) await shot('d-low' + yaw, { yaw, pitch: -0.5 });
  for (const yaw of [-0.35, 0.9]) await shot('d-near' + yaw, { yaw, pitch: 0.12, zoom: 0.5 });
  for (const t of [q, q * 1.1]) await shot('e-action-' + t.toFixed(2), { t, motion: 1, yaw: -0.55, pitch: 0.2, zoom: 1.2 });
  for (const finish of [4, 5]) await shot('f-finish-' + finish, { finish, yaw: -0.45, pitch: 0.12 });
  rec.element('Original and proposed 01L ' + id + ', faces, headings, states, frost and hit');
  return { stats };
}

async function sandbox() {
  await p.waitForFunction(() => window.S?.sb, null, { timeout: 60000 });
  rec.step('Load a floor-one room and spawn ' + id + '');
  const { images, ...report } = await p.evaluate(async id => {
    const { default: entry } = await import('/tools/creature-viewer/entries/creatures/' + id + '.ts');
    const { buildModel, paintAllied } = await import('/src/entities/enemies.ts');
    const { game: g, sb } = S;
    sb.load({ id: 'burrow', floor: 1, seed: 42, rows: Array(15).fill('.'.repeat(27)),
      height: 6, player: [6, 0, 7], god: true, place: [2, 12].map(z => ({ at: [2, 0, z, 2, 5, z], block: 'frame' })) });
    sb.pause(true);
    g.frame = () => {};
    g.player.yaw = Math.PI / 2;
    g.drawBackdrop();
    for (let n = 0; n < 250; n++) {
      g.chunks.update();
      if (g.chunks.prepareBackdrop(g.camera, 34) && g.chunks.meshes.blocks.size) break;
      await new Promise(resolve => setTimeout(resolve, 30));
    }
    if (!g.chunks.meshes.blocks.size) throw Error('Room did not load');
    sb.spawn(id, 4, 0, 7);
    const e = g.enemies.list.find(e => e.def === id);
    const v = g.enemies.viewOf(e.id), r = g.renderer, camera = g.camera, a = v.group;
    const base = buildModel({ ...e.spec, model: entry.before, surface: undefined }, e.tier, true, false), b = base.group;
    const images = {}, history = [], stats = {}, feet = [];
    const floor = Math.floor(e.body.y);
    let step = 0;
    const aim = () => {
      const eye = g.player.eye, dx = e.body.x - eye.x, dz = e.body.z - eye.z;
      g.player.yaw = Math.atan2(-dx, -dz);
      g.player.pitch = Math.atan2(e.body.y + 0.3 - eye.y, Math.hypot(dx, dz));
    };
    const capture = name => { aim(); g.drawBackdrop(); images[name] = r.domElement.toDataURL(); };
    const close = (name, yaw, height, reach = 1.15) => {
      aim(); g.drawBackdrop();
      const pos = camera.position.clone(), rot = camera.quaternion.clone(), heading = a.rotation.y + yaw;
      camera.position.set(a.position.x + reach * Math.sin(heading), a.position.y + height, a.position.z + reach * Math.cos(heading));
      camera.lookAt(a.position.x, a.position.y + 0.3, a.position.z);
      r.clear(); r.render(g.scene, camera);
      images[name] = r.domElement.toDataURL();
      camera.position.copy(pos); camera.quaternion.copy(rot);
    };
    const wear = (view, run) => {
      const { group } = view;
      group.position.copy(a.position); group.quaternion.copy(a.quaternion); group.scale.copy(a.scale);
      view.mats.forEach(m => m.emissive.copy(v.mats[0].emissive));
      paintAllied(view, v.allied, v.frost);
      a.parent.add(group); a.visible = false;
      run();
      group.removeFromParent(); a.visible = true;
    };
    const fingerprint = () => JSON.stringify([e.body, e.hp, e.pulse, e.timer, e.clock, e.state]);
    const note = label => history.push({ step, label, state: e.state, y: +e.body.y.toFixed(2), pulse: +e.pulse.toFixed(2), frozen: +e.frozen.toFixed(2), flash: +e.flash.toFixed(2) });
    for (step = 1; step <= 900; step++) {
      sb.step(1);
      if (!e.alive) throw Error('Unexpected release');
      if (e.spawning <= 0 && step < 400) { feet.push(e.body.y - floor); }
      if (step === 20) { note('forming'); capture('forming'); }
      if (step === 120) {
        note('wander');
        const initial = fingerprint();
        capture('wander'); close('wander-near', 0.6, 0.55); close('wander-back', 2.6, 0.6); close('wander-side', 1.57, 0.1);
        close('wander-below', 0.5, -0.3); close('wander-far', 0.5, 0.6, 6);
        wear(base, () => { capture('before'); close('before-near', 0.6, 0.55); close('before-far', 0.5, 0.6, 6); });
        for (const [name, model] of [['before', b], ['proposal', a]]) {
          r.clear(); r.render(model, camera);
          const { calls, triangles } = r.info.render;
          stats[name] = { calls, triangles };
        }
        if (initial !== fingerprint()) throw Error('Simulation changed during comparison');
      }
      if (step > 120 && e.pulse > 0.97 && !images.swell) { note('swell'); close('swell', 0.6, 0.55); }
      if (step > 120 && e.pulse < 0.03 && !images.rest) { note('rest'); close('rest', 0.6, 0.55); }
      if (step === 420) e.frozen = 0.8;
      if (step === 425) { note('frost'); if (!v.frost) throw Error('No frost coat'); close('frost', 0.6, 0.55); }
      if (step > 425 && !v.frost && !images.thaw) { note('thaw'); close('thaw', 0.6, 0.55); }
      if (step === 540) g.enemies.hurt(e, 1, 0, 0);
      if (step === 541) {
        note('hit');
        if (e.hidden) throw Error('Hidden by the hit');
        close('hit', 0.6, 0.55);
      }
      if (id === 'mossling' && step === 560) {
        g.player.body.x = e.body.x - 1.2; g.player.body.z = e.body.z;
        g.player.hp = g.maxHp - 2;
      }
      if (e.mossRestActive && !images.calm && history.at(-1).label === 'hit') { note('calm'); close('calm', 0.6, 0.55); }
    }
    if (r.getContext().getError()) throw Error('WebGL error in room');
    const range = list => [Math.min(...list), Math.max(...list)].map(n => +n.toFixed(3));
    return { images, history, stats, height: range(feet),
      halos: v.halos.length, parts: [...v.parts.keys()], meshes: a.children.length };
  }, id);
  for (const [name, data] of Object.entries(images)) save(name, data);
  rec.element(id + ' in the sandbox', Object.keys(images).join(', '));
  if (!['wander', 'swell', 'rest', 'frost', 'thaw', 'hit', ...(id === 'mossling' ? ['calm'] : [])].every(k => k in images) || report.halos) throw Error(JSON.stringify(report));
  return report;
}

try {
  rec.step('Open ' + url);
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const report = await (viewer ? turntable() : sandbox());
  if (errors.length) throw Error(errors.join(', '));
  console.log(rec.relativeDir, JSON.stringify(report, null, 1));
  await rec.finish({ result: 'pass', run: report });
} catch (e) {
  console.error(e);
  await rec.finish({ result: 'fail', failure: e.message });
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
