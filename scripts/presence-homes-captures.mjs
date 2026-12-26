import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const only = process.argv.slice(2), seed = process.env.HOMES_SEED ?? '4EAAAZGP', out = 'docs/design/built/presences/homes/';
const server = await createServer({ cacheDir: '.local/vite-homes', server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0] + '?test&lang=es&seed=' + seed;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'] });
const rec = await startRecording(browser, {
  feature: 'presence-homes', slug: 'homes', issue: 1283, title: 'The ten homes of the Presences',
  description: 'Each home in the real world of a new run, with the game lights.', designDoc: 'docs/architecture/PRESENCE-HOMES.md', url, seed, navigate: false,
  viewport: { width: 1280, height: 800 },
});
const p = rec.page, errors = [], proof = rec.dir + '/proof/';
mkdirSync(proof, { recursive: true });
mkdirSync(out, { recursive: true });
p.setDefaultTimeout(240000);
p.on('pageerror', e => errors.push(e.message));
p.on('console', m => { if (/shader error|VALIDATE_STATUS false/i.test(m.text())) errors.push(m.text()); });

async function frame(id, open) {
  return p.evaluate(async ({ id, open }) => {
    const g = window.S.game, t = g.dw.terrain;
    const { homeSites, presenceHomes } = await import('/src/world/presence-homes.ts');
    const { HomeFittings } = await import('/src/render/home-fittings.ts');
    window.fittings ??= new HomeFittings(g.dungeonRoot, presenceHomes(t), t.surfaceY, (x, y, z) => g.world.get(x, y, z), m => { g.roomLight?.attach(m); g.dynamicLights.attach(m); });
    const site = homeSites(t).find(s => s.id === id), home = presenceHomes(t).find(h => h.id === id);
    if (open) for (const c of site.door) g.world.set(c.x, c.y, c.z, 0);
    g.teleport(site.at.x + 0.5, site.at.y, site.at.z + 0.5);
    if (site.place === 'tree') for (let i = 0; i < 3; i++) g.growStory(i);
    const solid = (x, y, z) => g.solid(Math.floor(x), Math.floor(y), Math.floor(z));
    const props = home.props.map(q => ({ x: q.x + 0.5 + q.fx * 0.6, y: t.surfaceY + q.d + 1.2, z: q.z + 0.5 + q.fz * 0.6, fx: q.fx, fz: q.fz }));
    const mid = ['x', 'y', 'z'].map(k => props.reduce((n, q) => n + q[k], 0) / props.length);
    const views = [], chests = Object.values(t.biomes.outerLandmarks).flatMap(l => l.chests);
    const reach = site.place === 'tree' ? 11 : site.place === 'road' ? 9 : id === 'child' ? 9 : id === 'elder' || id === 'cartographer' ? 5 : 7;
    for (let dx = -reach; dx <= reach; dx++) for (let dz = -reach; dz <= reach; dz++) for (let dy = -2; dy <= 2; dy++) {
      const x = Math.floor(mid[0]) + dx + 0.5, z = Math.floor(mid[2]) + dz + 0.5, y = site.at.y + dy;
      if (!solid(x, y - 1, z) || solid(x, y, z) || solid(x, y + 1, z)) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => solid(x + a, y + 1.5, z + b))) continue;
      if (id === 'boundary' && x !== Math.floor(mid[0]) + 0.5) continue;
      if (chests.some(c => Math.hypot(c.x + 0.5 - x, c.z + 0.5 - z) < 2.6)) continue;
      const eye = [x, y + 1.62, z];
      let score = 0;
      for (const q of props) {
        const clear = Array.from({ length: 30 }, (_, k) => k / 30).every(k => !solid(eye[0] + (q.x - eye[0]) * k, eye[1] + (q.y - eye[1]) * k, eye[2] + (q.z - eye[2]) * k));
        const far = Math.hypot(q.x - x, q.z - z), facing = ((x - q.x) * q.fx + (z - q.z) * q.fz) / far;
        if (clear) score += 3 + facing - Math.max(0, 2.4 - far);
      }
      const want = reach * 0.75, d = Math.hypot(mid[0] - x, mid[2] - z);
      views.push({ x, y, z, score: score / props.length * 3 - Math.abs(d - want) * 0.5 });
    }
    views.sort((a, b) => b.score - a.score);
    const v = views[0];
    if (!v) throw Error('No view of ' + id);
    g.castleResidents?.clear(); g.castleResidents = null;
    const spot = site.points.find(q => q.name === 'corner' || (id === 'boundary' && q.name === (open ? 'inside' : 'look-out'))) ?? site.points.filter(q => !q.behindDoor || open).map(q => ({ ...q, d: Math.hypot(q.x + 0.5 - v.x, q.z + 0.5 - v.z) })).filter(q => q.d > 3).sort((a, b) => b.d - a.d)[open ? 0 : Math.min(1, site.points.length - 2)] ?? site.points[0];
    g.teleport(v.x, v.y, v.z);
    window.being && (window.being.alive = false, g.enemies.viewOf(window.being.id) && (g.enemies.viewOf(window.being.id).group.visible = false));
    const e = window.being = g.sandboxSpawn(id, spot.x + 0.5, spot.y, spot.z + 0.5);
    e.body.y = spot.y; e.room = -1; e.spawning = 0; e.hidden = false;
    e.face = Math.atan2(v.x - e.body.x, v.z - e.body.z);
    const eye = g.player.eye;
    g.player.yaw = Math.atan2(-(mid[0] - eye.x), -(mid[2] - eye.z));
    g.player.pitch = Math.atan2(mid[1] - 0.2 - eye.y, Math.hypot(mid[0] - eye.x, mid[2] - eye.z));
    g.hands.scene.visible = false;
    window.fittings.update(1, site.at.x, site.at.y, site.at.z);
    g.enemies.lastDt = 1 / 60; g.enemies.eye = g.player.eye;
    g.drawBackdrop();
    for (let i = 0; i < 900; i++) {
      g.chunks.update();
      if (g.chunks.prepareBackdrop(g.camera, 60) && g.chunks.meshes.blocks.size) break;
      await new Promise(r => setTimeout(r, 25));
    }
    for (let i = 0; i < 40; i++) g.enemies.draw(e);
    for (let i = 0; i < 20; i++) { g.time += 0.1; g.objectScan = 0; g.drawBackdrop(); }
    window.fittings.update(0.1, site.at.x, site.at.y, site.at.z);
    window.fittings.lightsInto(g.dynamicLights.candidates);
    g.presentRoomLighting(); g.updateDynamicLights();
    const r = g.renderer;
    r.clear(); r.render(g.scene, g.camera);
    const image = r.domElement.toDataURL();
    const boxes = [];
    g.dungeonRoot.traverse(o => { if (o.name === 'home-' + id) boxes.push(o.count); });
    return { image, info: { view: [v.x, v.y, v.z], boxes, triangles: boxes.reduce((n, k) => n + k * 12, 0), gl: r.getContext().getError() } };
  }, { id, open });
}

try {
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.S?.game?.floors.has(0));
  await p.locator('#play').first().click();
  if (await p.locator('#play-new').first().isVisible().catch(() => false)) await p.locator('#play-new').first().click();
  await p.evaluate(() => { const g = window.S.game; g.paused = true; g.frame = () => {}; });
  const all = ['gardener', 'mender', 'child', 'elder', 'cartographer', 'listener', 'echo', 'boundary', 'trickster', 'wanderer'];
  const report = {};
  for (const id of only.length ? only : all) for (const open of id === 'boundary' ? [false, true] : [false]) {
    const name = id + (open ? '-open' : '');
    const { image, info } = await frame(id, open);
    writeFileSync(proof + name + '.png', Buffer.from(image.split(',')[1], 'base64'));
    execFileSync('convert', [proof + name + '.png', '-quality', '95', out + name + '.webp']);
    report[name] = info;
    rec.element(id, JSON.stringify(info));
    console.log(name, JSON.stringify(info));
  }
  if (errors.length) throw Error(errors.join('\n'));
  await rec.finish({ result: 'pass', run: report });
} catch (e) {
  console.error(e);
  await rec.finish({ result: 'fail', failure: String(e) });
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
