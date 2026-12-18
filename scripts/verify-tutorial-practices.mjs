/** Browser smoke test for the production wall renderer and the Escape route taught on page 4 (the capture script checks Tab). */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const seed = 'S2AA-AABL';
const url = base + '?lang=es&seed=' + seed;
const rec = await startRecording(browser, {
  feature: 'tutorial-practices', slug: 'verify-page-4', issue: 911, viewport: { width:1280, height: 800 }, url, seed, navigate: false,
  title: 'Verify the bilingual Practices tutorial',
  description: 'Check the book gallery for overflows and missing images, open the real first wall and verify the Escape route. The capture test independently checks the Tab route.',
  designDoc: 'docs/design/built/levels/roots/TUTORIAL-PAGES.md',
});
let failure;
try {
  const page = rec.page;
  await page.goto(base + '?gallery=book&page=4&view=panels&scale=1');
  await page.waitForFunction(() => window.__book, null, { timeout: 120000 });
  const result = await page.evaluate(() => ({
    ...window.__book,
    count: document.querySelectorAll('canvas[data-panel]').length,
  }));
  assert.deepEqual(result, { overflow: [], missing: {}, count: 44 });
  rec.step('Verified 44 wall renders in both languages with zero overflow or missing images');
  await rec.shot('bilingual-gallery');

  await page.addInitScript(() => localStorage.setItem('the-roots.meta', JSON.stringify({
    v: 3, staircase: false, roots: { page: 4 }, achievements: {}, counts: {},
  })));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.locator('#loading.hide').waitFor({ state: 'attached', timeout: 120000 });
  await page.locator('#play').click({ timeout: 60000 });
  await page.waitForFunction(() => {
    const g = window.S?.game;
    return g?.input.playing && g.tablets?.shownAt('roots-hall', 'north')?.panel.id === '4-hall-n';
  }, null, { timeout: 120000 });
  const seen = await page.evaluate(() => window.S.game.tablets.shownAt('roots-hall', 'north'));
  assert.equal(seen.panel.title, 'Tus prácticas');
  assert.match(seen.panel.image, /^training\/es\//);
  rec.element('wall', seen.panel.title);
  rec.step('Loaded page 4 through the real saved Roots progress and verified the opening wall');
  await page.keyboard.press('Escape');
  await page.locator('button[data-tab="items"]').click();
  await page.locator('#overlay[data-tab="items"] #inventory').waitFor({ state: 'visible', timeout: 30000 });
  rec.step('Opened Practices via Escape and its tab');
  const stats = page.locator('#inventory summary[data-id="stats"]');
  assert.equal(await stats.textContent(), 'Estadísticas');
  const statsOpen = () => stats.evaluate(node => node.parentElement.open);
  const startedOpen = await statsOpen();
  await stats.click();
  assert.equal(await statsOpen(), !startedOpen);
  const chakras = page.locator('#inventory summary[data-id="chakras"]');
  assert.equal(await chakras.textContent(), 'Chakras');
  await chakras.click();
  assert.equal(await chakras.evaluate(node => node.parentElement.open), true);
  assert.equal(await page.locator('#inventory .chakras li').count(), 7);
  rec.step('Toggled Statistics and opened the seven-chakra panel');
  await rec.shot('real-practices-state');
} catch (error) {
  failure = error;
  throw error;
} finally {
  await rec.context.close();
  console.log(JSON.stringify(await rec.finish({ result: failure ? 'fail' : 'pass', failure: failure?.message })));
  await browser.close();
  server.httpServer.closeAllConnections();
  await server.close();
}
