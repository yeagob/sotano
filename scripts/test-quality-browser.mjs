import { createServer, preview } from 'vite';
import { chromium } from 'playwright';
import { startRecording } from './recording.mjs';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const local = { host: '127.0.0.1', port: 4341 };
const server = process.env.ROOTS_URL ? undefined : process.env.ROOTS_DIST ? await preview({ preview: local })
  : await createServer({ server: { ...local, hmr: false } });
if (!process.env.ROOTS_DIST) await server?.listen();
const base = process.env.ROOTS_URL || server.resolvedUrls.local[0];
const seed = 'S2AA-AABL';
try {
  for (const mode of process.argv.length > 2 ? process.argv.slice(2) : ['normal', 'off', 'desktop', 'touch', 'dream']) {
    const touch = mode === 'touch';
    const dream = mode === 'dream';
    const on = mode !== 'off';
    const entry = mode === 'off' ? '&quality=off' : mode === 'normal' ? '&quality=on' : '&test&quality=qa';
    const url = base + '?seed=' + seed + (dream ? '&dream' : '') + entry + (touch ? '&lang=es' : '&lang=en');
    const rec = await startRecording(browser, {
      feature: 'adaptive-graphics', issue: 1341, slug: mode, url, seed,
      title: 'Graphics controls ' + mode, description: 'Real title, Graphics, profile and entry checks',
      designDoc: 'docs/architecture/ADAPTIVE-GRAPHICS.md',
      viewport: dream ? { width: 640, height: 400 } : touch ? { width: 844, height: 390 } : { width: 1024, height: 640 },
      context: { locale: touch ? 'es-ES' : 'en-US', hasTouch: touch, isMobile: touch, deviceScaleFactor: 1, reducedMotion: 'reduce' },
    });
    const page = rec.page;
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.text().includes('[frame]')) errors.push(m.text()); });
    page.setDefaultTimeout(30000);
    const press = async selector => {
      const button = page.locator(selector).first();
      if (touch) await button.tap();
      else await button.click();
      rec.step(selector);
    };
    try {
      await page.waitForSelector('#loading.hide', { state: 'attached', timeout: 90000 });
      console.log(mode, rec.dir);
      if (dream) {
        await page.waitForSelector('#dream');
        await page.waitForFunction(() => document.querySelector('#dream .gate.on') || window.S.game.dream?.time > 0);
        if (await page.locator('#dream .gate.on').count()) await page.keyboard.press('Space');
        await page.waitForFunction(() => window.S.quality.windows.dream || window.S.quality.windows.dreamLoading, undefined, { timeout: 120000 });
        await rec.shot('dream');
        await page.waitForFunction(() => window.S.quality.windows.dream || !window.S.game.dream, undefined, { timeout: 360000 });
        if (await page.locator('#dream').isVisible()) await page.keyboard.press('Space');
        await page.waitForSelector('#dream', { state: 'detached' });
        await page.waitForFunction(() => window.S.quality.windows.title, undefined, { timeout: 240000 });
        assert.equal(await page.evaluate(() => window.S.quality.policy.auto), true);
      } else {
        await press('[data-page-link="options"]');
        await press('[data-page-link="graphics"]');
        assert.equal(await page.locator('#quality-controls').isVisible(), on);
        assert.equal(await page.evaluate(() => !!window.S.quality), on);
        if (on) {
          assert.equal(await page.locator('#quality-auto').getAttribute('aria-checked'), 'true');
          await press('#quality-auto');
          assert.equal(await page.locator('#quality-auto').getAttribute('aria-checked'), 'false');
          for (let i = 0; i < 3; i++) {
            await press('#quality-profile');
            const overflow = await page.locator('#quality-controls button').evaluateAll(buttons =>
              buttons.filter(button => button.scrollWidth > button.clientWidth).map(button => button.textContent));
            assert.deepEqual(overflow, []);
          }
          const state = await page.evaluate(() => ({
            lang: document.documentElement.lang,
            text: document.querySelector('#quality-controls').innerText,
            width: document.querySelector('#game').width, css: innerWidth,
            saved: JSON.parse(localStorage.getItem('the-roots.settings')),
            boot: window.S.bootTiming.stages,
          }));
          console.log(state);
          rec.element('quality', state.text);
          assert.equal(state.lang, touch ? 'es' : 'en');
          assert.equal(state.width, Math.floor(state.css * (touch ? 360 / 390 : 0.75)));
          assert.equal(state.saved.adaptiveQuality, false);
          assert.equal(state.saved.graphicsProfile, 3);
          assert.equal(Object.keys(state.boot).length, 4);
          await rec.shot('minimum');
          await page.reload({ waitUntil: 'domcontentloaded' });
          await page.waitForSelector('#loading.hide', { state: 'attached', timeout: 90000 });
          assert.equal(await page.evaluate(() => window.S.quality.policy.ceiling), 3);
          await press('[data-page-link="options"]');
          await press('[data-page-link="graphics"]');
          await press('#quality-profile');
          await press('#quality-auto');
          await rec.shot('auto');
        }
        await press('#menu-back');
        await press('#menu-back');
      }
      await press('#play');
      await page.waitForFunction(() => window.S.game.input.playing);
      if (on) {
        await page.waitForFunction(() => window.S.quality.windows.play, undefined, { timeout: 90000 });
        console.log(await page.evaluate(() => window.S.quality.windows));
      }
      await rec.shot('game');
      assert.deepEqual(errors, []);
      await rec.finish({ result: 'pass' });
    } catch (e) {
      console.error(errors, rec.dir, await page.evaluate(() => ({
        phase: window.S?.quality?.phase, dream: window.S?.game.dream?.time, ready: !window.S?.game.chunks.busy,
      })).catch(() => undefined));
      await rec.shot('failure').catch(() => {});
      await rec.finish({ result: 'fail', failure: String(e) });
      throw e;
    }
  }
} finally {
  await browser.close();
  await server?.close();
}
