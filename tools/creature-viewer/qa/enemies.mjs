import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { startRecording } from '../../../scripts/recording.mjs';
import '../prepare.mjs';

const [id, mode = 'viewer'] = process.argv.slice(2);
if (!/^[a-z-]+$/.test(id ?? '')) throw Error('Usage: node tools/creature-viewer/qa/enemies.mjs <id> [viewer|room]');
const room = mode === 'room';
const server = await createServer({ cacheDir: '.local/vite-enemies', server: { host: '127.0.0.1', port: 0, hmr: false } });
await server.listen();
const url = 'http://127.0.0.1:' + server.httpServer.address().port + (room ? '/?sandbox=blank&lang=es' : '/tools/creature-viewer/?manual');
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'] });
const rec = await startRecording(browser, {
  feature: id + '-01l', slug: mode, issue: 1259, title: id + ' · ' + mode,
  description: 'Six faces, quarters, eye close-ups, states, tiers and coats, then the real encounter',
  designDoc: 'docs/art/light-01l/README.md', url, seed: room ? 42 : null, navigate: false, viewport: { width: 960, height: 640 },
});
const p = rec.page, errors = [], dir = rec.dir + '/proof/', q = Math.PI / 2;
p.on('pageerror', e => errors.push(e.message));
mkdirSync(dir, { recursive: true });
const save = (name, data) => writeFileSync(dir + name + '.png', Buffer.from(data.split(',')[1], 'base64'));

async function turntable() {
  await p.waitForFunction(() => window.lab, null, { timeout: 30000 });
  const stats = await p.evaluate(id => [0, 5].map(s => lab.draw({ id, s, finish: 0, iso: true })), id);
  const shots = { '00-before': { s: 0, yaw: .6, pitch: .2 } };
  Object.entries({ front: [0, 0], back: [2 * q, 0], left: [q, 0], right: [-q, 0], top: [0, q - .001], bottom: [0, .001 - q] })
    .forEach(([name, [yaw, pitch]], i) => { shots['0' + (i + 1) + '-' + name] = { yaw, pitch }; });
  [[.7, .25], [-.7, .25], [2.4, .3], [-2.4, .3], [.6, .75], [-.6, -.5]].forEach(([yaw, pitch], i) => { shots['1' + i + '-turn'] = { yaw, pitch }; });
  [[.2, .1], [1.1, .1], [-1.1, .1], [.5, .7], [-.5, -.5]].forEach(([yaw, pitch], i) => { shots['2' + i + '-eyes'] = { yaw, pitch, focus: true, zoom: .45 }; });
  [.4, 1.3, 1.55, 1.85, 2.3, 2.8].forEach((t, i) => { shots['3' + i + '-act'] = { t, motion: 1, yaw: .6, pitch: .2, zoom: 1.2 }; });
  [1, 2, 3, 4, 5].forEach(finish => { shots['4' + finish + '-coat'] = { finish, yaw: -.6, pitch: .2, zoom: 1.2 }; });
  for (const [name, shot] of Object.entries(shots)) save(name, await p.evaluate(([id, { focus, ...o }]) => {
    const draw = { id, s: 5, finish: 0, w: 520, h: 440, zoom: 1, ...o };
    const { state } = lab.draw(draw);
    if (focus) {
      const eyes = lab.pool[5].view.parts.get('tell') ?? lab.pool[5].view.parts.get('eye'), at = lab.camera.position.clone().set(0, 0, 0), one = at.clone();
      for (const eye of eyes) at.add(eye.getWorldPosition(one));
      lab.camera.position.add(at.divideScalar(eyes.length));
      lab.renderer.render(lab.scene, lab.camera);
    }
    lab.canvas.title = state;
    return lab.canvas.toDataURL();
  }, [id, shot]));
  if (await p.evaluate(() => lab.renderer.getContext().getError())) throw Error('WebGL error');
  return { stats };
}

