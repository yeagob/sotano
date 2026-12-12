import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const { encodeSeed } = await server.ssrLoadModule('/src/core/seed.ts');
const seed = encodeSeed(42);
const url = server.resolvedUrls.local[0] + '?test&seed=' + seed;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const rec = await startRecording(browser, { feature: 'central-temple', slug: 'court-and-descent', seed, url,
  title: 'The Roots — central temple', description: 'Fixed cameras in the generated fifth-floor crown before and after the stone seal opens.',
  designDoc: 'docs/design/built/levels/floors/TREE-OF-LIFE.md', navigate: false });
try {
  const page = rec.page;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.S?.game?.floors.has(0), null, {timeout: 180000});
  await page.locator('#play').first().click();
  if (await page.locator('#play-new').first().isVisible().catch(() => false)) await page.locator('#play-new').first().click();
  await page.addStyleTag({ content: 'body > :not(canvas#game) {visibility:hidden !important}' });
  await page.evaluate(() => {
    const g = window.S.game;
    for (let k = 1; k <= 6; k++) if (!g.floors.has(k)) g.carve(k);
    g.player.invulnT = 1e9;
    // The camera is staged, but lighting, cracks and world meshes keep running.
  });
  const point = async (from, to) => page.evaluate(({from,to}) => {
    clearInterval(window.templeView);
    const g = window.S.game, p = g.player, h = g.floors.get(5).hole;
    const tick = () => {
      const encounter = g.bossRooms.get(5);
      if (encounter && !encounter.spawned) encounter.wake = 3600;
      p.body.x = h.x + h.size / 2 + from[0]; p.body.y = h.yTop + 1 + from[1]; p.body.z = h.z + h.size / 2 + from[2];
      p.body.vx = p.body.vy = p.body.vz = 0;
      const dx = to[0] - from[0], dy = to[1] - from[1] - 1.6, dz = to[2] - from[2];
      p.yaw = Math.atan2(-dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      g.hands.scene.visible = false;
    };
    tick(); window.templeView = setInterval(tick, 16);
  }, {from,to});
  for (const [label, from, to] of [
    ['entrance', [0, 0.1, 11], [0, 1, -3]],
    ['court', [9, 4.1, 8], [-1, 0, -2]],
    ['seal', [0, 5.5, 6.7], [0, 0, 0]],
    ['root-gallery', [13, 0.1, 6], [18, 3.5, 0]],
    ['distance', [-19, 1.1, 3], [0, 0, 0]],
  ]) {
    await point(from, to); await page.waitForTimeout(1400); rec.step(label); await rec.shot(label);
  }
  await point([7, 4.5, 6], [0, 0, 0]);
  const cdp = await rec.context.newCDPSession(page);
  for (const type of ['achromatopsia', 'protanopia', 'deuteranopia', 'tritanopia']) {
    await cdp.send('Emulation.setEmulatedVisionDeficiency', { type });
    await page.waitForTimeout(300);
    rec.step(type); await rec.shot(type);
  }
  await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' });
  await page.evaluate(() => {
    const g = window.S.game;
    g.crackHole(g.floors.get(5).hole, 0.9);
  });
  await page.waitForTimeout(600); rec.step('fractured stone'); await rec.shot('fractured-seal');
  await page.evaluate(async () => {
    const {openHole} = await import('/src/world/floor.ts');
    const g = window.S.game, hole = g.floors.get(5).hole;
    openHole(g.dw, hole);
    if (g.dw.solid(hole.x + 5, hole.yTop, hole.z + 5)) throw Error('The circular shaft stayed closed');
  });
  await point([7, 3.7, 5], [0, -4, 0]); await page.waitForTimeout(1800); rec.step('open shaft'); await rec.shot('open-shaft');
  await point([-4, -15.9, 1], [1, -6, 0]); await page.waitForTimeout(1400); rec.step('landing'); await rec.shot('landing');
  await rec.finish({result:'pass', run:{floor:5, seed:42, debugCamera:true, debugOpen:true}});
  console.log(rec.dir);
} catch(error) {
  await rec.finish({result:'fail',failure:String(error)}); throw error;
} finally { await browser.close(); await server.close(); }
