// Standalone UI contract; the eligibility/real Sun-leap test belongs to the award site.
import assert from 'node:assert/strict';
import { startRecording } from './recording.mjs';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE || undefined});
  for (const [lang, width, height, eligible] of [['es', 960, 540, true], ['en', 320, 568, true], ['es', 667, 375, true], ['en', 960, 540, false]]) {
    const recordedBrowser = {newContext: options => browser.newContext({...options, reducedMotion: 'reduce', hasTouch: width < 800})};
    const rec = await startRecording(recordedBrowser, {feature:'platinum-coda', slug:lang+'-'+width+(eligible?'-platinum':'-ordinary'),
      title:'Sun epilogue on '+width+'x'+height, description:'Exercise the real ending component with an explicit presentation flag, including the negative control.',
      issue:939, designDoc:'docs/design/built/levels/totality/ILLUMINATION.md', viewport:{width,height},
      url:server.resolvedUrls.local[0]+'coda-test.html', navigate:false});
    const page = rec.page;
    try {
      // Only the canvas/light underneath the real component is substituted. No debug route in the game bundle.
      await page.route('**/coda-test.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body style="background:ivory;color:black"></body>' }));
      await page.goto(server.resolvedUrls.local[0] + 'coda-test.html');
      const first = await page.evaluate(async ({lang,eligible}) => {
        const { IlluminationFinale } = await import('/src/game/illumination-finale.ts');
        const i18n = await import('/src/i18n/index.ts');
        const { palCss } = await import('/src/content/palette.ts');
        document.body.style.setProperty('--pal-light-gold', palCss('light.gold'));
        document.body.style.setProperty('--pal-ink-void', palCss('ink.void'));
        i18n.setLocale(lang);
        const f = new IlluminationFinale(9.5, eligible);
        window.view = f;
        const early = f.confirm();
        f.step(70); // long voluntary pause is NOT time on the coda
        return {early, title:document.querySelector('h2').textContent};
      }, {lang,eligible});
      assert.equal(first.early, false);
      assert.equal(first.title, lang === 'es' ? 'Unidad' : 'Unity');
      rec.element('chapter',first.title);
      const button = page.getByRole('button');
      if (width < 800) await button.tap(); else await button.press('Enter');
      if (eligible) {
        const svg = page.locator('.afterlight-engraving');
        assert.equal(await svg.getAttribute('data-beat'), '1');
        assert.equal(await button.count(), 0);
        const read = await page.evaluate(() => {
          const early = window.view.confirm();
          const before = window.view.clock;
          window.view.step(3.3);
          return {early, before, finished: window.view.confirmed, beat: document.querySelector('.afterlight-engraving').dataset.beat};
        });
        assert.equal(read.early, false); assert.equal(read.finished, false); assert.equal(read.beat, '2'); assert.ok(read.before >= 79);
        const line = page.locator('.sun-finale__line.drawn');
        for (const [index, time] of [6.5, 9.7, 12.9, 16.1, 20.9].entries()) {
          await page.evaluate(now => window.view.step(now - window.view.afterlightClock), time);
          assert.equal(await svg.getAttribute('data-beat'), String(index + 3));
          assert.equal(await svg.locator('g.drawn').count(), index + 3);
          assert.equal(await line.count(), 1);
          assert.equal(await button.count(), 0);
          assert.ok(await line.evaluate(el=>el.getBoundingClientRect().bottom <= innerHeight));
        }
        await page.evaluate(() => window.view.step(5.2));
        const firstLanguage = await line.innerText();
        await page.evaluate(async lang => (await import('/src/i18n/index.ts')).setLocale(lang), lang === 'es' ? 'en' : 'es');
        assert.notEqual(await line.innerText(), firstLanguage);
        await page.evaluate(async lang => (await import('/src/i18n/index.ts')).setLocale(lang), lang);
        assert.equal(await svg.locator('.afterlight-crown path').first().evaluate(p=>getComputedStyle(p).animationName),'none');
        assert.ok(await button.isVisible());
        const fits = await page.locator('.sun-finale').evaluate(el => ({x: el.scrollWidth <= el.clientWidth, y: el.scrollHeight <= el.clientHeight}));
        assert.deepEqual(fits,{x:true,y:true});
        rec.element('coda',await page.locator('h2').innerText());
        await rec.shot('afterlight');
        if (width < 800) await button.tap(); else await button.press('Enter');
      } else {
        assert.equal(await page.locator('.afterlight-engraving').count(), 0);
      }
      assert.equal(await page.evaluate(() => window.view.confirmed), true);
      await page.evaluate(() => window.view.dispose());
      assert.equal(await page.getByRole('dialog').count(),0);
      console.log('PASS', lang, width, height, eligible ? 'Platinum' : 'ordinary Unity');
      await rec.finish({result:'pass'});
    } catch (error) { await rec.finish({result:'fail',failure:String(error)}); throw error; }
  }
} finally { await browser?.close(); await server.close(); }