async function encounter() {
  await p.waitForFunction(() => window.S?.sb, null, { timeout: 60000 });
  const { images, ...report } = await p.evaluate(async id => {
    const { default: entry } = await import('/tools/creature-viewer/entries/enemies/' + id + '.ts');
    const { buildModel } = await import('/src/entities/enemies.ts');
    const { game: g, sb } = S;
    sb.load({ id: 'stage', floor: 1, seed: 42, rows: Array(15).fill('.'.repeat(27)), height: 6, player: [9, 0, 7], god: true,
      place: [2, 12].map(z => ({ at: [2, 0, z, 2, 5, z], block: 'frame' })) });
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
    sb.spawn(id, 5, 0, 7);
    const e = g.enemies.list.find(e => e.def === id), v = g.enemies.viewOf(e.id), a = v.group;
    const r = g.renderer, camera = g.camera, images = {}, history = [];
    const base = buildModel({ ...e.spec, model: entry.before, surface: undefined }, e.tier, true, true);
    const eye = name => {
      const from = g.player.eye, dx = e.body.x - from.x, dz = e.body.z - from.z;
      g.player.yaw = Math.atan2(-dx, -dz);
      g.player.pitch = Math.atan2(e.body.y + e.body.h / 2 - from.y, Math.hypot(dx, dz));
      g.drawBackdrop();
      images[name] = r.domElement.toDataURL();
    };
    const orbit = (name, yaw, far = 2.2, up = .9) => {
      eye(name);
      const heading = a.rotation.y + yaw;
      camera.position.set(a.position.x + far * Math.sin(heading), a.position.y + up, a.position.z + far * Math.cos(heading));
      camera.lookAt(a.position.x, a.position.y + e.body.h / 2, a.position.z);
      r.clear(); r.render(g.scene, camera);
      images[name] = r.domElement.toDataURL();
    };
    let last = '', shown = 0;
    for (let i = 1; i <= 900; i++) {
      sb.step(1);
      if (!e.alive && (id === 'panic' || id === 'alarm') && /^(swell|relay)/.test(last)) { history.push(i + ' burst'); break; }
      if (!e.alive) throw Error('Unexpected release');
      const label = (e.hidden ? 'hidden' : e.state) + (e.armed ? '-armed' : '') + (e.pulse > .85 ? '-hot' : id === 'gloom' && e.pulse > .4 ? '-rain' : '');
      if (label !== last && history.length < 40) history.push(i + ' ' + label);
      last = label;
      if (e.hidden || e.spawning > 0) continue;
      if (++shown === 25) {
        eye('00-new'); orbit('02-front', .5); orbit('03-back', 2.6); orbit('04-side', -1.4); orbit('05-far', .4, 9, 2);
        base.group.position.copy(a.position); base.group.quaternion.copy(a.quaternion); base.group.scale.copy(a.scale);
        a.parent.add(base.group); a.visible = false;
        orbit('01-before', .5);
        base.group.removeFromParent(); a.visible = true;
      }
      if (shown > 25 && Object.keys(images).length < 12 && !images['1-' + label]) orbit('1-' + label, .5);
      if (e.spec.split && shown === 700) {
        const [x, y, z] = [e.body.x, e.body.y, e.body.z];
        g.hurtEnemy(e, 1, 0, 0);
        sb.step(50);
        const kin = g.enemies.list.filter(k => k.alive && e.spec.split.includes(k.def));
        if (kin.length !== e.spec.split.length) throw Error('Split did not happen');
        a.position.set(x, y, z);
        orbit('2-split', .5, 2.6);
        history.push(i + ' split ' + kin.map(k => k.def).join(' '));
        break;
      }
      if (id === 'autopilot' && shown === 60) {
        const l = Math.hypot(e.body.vx, e.body.vz) || 1;
        g.player.body.x = e.body.x + e.body.vx / l * 2.6; g.player.body.z = e.body.z + e.body.vz / l * 2.6;
      }
    }
    if (r.getContext().getError()) throw Error('WebGL error in room');
    return { images, history };
  }, id);
  for (const [name, data] of Object.entries(images)) save(name, data);
  return report;
}

try {
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const report = await (room ? encounter() : turntable());
  if (errors.length) throw Error(errors.join(', '));
  rec.element(id + ' 01L', mode);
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
