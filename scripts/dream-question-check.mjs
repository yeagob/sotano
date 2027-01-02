import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { recorded } from './recording.mjs';

const base = process.argv[2] ?? 'http://127.0.0.1:5173';
const device = process.argv[3] ?? 'keyboard';
const lang = process.argv[4] ?? 'es';
const url = new URL(`?seed=DREAM1494&lang=${lang}`, base).href;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const touch = device === 'touch';
const KEY = 'the-roots.dream-answers';

try {
  await recorded(browser, {
    feature: 'dream-question', slug: `dream-question-${device}`, issue: 1494, title: `The question at the end of a dream, ${device}`,
    description: 'Ends several dreams and answers, skips and picks. Passes when no new dream starts before an answer or a skip, and three skips bring four options.',
    designDoc: 'docs/design/built/story/DREAM-QUESTIONS.md', seed: 'DREAM1494', url, navigate: false,
    viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 }, context: { deviceScaleFactor: 2, ...(touch && { hasTouch: true, isMobile: true }) },
  }, async rec => {
    const page = rec.page;
    await page.addInitScript(() => {
      window.padDown = null;
      navigator.getGamepads = () => window.padDown === null ? [] : [{
        index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: window.padDown === i, value: window.padDown === i ? 1 : 0 })),
      }];
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.S && document.querySelector('#overlay').dataset.tab === 'menu', null, { timeout: 90000 });
    await page.evaluate(device => {
      const g = window.S.game, end = g.input.endFrame.bind(g.input);
      g.hud.menu.started = true;
      g.input.use(device);
      g.input.engaged = true;
      g.drawWorld = () => {};
      window.frameCount = 0; window.restarts = 0;
      const restart = g.requestRestart.bind(g);
      g.requestRestart = () => { window.restarts++; restart(); };
      g.input.endFrame = () => { end(); window.frameCount++; };
    }, device);
    const frames = async n => { const f = await page.evaluate(() => window.frameCount); await page.waitForFunction(k => window.frameCount >= k, f + n, { timeout: 60000 }); };
    const pad = async b => { await page.evaluate(b => { window.padDown = b; }, b); await frames(3); await page.evaluate(() => { window.padDown = 99; }); await frames(3); };
    const die = async source => {
      await page.evaluate(source => window.S.game.finishDeath(source, 'world'), source);
      await page.waitForSelector('#death.show .dream');
      await page.waitForFunction(() => window.S.game.dreamT > 1.3, null, { timeout: 60000 });
    };
    const restarts = () => page.evaluate(() => window.restarts);
    const record = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
    const press = async sel => touch ? page.tap(sel) : page.click(sel);
    const again = async () => {
      const n = await restarts();
      await page.waitForSelector('#death .go');
      await frames(3);
      assert.equal(await restarts(), n, 'the answer itself must not start a dream');
      if (device === 'gamepad') { await page.waitForFunction(() => window.S.game.deadT > 1.3, null, { timeout: 60000 }); await pad(0); } else await press('#death .go');
      await page.waitForFunction(() => !window.S.game.player.dead && !window.S.game.transitioning && !document.querySelector('#death.show'), null, { timeout: 30000 });
      await page.evaluate(() => { window.S.game.input.engaged = true; });
      await frames(3);
    };
    await frames(5);

    await die('comparison');
    rec.element('death', await page.textContent('#death h1'));
    rec.element('question', await page.textContent('#dream-question'));
    await rec.shot('question');
    if (device === 'gamepad') {
      assert.equal(await page.locator('#death .options button').count(), 4);
      await pad(15); await pad(0);
      assert.deepEqual((await record()).entries, [{ q: 'comparison', pick: 1 }]);
    } else {
      const text = lang === 'es' ? 'Con mi hermano mayor' : 'With my older brother';
      if (touch) await page.tap('#dream-text');
      assert.equal(await page.evaluate(() => document.activeElement?.id), 'dream-text');
      if (!touch) { await page.keyboard.down('r'); await page.waitForTimeout(2300); await page.keyboard.up('r'); await page.fill('#dream-text', ''); await page.keyboard.press('Enter'); await page.mouse.click(40, 40); await frames(5); }
      assert.equal(await restarts(), 0, 'nothing may restart while the question waits');
      await page.click('#dream-text');
      await page.keyboard.type(text);
      await rec.shot('answer');
      if (touch) await press('#death .answer'); else await page.keyboard.press('Enter');
      assert.deepEqual((await record()).entries, [{ q: 'comparison', text }]);
    }
    await frames(4);
    await rec.shot('answered');
    await again();
    rec.step('answered, and dreaming again');

    for (const source of ['lava', 'doubt', 'furnace']) {
      await die(source);
      if (device === 'gamepad') { await pad(12); await pad(0); } else await press('#death .skip');
      await again();
    }
    assert.equal((await record()).choice, true);
    await die('shadow');
    assert.equal(await page.locator('#death .options button').count(), 4);
    assert.equal(await page.locator('#death .skip').count(), 0);
    await rec.shot('options');
    const fit = await page.evaluate(() => { const c = document.querySelector('#death .card').getBoundingClientRect(); return { top: c.top, bottom: c.bottom, h: innerHeight, w: c.width }; });
    console.log(device, 'card', fit);
    if (device === 'gamepad') { await pad(13); await pad(0); } else await press('#death .options button:nth-child(3)');
    assert.equal((await record()).entries.at(-1).pick, device === 'gamepad' ? 1 : 2);
    await again();
    rec.step('three skips, then four options');
    console.log(device, 'ok', rec.dir ?? '');
  });
} finally { await browser.close(); }
