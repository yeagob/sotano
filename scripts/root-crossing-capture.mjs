import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const { encodeSeed } = await server.ssrLoadModule('/src/core/seed.ts');
const seed = encodeSeed(1);
const url = server.resolvedUrls.local[0] + '?test&seed=' + seed;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const rec = await startRecording(browser, { feature: 'visible-underground-roots', slug: 'single-root-crossing', issue: 579,
  title: 'The two ends of one root crossing a room', description: 'Seed 1, floor 1. Debug position at the same room tile, looking down and up at the two cut ends. The same entire column was root bark before carving.',
  seed, url, navigate: false, designDoc: 'docs/design/built/levels/README.md' });
try {
  const page = rec.page;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.S?.game?.floors.has(0), null, {timeout: 180000});
  await page.locator('#play').click();
  await page.evaluate(() => { const g = window.S.game; g.paused = true; if (!g.floors.has(1)) g.carve(1); });
  await page.addStyleTag({ content: 'body > :not(canvas#game) {visibility:hidden !important}' });
  for (const [label, pitch] of [['root-in-floor', -1.30], ['root-in-ceiling', 1.30]]) {
    await page.evaluate(pitch => {
      const g = window.S.game, p = g.player;
      p.body.x = 114.5; p.body.y = 136; p.body.z = 100.5;
      p.body.vx = p.body.vy = p.body.vz = 0;
      p.yaw = 0; p.pitch = pitch; p.walkPhase = 0;
      g.hands.scene.visible = false;
    }, pitch);
    await page.waitForTimeout(3000);
    rec.step(label);
    await rec.shot(label);
  }
  await rec.finish({result:'info', run:{floor:1, room:523, cell:[114,100], preCarveRootColumn:[135,143]}});
  console.log(rec.dir);
} catch (error) {
  await rec.finish({result:'fail', failure:String(error)});
  throw error;
} finally { await browser.close(); await server.close(); }
