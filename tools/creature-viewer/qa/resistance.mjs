// Run from the repository root. Viewer mode needs the shared #1259 tools.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { startRecording } from '../../../scripts/recording.mjs';

const viewer = process.argv[2] === 'viewer';
if (viewer) await import('../prepare.mjs');
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } });
await server.listen();
const host = 'http://127.0.0.1:' + server.httpServer.address().port;
const url = host + (viewer ? '/tools/creature-viewer/' : '/?sandbox=blank&lang=es');
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'] });
const slug = viewer ? 'viewer' : 'sandbox';
const rec = await startRecording(browser, {
  feature: 'resistance-01l', slug, issue: 1259, title: 'Resistance · ' + slug,
  description: 'Check the walking gate, its seams and the charge telegraph. Compare model draws at a fixed camera.',
  designDoc: 'docs/design/built/bosses/RESISTANCE.md', url, seed: viewer ? null : 42, navigate: false,
  viewport: { width: 960, height: 640 },
});
const p = rec.page, errors = [];
p.on('pageerror', e => errors.push(e.message));
const dir = rec.dir + '/proof/';
mkdirSync(dir, { recursive: true });
function save(name, url) {
  writeFileSync(dir + name + '.png', Buffer.from(url.split(',')[1], 'base64'));
}

async function turntable() {
  await p.waitForFunction(() => window.lab);
  await p.selectOption('#family', '1');
  await p.selectOption('#pick', 'resistance');
  await p.click('#act');
  await p.click('#orbit');
  await p.mouse.move(450, 260);
  await p.mouse.down();
  await p.mouse.move(370, 310);
  await p.mouse.up();
  await p.selectOption('#finish', '4');
  await p.reload();
  await p.waitForFunction(() => window.lab);
  if (await p.inputValue('#pick') !== 'resistance' || await p.inputValue('#finish') !== '4'
    || !(await p.textContent('#status')).includes('Propuesta')) throw Error('Selection lost after refresh');
  rec.element('Resistance proposal after refresh with frost');
  await rec.shot('reload');
  await p.setViewportSize({ width: 390, height: 844 });
  await p.selectOption('#finish', '0');
  await p.click('#still');
  await rec.shot('phone');
  await p.goto(url + '?manual');
  await p.waitForFunction(() => window.lab);
  rec.step('Sweep 48 headings at three elevations and render the six faces');
  const metrics = await p.evaluate(() => {
    const stats = [];
    for (const s of [0, 4, 5]) {
      const o = { id: 'resistance', s, finish: 0, w: 480, h: 320, iso: true, motion: 1 };
      stats.push({ s, ...lab.draw(o) });
      for (const pitch of [-0.76, 0, 0.76]) for (let i = 0; i < 48; i++)
        lab.draw({ ...o, pitch, yaw: i * Math.PI / 24, t: i / 16, w: 240, h: 160 });
    }
    const gl = lab.renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (gl.getError()) throw Error('WebGL error during sweep');
    return { gpu: dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL), stats };
  });
  const shot = async (label, options) => save(label, await p.evaluate(o => {
    lab.draw({ id: 'resistance', s: 5, w: 640, h: 520, yaw: 0, pitch: 0, finish: 0, zoom: 0.87, ...o });
    return lab.canvas.toDataURL();
  }, options));
  for (const s of [0, 4, 5]) await shot('compare-' + s, { s, yaw: 0.48, pitch: 0.19 });
  for (let i = 0; i < 8; i++) await shot('angle-' + i, { yaw: i * Math.PI / 4 });
  for (const dir of [-1, 1]) {
    await shot('vertical-' + dir, { pitch: dir * Math.PI / 2 });
    await shot('socket-' + dir, { pitch: -0.07, yaw: dir * 1.16, zoom: 0.52 });
  }
  for (const dir of [-1, 1]) {
    for (const pitch of [-0.7, 0.7]) await shot('tilt' + dir + '-' + pitch, { yaw: dir * 0.7, pitch });
    await shot('eye-' + dir, { yaw: dir * 0.5, pitch: 0.05, zoom: 0.55 });
    await shot('stride-' + dir, { yaw: dir * Math.PI / 2, t: 0.17, motion: 1 });
    await shot('feet-' + dir, { yaw: dir * 0.6, pitch: -0.45, t: 0.52, motion: 1 });
  }
  for (const t of [0.18, 1.49, 1.85, 2.45]) await shot('action-' + t, { t, motion: 1, yaw: 0.45, pitch: 0.2 });
  for (const finish of [4, 5]) await shot('finish-' + finish, { finish, yaw: -0.22, pitch: 0.08 });
  rec.element('Original, frozen 01L, proposed 01L, stride, warning, charge, recovery, frost and hit');
  return metrics;
}

