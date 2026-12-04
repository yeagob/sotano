// Run against a local Vite server: node scripts/toll-focus-check.mjs http://127.0.0.1:5173
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startRecording } from './recording.mjs';

const url = new URL('?seed=TOLL484', process.argv[2] ?? 'http://127.0.0.1:5173').href;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const rec = await startRecording(browser, {
  feature: 'ui-redesign', slug: 'toll-mixed-input', issue: 484, title: 'Toll focus across input devices',
  description: 'Select a bomb with the mouse, navigate to the payment with arrows and Tab, and press Enter. The same highlighted button must receive the payment.',
  designDoc: 'docs/design/built/feel/INTERFACE.md', seed: 'TOLL484', url, navigate: false,
});
const page = rec.page;
const selection = () => page.evaluate(() => ({
  focused: document.activeElement?.dataset.id,
  highlighted: document.querySelector('#toll .cur')?.dataset.id,
}));
try {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.S && document.querySelector('#overlay').dataset.tab === 'menu');
  await page.evaluate(() => {
    const game = window.S.game;
    // Install only the open shaft's payment boundary. Input, navigation, DOM and selection use the real game.
    window.tollFocusPayments = [];
    game.payToll = (floor, ids) => { window.tollFocusPayments.push({ floor, ids }); return true; };
    game.hud.openToll(game, 0);
  });
  assert.equal((await selection()).focused, 'bomb:0');
  await page.locator('#toll [data-id="bomb:0"]').click();
  rec.step('select a bomb with the mouse');
  assert.equal(await page.locator('#toll .offering-summary li').count(), 1);
  const steps = await page.locator('#toll .tile').evaluateAll(tiles => tiles.findIndex(el => el.dataset.id === 'pay'));
  for (let i = 0; i < steps; i++) {
    await page.keyboard.press('ArrowRight');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const current = await selection();
    assert.equal(current.focused, current.highlighted);
  }
  assert.deepEqual(await selection(), { focused: 'pay', highlighted: 'pay' });
  await page.keyboard.press('Tab');
  assert.deepEqual(await selection(), { focused: 'close', highlighted: 'close' });
  await page.keyboard.press('Shift+Tab');
  assert.deepEqual(await selection(), { focused: 'pay', highlighted: 'pay' });
  rec.step('navigate to payment, tab to Stay and shift-tab back');
  rec.element('payment button', await page.locator('#toll [data-id="pay"]').innerText());
  await rec.shot('focused-payment');
  await page.keyboard.press('Enter');
  assert.deepEqual(await page.evaluate(() => window.tollFocusPayments), [{ floor: 0, ids: ['bomb:0'] }]);
  assert.equal(await page.locator('#toll').isVisible(), false);
  rec.step('Enter pays the highlighted offering exactly once');
  await rec.finish({ result: 'pass' });
  console.log('Toll mixed-input focus passed:', rec.dir);
} catch (error) {
  await rec.finish({ result: 'fail', failure: error.message });
  throw error;
} finally {
  await browser.close();
}
