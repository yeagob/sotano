// Run: CHROMIUM_EXECUTABLE=/path/to/chromium node scripts/test-practice-guide-real.mjs
// Starts the real game and walks the branch's normal page-turn API with deterministic room entry events.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const out = '.local/recordings/practice-guide';
mkdirSync(out, { recursive: true });
try {
  for (const lang of ['en', 'es']) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 720 } });
    const requested = new Set();
    page.on('request', request => { if (request.url().includes('/book/practices/')) requested.add(request.url()); });
    await page.addInitScript(() => localStorage.setItem('the-roots.meta', JSON.stringify({
      v:3, staircase:false, roots:{page:6}, achievements:{}, counts:{}
    })));
    await page.goto(server.resolvedUrls.local[0] + `?lang=${lang}&seed=S2AA-AABL`, { waitUntil: 'domcontentloaded' });
    await page.locator('#loading.hide').waitFor({ state: 'attached', timeout: 120000 });
    await page.locator('#play').click({ timeout: 60000 });
    await page.waitForFunction(() => window.S?.game?.input.playing, null, { timeout: 120000 });
    assert.equal(requested.size, 0, 'practice assets are not needed before reaching the catalogue');
    const measurements = await page.evaluate(async () => {
      const { GUIDE_PAGES } = await import('/src/content/book/achievement-guide.ts');
      const { PRACTICE_GUIDE_START, PRACTICE_GUIDE_PAGES } = await import('/src/content/book/practice-guide.ts');
      const g = window.S.game, keeper = g.roots, book = keeper.book;
      g.frame = () => {};
      const lap = () => {
        for (const room of [...book.layout.ring.slice(1), book.layout.ring[0]]) book.enterRoom(room);
      };
      book.enterRoom(book.layout.ring[0]);
      for (let n = 0; n <= GUIDE_PAGES; ++n) lap();
      const first = book.shown;
      assertTarget(first, PRACTICE_GUIDE_START);
      async function wall(id) {
        const { loadBook, readingBook, panelAt, ROOM_KEYS, SIDES } = await import('/src/content/book/index.ts');
        const { locale } = await import('/src/i18n/index.ts');
        const model = readingBook(loadBook(locale()));
        await keeper.preload();
        for (const room of ROOM_KEYS) for (const side of SIDES) {
          const panel = panelAt(model, book.shown, room, side, keeper.variant);
          if (panel.id !== id) continue;
          await g.tablets.show(room, side, panel, book.shown);
          const slot = g.tablets.slots.get(`${room}:${side}`);
          for (let i=0; i<30 && g.tablets.shownAt(room,side)?.panel.id !== id; ++i) {
            await new Promise(resolve => setTimeout(resolve, 50));
          }
          assertTarget(g.tablets.shownAt(room,side)?.panel.id, id);
          return slot.canvas.toDataURL('image/png');
        }
        throw new Error('not found: ' + id);
      }
      function assertTarget(a, b) { if (a !== b) throw new Error(`${a} !== ${b}`); }
      const firstImage = await wall('practice-guide-acceptance');
      for (let n=1; n<PRACTICE_GUIDE_PAGES; ++n) {
        lap();
        await keeper.preload();
      }
      const last = book.shown;
      const lastImage = await wall('practice-guide-lend-a-hand');
      lap();
      assertTarget(book.authoredPage(book.shown), 7);
      return { first, last, authored: book.authoredPage(book.shown), firstImage, lastImage };
    });
    assert.equal(measurements.last - measurements.first, 4);
    assert.equal(measurements.authored, 7);
    for (const [k, data] of Object.entries({ first: measurements.firstImage, last: measurements.lastImage })) {
      writeFileSync(`${out}/${k}-${lang}.png`, Buffer.from(data.split(',')[1], 'base64'));
    }
    assert.equal(requested.size, 5);
    assert.ok([...requested].every(url => url.includes(`/book/practices/${lang}/`)));
    await page.close();
  }
  console.log('PASS real walls: tutorial → achievement guide → first/last practice → authored page 7; only 5 current-language atlases requested.');
} finally {
  await browser.close();
  server.httpServer.closeAllConnections();
  await server.close();
}