async function sandbox() {
  await p.waitForFunction(() => window.S?.sb, null, { timeout: 60000 });
  rec.step('Load a floor-one room and spawn Resistance');
  const { images, ...report } = await p.evaluate(async () => {
    const { default: entry } = await import('/tools/creature-viewer/entries/bosses/resistance.ts');
    const { buildModel } = await import('/src/entities/enemies.ts');
    const { game: g, sb } = S;
    sb.load({ id: 'gate', floor: 1, seed: 42, rows: Array(15).fill('.'.repeat(27)),
      height: 6, player: [10, 0, 7], god: true, place: [2, 12].map(z => ({ at: [2, 0, z, 2, 5, z], block: 'frame' })) });
    sb.pause(true);
    g.frame = () => {};
    g.player.yaw = Math.PI / 2;
    g.player.pitch = -0.1;
    g.drawBackdrop();
    for (let n = 0; n < 250; n++) {
      g.chunks.update();
      if (g.chunks.prepareBackdrop(g.camera, 34) && g.chunks.meshes.blocks.size) break;
      await new Promise(resolve => setTimeout(resolve, 30));
    }
    if (!g.chunks.meshes.blocks.size) throw Error('Room did not load');
    sb.spawn('resistance', 3, 0, 7);
    const e = g.enemies.list.find(e => e.def === 'resistance');
    const v = g.enemies.viewOf(e.id), r = g.renderer, gl = r.getContext(), camera = g.camera;
    const base = buildModel({ ...e.spec, model: entry.before, surface: undefined }, e.tier, true);
    const images = {}, history = [], stats = [];
    const capture = () => { g.drawBackdrop(); return r.domElement.toDataURL(); };
    const aim = () => {
      const eye = g.player.eye, dx = e.body.x - eye.x, dz = e.body.z - eye.z;
      g.player.yaw = Math.atan2(-dx, -dz);
      g.player.pitch = Math.atan2(e.body.y + 0.88 - eye.y, Math.hypot(dx, dz));
    };
    for (let i = 1; i <= 420; i++) {
      sb.step(1);
      if (!e.alive) throw Error('Unexpected release');
      if (history.at(-1)?.state !== e.state) history.push({ i, state: e.state, move: e.move });
      if (i === 30) {
        aim();
        const a = v.group, b = base.group;
        const fingerprint = () => [e.body.x, e.body.y, e.body.z, e.body.hw, e.body.h, e.hp, e.pulse, e.timer, e.state].join('/');
        const initial = fingerprint();
        images.proposal = capture();
        b.position.copy(a.position); b.quaternion.copy(a.quaternion); b.scale.copy(a.scale);
        for (const key of ['legL', 'legR']) base.parts.get(key)[0].rotation.copy(v.parts.get(key)[0].rotation);
        a.parent.add(b);
        a.visible = false;
        images.before = capture();
        b.visible = false; a.visible = true;
        b.removeFromParent();
        if (initial !== fingerprint()) throw Error('Simulation changed during comparison');
        const eye = camera.position.clone();
        camera.position.x += 15;
        camera.lookAt(a.position);
        r.clear(); r.render(g.scene, camera);
        images.far = r.domElement.toDataURL();
        camera.position.copy(eye);
        aim(); capture();
        for (const model of [b, a]) {
          model.visible = true;
          r.clear(); r.render(model, camera);
          const { calls, triangles, points } = r.info.render;
          stats.push({ calls, triangles, points });
        }
      }
      if (!images[e.state] && (e.state === 'windup' ? e.pulse > 0.75 : i - history.at(-1).i === 3)) {
        aim();
        images[e.state] = capture();
      }
    }
    const near = (yaw, dist = 3.6, lift = 1.5) => {
      const eye = camera.position.clone(), turn = camera.quaternion.clone(), at = v.group.position, a = v.group.rotation.y + yaw;
      camera.position.set(at.x + Math.sin(a) * dist, at.y + lift, at.z + Math.cos(a) * dist);
      camera.lookAt(at.x, at.y + 0.85, at.z);
      camera.updateMatrixWorld();
      r.clear(); r.render(g.scene, camera);
      const image = r.domElement.toDataURL();
      camera.position.copy(eye); camera.quaternion.copy(turn);
      return image;
    };
    const run = (n, each) => {
      for (let i = 1; i <= n; i++) {
        sb.step(1);
        if (!e.alive) throw Error('Unexpected release');
        const last = forced.at(-1);
        if (last?.state !== e.state || last.stage !== e.stage) forced.push({ stage: e.stage, state: e.state, move: e.move });
        each?.(i);
      }
    };
    const forced = [];
    const home = () => {
      Object.assign(e.body, { x: g.player.body.x - 6, y: g.player.body.y, z: g.player.body.z, vx: 0, vz: 0 });
    };
    const pick = move => {
      for (let seq = 0; seq < 60; seq++) {
        home();
        Object.assign(e, { state: 'move', timer: 0, seq, move: -1, wishX: 0, wishZ: 0 });
        run(1);
        if (e.state === 'windup' && e.move === move) return;
      }
      throw Error('Move not reached: ' + move + JSON.stringify(forced.slice(-12)));
    };
    pick(1);
    let from;
    run(260, () => {
      if (e.state === 'windup' && e.pulse > 0.9) images.ram_windup = near(0.5);
      if (e.state === 'act') {
        from ??= e.body.x;
        if (Math.abs(e.body.x - from) > 2 && !images.ram_act) images.ram_act = near(0.9);
      }
      if (e.state === 'recover' && !images.ram_recover) images.ram_recover = near(-0.5);
    });
    if (!images.ram_act) throw Error('The forced ram did not run: ' + JSON.stringify(forced));
    home();
    const visible = () => v.halos.filter(h => h.visible).length;
    const states = { hostile: visible() };
    const colours = () => Array.from(v.group.children[0].geometry.getAttribute('color').array).join();
    const plain = colours();
    images.state_hostile = near(0.45);
    e.frozen = 0.5; run(2);
    images.state_frost = near(0.45);
    if (!v.frost || colours() === plain) throw Error('Frost did not reach the packed body');
    run(60);
    if (v.frost || colours() !== plain) throw Error('Thaw did not restore the packed body');
    e.flash = 0.2; run(1);
    images.state_hit = near(0.45);
    e.faction = 'self'; run(1);
    states.ally = visible();
    images.state_ally = near(0.45);
    e.faction = 'projection'; run(1);
    states.relapse = visible();
    if (colours() !== plain) throw Error('Relapse did not restore the packed body');
    if (states.hostile !== 2 || states.ally || states.relapse !== 2) throw Error(JSON.stringify(states));
    e.hp = e.maxHp * 0.1; run(1);
    e.hp = e.maxHp * 0.1;
    home();
    run(150);
    pick(1);
    run(200, () => {
      if (e.stage === 2 && e.state === 'windup' && e.pulse > 0.8 && !images.sit_windup) images.sit_windup = near(0.5);
      if (e.stage === 2 && e.body.y > g.player.body.y + 1 && !images.sit_drop) images.sit_drop = near(0.5);
    });
    if (!images.ram_recover || !images.sit_drop) throw Error('Missing poses: ' + JSON.stringify(forced));
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (gl.getError()) throw Error('WebGL error in room');
    return { images, forced, states, surface: e.spec.surface, history, stats, tier: e.tier, gpu: dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) };
  });
  for (const [name, data] of Object.entries(images)) save(name, data);
  rec.element('Resistance on floor 1', Object.keys(images).join(', '));
  if (!['windup', 'act', 'recover'].every(k => k in images)) throw Error(JSON.stringify(report.history));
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
