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
  await p.click('#looks button:last-child');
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
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (gl.getError()) throw Error('WebGL error in room');
    return { images, history, stats, tier: e.tier, gpu: dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) };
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
  console.log(rec.relativeDir, report);
  await rec.finish({ result: 'pass', run: report });
} catch (e) {
  console.error(e);
  await rec.finish({ result: 'fail', failure: e.message });
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
