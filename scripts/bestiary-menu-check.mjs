import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const list = name => args.find(a => a.startsWith(`--${name}=`))?.split('=')[1].split(',');
const DEVICES = {
  desktop: { viewport: { width: 1280, height: 720 } },
  portrait: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
  landscape: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
};
const devices = list('device') ?? ['desktop'], locales = list('lang') ?? ['es'], states = list('state') ?? ['empty', 'partial', 'full'];
const PARTIAL = ['doubt:black', 'doubt:black:ally', 'doubt:yellow', 'panic:red', 'critic:black', 'alarm:yellow:ally', 'gloom:black',
  'resistance', 'wonder', 'rootling', 'mossling', 'chirper', 'listener', 'wanderer', 'guardian-panda', 'herd-panda', 'harbour-ray:black:ally'];
const ENTRIES = { projections: 'doubt', bosses: 'resistance', creatures: 'mossling', presences: 'listener', sky: 'guardian-panda', exterior: 'harbour-ray' };

const server = process.env.ROOTS_URL ? null : await createServer({ root, logLevel: 'error', server: { port: 0, hmr: false } });
await server?.listen();
const url = process.env.ROOTS_URL ?? server.resolvedUrls.local[0];
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let failed = 0;

const painted = page => page.waitForFunction(() => {
  const view = [...document.querySelectorAll('#bestiary canvas[data-portrait], #bestiary-entry canvas[data-portrait]')].filter(c => {
    const r = c.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
  });
  return view.every(c => 'ready' in c.dataset);
}, null, { timeout: 90000 });

try {
  for (const device of devices) for (const lang of locales) for (const state of states) {
    const rec = await startRecording(browser, {
      feature: 'bestiary', slug: `menu-${state}-${device}-${lang}`, title: `Bestiary menu, ${state}, ${device}, ${lang}`,
      description: 'Opens the bestiary from the menu with a prepared record and checks its pages.', viewport: DEVICES[device].viewport,
      context: { ...DEVICES[device], locale: lang === 'es' ? 'es-ES' : 'en-US' }, url: `${url}?seed=ROOTSV2`, navigate: false,
    });
    const { page } = rec, errors = [];
    let failure = null;
    page.on('pageerror', e => errors.push(String(e)));
    try {
      await page.goto(`${url}?seed=ROOTSV2`);
      await page.waitForFunction(() => window.S?.game && !document.querySelector('#loading')?.getClientRects().length, null, { timeout: 110000 });
      await page.evaluate(async ({ state, partial }) => {
        const g = window.S.game;
        const { BEINGS, looksOf } = await import('/src/game/bestiary.ts');
        const all = BEINGS.flatMap(b => looksOf(b).length > 1 ? looksOf(b).map(l => `${b.id}:${l.tier}${l.ally ? ':ally' : ''}`) : [b.id]);
        g.meta.firsts = { ...g.meta.firsts, bestiary: state === 'empty' ? [] : state === 'partial' ? partial : all };
        if (state === 'full') g.meta.achievements['desert.worm.ridden'] = 1;
        window.recordBefore = JSON.stringify(g.meta.firsts.bestiary);
      }, { state, partial: PARTIAL });
      if (await page.locator('#rotate').isVisible()) rec.step('hide the turn-your-device notice') ?? await page.addStyleTag({ content: '#rotate { display: none !important }' });
      const news = page.locator('#news button').first();
      if (await news.isVisible()) await page.evaluate(() => window.S.game.hud.newsOpen && document.querySelector('#news button').click());
      await rec.shot('home');
      rec.step('open the bestiary');
      await page.locator('[data-page-link="bestiary"]').click();
      await painted(page);
      await rec.shot(`${state}-index`);
      const text = await page.locator('#bestiary').evaluate(el => el.outerHTML);
      if (state === 'empty') assert.doesNotMatch(text, /data-being|data-family/);
      if (state === 'partial') assert.doesNotMatch(text, /data-being="(impulse|autopilot)"/);
      const overflow = await page.evaluate(() => { const o = document.querySelector('#overlay'); return o.scrollWidth - o.clientWidth; });
      assert.ok(overflow <= 1, `horizontal overflow ${overflow}`);
      if (state !== 'empty') for (const [family, id] of Object.entries(ENTRIES)) {
        await page.locator(`[data-family="${family}"]`).click();
        await painted(page);
        await rec.shot(`${state}-${family}`);
        if (state === 'full' && args.includes('--sheets')) {
          await page.evaluate(() => { document.querySelector('#overlay').scrollTop = 1e6; });
          await page.waitForTimeout(300);
          await painted(page);
          await rec.shot(`${state}-${family}-end`);
        }
        await page.locator(`[data-being="${id}"]`).click();
        await painted(page);
        rec.element(id);
        await rec.shot(`${state}-entry-${id}`);
        await page.keyboard.press('Escape');
        await page.waitForFunction(x => document.activeElement?.dataset.being === x, id, { timeout: 5000 });
      }
      if (state === 'partial') {
        rec.step('arrows walk the grid, and the variations change the picture');
        await page.locator('[data-family="projections"]').click();
        await page.locator('[data-being="doubt"]').click();
        await page.locator('[data-look-pick="yellow"]').click();
        await painted(page);
        assert.equal(await page.locator('#bestiary-entry canvas').getAttribute('data-look'), 'yellow');
        await rec.shot('partial-variation');
        assert.equal(await page.evaluate(() => window.S.game.hud.menu.back()), true);
        const walked = await page.evaluate(async () => {
          await Promise.resolve();
          const m = window.S.game.hud.menu, at = () => document.activeElement.dataset.being ?? document.activeElement.dataset.family ?? document.activeElement.id;
          const seen = [at()];
          m.navigate(1, true); seen.push(at());
          m.navigate(-1); seen.push(at());
          m.navigate(1); seen.push(at());
          m.activate(); seen.push(m.current);
          m.back();
          return seen;
        });
        rec.step(`grid walk ${walked.join(' > ')}`);
        assert.equal(walked[0], 'doubt');
        assert.notEqual(walked[1], 'doubt');
        assert.equal(walked.at(-1), 'bestiary-entry');
      }
      await page.locator('#menu-back').click();
      assert.equal(await page.evaluate(() => window.S.game.hud.menu.current), 'home');
      assert.equal(await page.locator('#bestiary canvas').count(), 0);
      assert.equal(await page.evaluate(() => JSON.stringify(window.S.game.meta.firsts.bestiary) === window.recordBefore), true);
      assert.deepEqual(errors, []);
    } catch (e) {
      failure = String(e).slice(0, 600);
      failed++;
      await rec.shot('failure').catch(() => {});
    }
    await rec.finish({ result: failure ? 'fail' : 'pass', failure });
    console.log(`${failure ? 'FAIL' : 'pass'} ${rec.relativeDir}${failure ? `\n${failure}` : ''}`);
  }
} finally {
  await browser.close();
  await server?.close();
}
process.exit(failed ? 1 : 0);
