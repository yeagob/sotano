import { chromium, devices } from 'playwright';
import { createServer } from 'vite';
import { writeFileSync } from 'node:fs';
import { startRecording } from '../../../../scripts/recording.mjs';

const phone = process.argv.includes('--phone');
const seed = '4EAAAZGP';
const cast = {
  bubbler: [3, .85], chirper: [1, .55], cinderwalker: [7, 0], delver: [1, 0], drifter: [5, .95], ferryback: [3, .4], huddler: [9, 0],
  inkmite: [5, .6], leafling: [2, .8], mossling: [0, 0], rootling: [0, 0], 'star-mite': [4, .9], wonder: [2, .85],
};
const only = process.argv.slice(2).filter(id => id in cast);
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0] + '?test&lang=es&seed=' + seed;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
const rec = await startRecording(browser, { feature: 'imagination-a', slug: phone ? 'floors-phone' : 'floors', issue: 1315, url, seed,
  title: '01L and Prism A on their own floors', description: 'Player camera in real rooms with their own light. Only the creature visuals change.',
  designDoc: 'docs/art/light-01l/transcendence-a/README.md', navigate: false,
  ...(phone ? { context: devices['iPhone 14 landscape'] } : { viewport: { width: 1280, height: 720 } }) });
const page = rec.page, errors = [], result = {};
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (/shader error|VALIDATE_STATUS false/i.test(m.text())) errors.push(m.text()); });
try {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.S?.game?.dressing && window.S.game.floors?.has(0), null, { timeout: 180000 });
  await page.locator('#play').first().click();
  if (await page.locator('#play-new').first().isVisible().catch(() => false)) await page.locator('#play-new').first().click();
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const g = S.game; g.player.invulnT = 1e9; g.hands.scene.visible = false; g.frame = () => {}; });
  for (const id of only.length ? only : Object.keys(cast)) {
    const [floor, rise] = cast[id];
    rec.step('Floor ' + floor + ' ' + id);
    const out = await page.evaluate(async ({ id, floor, rise }) => {
      const g = S.game;
      if (!g.floors.has(floor)) g.carve(floor);
      const { planRoomDressing } = await import('/src/render/dressing-plan.ts');
      const room = g.floors.get(floor).rooms.map(r => ({ r, p: planRoomDressing(r, g.world) }))
        .filter(o => o.r.type !== 'boss' && (floor === 0 || o.p.lamps.length)).sort((a, b) => b.r.w * b.r.d - a.r.w * a.r.d)[0].r;
      const solid = (x, y, z) => g.world.get(Math.floor(x), Math.floor(y), Math.floor(z)) !== 0;
      let spot = null;
      for (let x = room.x0 + 1; x < room.x0 + room.w - 1; x++) for (let z = room.z0 + 1; z < room.z0 + room.d - 5; z++) {
        let ok = true;
        for (let k = 0; k < 5 && ok; k++) {
          ok = solid(x, room.y0 - 1, z + k);
          for (let h = 0; h < 3; h++) for (const side of [-1, 0, 1]) if (solid(x + side, room.y0 + h, z + k)) ok = false;
        }
        const score = Math.hypot(x - room.x0 - room.w / 2, z - room.z0 - room.d / 2);
        if (ok && (!spot || score < spot.score)) spot = { x, z, score };
      }
      if (!spot) throw Error('No clear spot on floor ' + floor);
      const p = g.player, x = spot.x + .5, y = room.y0 + .01, z = spot.z + .5;
      p.spawnAt(x, y, z);
      p.yaw = Math.PI;
      const wide = id === 'drifter' || id === 'ferryback' ? 1.95 : id === 'wonder' || id === 'leafling' ? 1.6 : 1.35;
      p.pitch = Math.atan2(rise + .3 - 1.6, wide);
      const e = g.sandboxSpawn(id, x, y + rise, z + wide);
      e.hold = 1e6; e.face = Math.PI + .5;
      for (let i = 0; i < 400; i++) {
        g.drawBackdrop();
        g.chunks.update();
        if (g.chunks.prepareBackdrop(g.camera, 34) && g.chunks.meshes.blocks.size) break;
        await new Promise(r => setTimeout(r, 25));
      }
      e.body.x = x; e.body.y = y + rise; e.body.z = z + wide;
      g.enemies.draw(e); g.objectScan = 0; g.presentRoomLighting();
      const v = g.enemies.viewOf(e.id), rich = (await import('/src/content/creatures/transcended/' + id + '.ts')).default();
      v.group.position.set(x, y + rise, z + wide);
      v.group.rotation.y = Math.PI + .5;
      const own = v.group.children.map(c => [c, c.visible]);
      v.group.add(rich.group);
      const frame = prism => {
        rich.group.visible = prism;
        for (const [c, seen] of own) c.visible = !prism && seen;
        g.drawBackdrop();
        g.renderer.clear(); g.renderer.render(g.scene, g.camera);
        const { calls, triangles } = g.renderer.info.render;
        return { png: g.renderer.domElement.toDataURL(), calls, triangles };
      };
      frame(false);
      const pair = [frame(false), frame(true)];
      v.group.remove(rich.group); rich.dispose();
      e.alive = false; v.group.visible = false; e.hidden = true;
      return { pair, lit: g.roomLight?.enabled };
    }, { id, floor, rise });
    out.pair.forEach((f, i) => writeFileSync(`${rec.dir}/${id}-${i ? 'prism' : 'light'}.png`, Buffer.from(f.png.split(',')[1], 'base64')));
    result[id] = { floor, scene: out.pair.map(({ calls, triangles }) => ({ calls, triangles })) };
    rec.element(id, 'floor ' + floor);
    if (errors.length) throw Error(errors.join('\n'));
  }
  console.log(rec.dir, JSON.stringify(result));
  await rec.finish({ result: 'pass', run: result });
} catch (error) {
  console.error(error.message);
  await rec.finish({ result: 'fail', failure: error.message });
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
