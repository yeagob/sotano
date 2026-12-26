// Staged material study only. Spawned actors and a detached camera bypass live gameplay.
// See LIGHTING.md §5 for the player-view check. Start with a disposable browser
// profile; the only altered runtime value between each pair is this actor's skin finish.
// CHROMIUM_PATH may name an installed Chromium. PLAYWRIGHT_BROWSERS_PATH follows Playwright.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const seed = '4EAAAZGP';
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' });
let browser, rec;
try {
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
  const url = server.resolvedUrls.local[0] + '?test&lang=es&seed=' + seed;
  rec = await startRecording(browser, { url, seed, navigate: false, issue: 1281, feature: 'being-light',
    slug: 'floor-zero-pigment', title: 'The Roots: 01L skin in the first room',
    description: 'Fixed-camera gameplay stills; unchanged room/fire/friendly lights, beside the same door.',
    designDoc: 'docs/art/LIGHTING.md', viewport: { width: 720, height: 540 } });
  const page = rec.page, errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (/shader error|VALIDATE_STATUS false/i.test(m.text())) errors.push(m.text()); });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.S?.game?.floors.has(0), null, { timeout: 180000 });
  await page.locator('#play').first().click();
  if (await page.locator('#play-new').first().isVisible().catch(() => false)) await page.locator('#play-new').first().click();
  await page.evaluate(async () => {
    const g = window.S.game;
    g.paused = true; g.frame = () => {}; g.drawBackdrop();
    for (let i = 0; i < 200; i++) {
      g.chunks.update();
      if (g.chunks.prepareBackdrop(g.camera, 34) && g.chunks.meshes.blocks.size) return;
      await new Promise(r => setTimeout(r, 25));
    }
    throw Error('Floor-0 chunks not ready');
  });
  for (const id of ['wonder', 'mossling', 'cinderwalker']) {
    const pair = await page.evaluate(id => {
      const g = window.S.game, [x, y, z] = g.floors.get(0).spawn;
      const prev = window.reviewLightActor;
      if (prev) { g.enemies.viewOf(prev.id).group.visible = false; prev.hidden = true; }
      const e = g.sandboxSpawn(id, x + .12, y + .05, z + 1.6);
      window.reviewLightActor = e;
      e.face = .22; e.hold = 1e6;
      g.enemies.draw(e); g.drawBackdrop(); g.objectScan = 0; g.presentRoomLighting();
      const v = g.enemies.viewOf(e.id), a = v.group, cam = g.camera, render = g.renderer;
      if (!g.roomLight.enabled || !g.lightObject || !v.facetFinish) throw Error('Expected real room and creature materials');
      // Keep every detail in frame, regardless of how big the collision box is.
      a.updateWorldMatrix(true, true);
      const lo = cam.position.clone().set(Infinity, Infinity, Infinity), hi = lo.clone().multiplyScalar(-1);
      const point = cam.position.clone();
      a.traverse(o => {
        if (!o.isMesh || !o.visible) return;
        const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) { point.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); lo.min(point); hi.max(point); }
      });
      const centre = lo.clone().add(hi).multiplyScalar(.5), size = hi.clone().sub(lo);
      const radius = Math.max(size.x * .72, size.y, size.z * .7) * 1.48, yaw = a.rotation.y + .37;
      cam.position.copy(centre).add(point.set(Math.sin(yaw) * radius, radius * .25, Math.cos(yaw) * radius));
      cam.lookAt(centre); cam.updateMatrixWorld(true);
      g.roomLight.update(cam.position.x, cam.position.y, cam.position.z); g.updateDynamicLights();
      const frame = mode => {
        v.facetFinish.value = mode; render.clear(); render.render(g.scene, cam);
        return { png: render.domElement.toDataURL(), calls: render.info.render.calls, triangles: render.info.render.triangles,
          slots: [...g.dynamicLights.slots.col, ...g.dynamicLights.slots.pos] };
      };
      return { before: frame(0), after: frame(1) };
    }, id);
    if (JSON.stringify(pair.before.slots) !== JSON.stringify(pair.after.slots) ||
      pair.before.calls !== pair.after.calls || pair.before.triangles !== pair.after.triangles) throw Error(id + ': light/geometry budget changed');
    for (const [mode, f] of Object.entries(pair)) {
      writeFileSync(join(rec.dir, id + '-' + mode + '.png'), Buffer.from(f.png.split(',')[1], 'base64'));
    }
    rec.element(id, pair.after.calls + ' scene draws, ' + pair.after.triangles + ' triangles; identical light-slot values');
  }
  if (errors.length) throw Error(errors.join('\n'));
  await rec.finish({ result: 'pass' }); console.log(rec.dir);
} catch (e) {
  await rec?.finish({result: 'fail', failure: String(e)}); throw e;
} finally { await browser?.close(); await server.close(); }
