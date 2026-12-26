import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { startRecording } from '../../../scripts/recording.mjs';

const viewer = process.argv[2] === 'viewer';
if (viewer) await import('../prepare.mjs');
const server = await createServer({ cacheDir: '.local/vite-chirper', server: { host: '127.0.0.1', port: 0, hmr: false } });
await server.listen();
const host = 'http://127.0.0.1:' + server.httpServer.address().port;
const url = host + (viewer ? '/tools/creature-viewer/?manual' : '/?sandbox=blank&lang=es');
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'] });
const slug = viewer ? 'viewer' : 'sandbox';
const rec = await startRecording(browser, {
  feature: 'chirper-01l', slug, issue: 1259, title: 'Chirper · ' + slug,
  description: 'Check seams, wings, feet and lenses. Follow the hover, call, frost, thaw and hit, and compare draws with the original.',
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
  rec.step('Sweep 48 headings at three elevations through a whole swell');
  const metrics = await p.evaluate(() => {
    const stats = [];
    for (const s of [0, 5]) {
      const o = { id: 'chirper', s, finish: 0, w: 480, h: 320, iso: true };
      stats.push({ s, ...lab.draw(o) });
      for (const pitch of [-0.76, 0, 0.76]) for (let i = 0; i < 48; i++)
        lab.draw({ ...o, pitch, yaw: i * Math.PI / 24, t: i / 16, w: 240, h: 160 });
    }
    if (lab.renderer.getContext().getError()) throw Error('WebGL error during sweep');
    return { stats };
  });
  const shot = async (label, options) => save(label, await p.evaluate(({ at, ...o }) => {
    const pick = { id: 'chirper', s: 5, w: 640, h: 520, yaw: 0, pitch: 0, t: Math.PI / 6, finish: 0, zoom: 1.05, iso: true, ...o };
    lab.draw(pick);
    if (at) {
      const view = lab.pool.find(o => o?.root.visible).view, c = lab.camera, target = view.group.localToWorld(c.position.clone().fromArray(at).multiplyScalar(1 / 16));
      const shift = target.sub(c.getWorldDirection(c.position.clone()).multiplyScalar(target.dot(c.getWorldDirection(c.position.clone()))));
      c.position.add(shift);
      c.updateMatrixWorld();
      lab.renderer.render(lab.scene, c);
    }
    return lab.canvas.toDataURL();
  }, options));
  const q = Math.PI / 2;
  const faces = { front: [0, 0], back: [2 * q, 0], left: [q, 0], right: [-q, 0], top: [0, q - 0.001], bottom: [0, 0.001 - q] };
  for (const [name, [yaw, pitch]] of Object.entries(faces)) await shot('face-' + name, { yaw, pitch });
  for (const [name, pitch] of [['high', 0.7], ['level', 0.1], ['low', -0.6]])
    for (const yaw of [-0.75, 0.75, 2.4, -2.4]) await shot('turn-' + name + '-' + yaw, { yaw, pitch });
  for (const s of [-1, 1]) {
    await shot('eye-' + s + '-front', { at: [s * 1.5, 5.2, 3.6], zoom: 0.36, yaw: -s * 0.35, pitch: 0.12 });
    await shot('eye-' + s + '-side', { at: [s * 1.5, 5.2, 3.6], zoom: 0.36, yaw: -s * 1.2, pitch: 0.12 });
    await shot('eye-' + s + '-below', { at: [s * 1.5, 4.8, 3.6], zoom: 0.36, yaw: -s * 0.5, pitch: -0.8 });
    await shot('feeler-' + s, { at: [s, 6.3, 2.2], zoom: 0.4, yaw: -s * 0.6, pitch: 0.5 });
    await shot('wing-' + s, { at: [s * 1.5, 4.3, -1], zoom: 0.5, yaw: -s * 2, pitch: 0.4 });
    await shot('leg-' + s, { at: [s * 2.2, 2, -1.2], zoom: 0.5, yaw: -s * 1.6, pitch: 0 });
  }
  for (const t of [q, q / 3, 0, q * 5 / 3]) await shot('swell-' + t.toFixed(2), { t, yaw: -0.55, pitch: 0.2, zoom: 1.35 });
  for (const s of [0, 5]) await shot('compare-' + s, { s, yaw: -0.55, pitch: 0.2, iso: false });
  for (const finish of [4, 5]) await shot('finish-' + finish, { finish, yaw: -0.45, pitch: 0.12 });
  rec.element('Original and proposed 01L, six faces, four headings at three heights, seams, swell, frost and hit');
  return metrics;
}

async function sandbox() {
  await p.waitForFunction(() => window.S?.sb, null, { timeout: 60000 });
  rec.step('Load a floor-one room and spawn Chirper');
  const { images, ...report } = await p.evaluate(async () => {
    const { default: entry } = await import('/tools/creature-viewer/entries/creatures/chirper.ts');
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
    sb.spawn('chirper', 4, 0, 7);
    const e = g.enemies.list.find(e => e.def === 'chirper');
    const v = g.enemies.viewOf(e.id), r = g.renderer, camera = g.camera, a = v.group;
    const base = buildModel({ ...e.spec, model: entry.before, surface: undefined }, e.tier, true, false), b = base.group;
    const images = {}, history = [], calls = [], stats = {}, feet = [], pulses = [], glow = [];
    const host = g.enemies.host, cue = host.cue;
    const floor = Math.floor(e.body.y);
    let step = 0;
    host.cue = (...args) => { if (args[0] === 'chirp') calls.push(step); return cue.apply(host, args); };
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
      view.tells.forEach((m, i) => m.color.copy(v.tells[i].color));
      paintAllied(view, v.allied, v.frost);
      a.parent.add(group); a.visible = false;
      run();
      group.removeFromParent(); a.visible = true;
    };
    const fingerprint = () => JSON.stringify([e.body, e.hp, e.pulse, e.timer, e.clock, e.state]);
    const note = label => history.push({ step, label, state: e.state, y: +e.body.y.toFixed(2), pulse: +e.pulse.toFixed(2), frozen: +e.frozen.toFixed(2), flash: +e.flash.toFixed(2) });
    for (step = 1; step <= 600; step++) {
      sb.step(1);
      if (!e.alive) throw Error('Unexpected release');
      if (e.spawning <= 0 && step < 400) { feet.push(e.body.y - floor); pulses.push(e.pulse); glow.push(v.mats[0].emissive.r); }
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
      if (calls.length && !images.call) { note('call'); close('call', 0.6, 0.55); }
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
    }
    if (r.getContext().getError()) throw Error('WebGL error in room');
    const range = list => [Math.min(...list), Math.max(...list)].map(n => +n.toFixed(3));
    return { images, history, calls, stats, hover: range(feet), pulse: range(pulses), glow: range(glow),
      halos: v.halos.length, parts: [...v.parts.keys()], meshes: a.children.length };
  });
  for (const [name, data] of Object.entries(images)) save(name, data);
  rec.element('Chirper on floor 1', Object.keys(images).join(', '));
  if (!['wander', 'call', 'swell', 'rest', 'frost', 'thaw', 'hit'].every(k => k in images) || report.halos) throw Error(JSON.stringify(report));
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
