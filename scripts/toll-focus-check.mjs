// Run against a local Vite server: node scripts/toll-focus-check.mjs http://127.0.0.1:5173
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startRecording } from './recording.mjs';

const url = new URL('?seed=TOLL484', process.argv[2] ?? 'http://127.0.0.1:5173').href;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const rec = await startRecording(browser, {
  feature: 'ui-redesign', slug: 'toll-mixed-input', issue: 484, title: 'Toll focus across input devices',
  description: 'At a mobile viewport, switch from gamepad to mouse in the toll, select a bomb, tab through visible offerings and pay the highlighted choice.',
  designDoc: 'docs/design/built/feel/INTERFACE.md', seed: 'TOLL484', url, navigate: false,
  viewport: { width: 667, height: 375 },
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
    game.player.layers.push({ kind: 'blue', hp: 8 });
    game.hud.openToll(game, 1);
  });
  assert.equal((await selection()).focused, 'bomb:0');
  await page.evaluate(() => window.S.game.input.use('gamepad'));
  await page.locator('#toll [data-id="bomb:0"]').click();
  rec.step('switch from gamepad to mouse and select a bomb');
  assert.equal(await page.locator('#toll .offering-summary li').count(), 1);
  await page.locator('#toll [data-id="bomb:0"]').click();
  assert.equal(await page.locator('#toll .offering-summary li').count(), 0);
  await page.locator('#toll [data-id="heart:0"]').click();
  assert.equal(await page.locator('#toll .offering-summary li').count(), 1);
  const cost = await page.locator('#toll .offering-summary .cost').innerText();
  assert.match(cost, /Te hace daño/);
  assert.match(cost, /Contenedores intactos/);
  const [costBounds, summaryBounds] = await Promise.all([
    page.locator('#toll .offering-summary .cost').boundingBox(),
    page.locator('#toll .offering-summary').boundingBox(),
  ]);
  assert.ok(costBounds && summaryBounds && costBounds.y >= summaryBounds.y - 1 &&
    costBounds.y + costBounds.height <= summaryBounds.y + summaryBounds.height + 1,
    'the full health consequence must fit in the mobile offering panel');
  rec.step('select a base heart and read the damage-equivalent health loss');
  await rec.shot('heart-cost');
  await page.locator('#toll [data-id="heart:0"]').click();
  await page.locator('#toll [data-id="layer:0"]').click();
  const bonusCost = await page.locator('#toll .offering-summary .cost').innerText();
  assert.match(bonusCost, /Tu salud base no cambia/);
  assert.doesNotMatch(bonusCost, /Te hará daño/);
  await page.locator('#toll [data-id="heart:0"]').click();
  const mixedCost = await page.locator('#toll .offering-summary .cost').innerText();
  assert.match(mixedCost, /Te hace daño/);
  assert.match(mixedCost, /Contenedores intactos/);
  assert.match(mixedCost, /desaparecen enteros/);
  assert.doesNotMatch(mixedCost, /Tu salud base no cambia/);
  const [mixedBounds, mixedSummaryBounds] = await Promise.all([
    page.locator('#toll .offering-summary .cost').boundingBox(),
    page.locator('#toll .offering-summary').boundingBox(),
  ]);
  assert.ok(mixedBounds && mixedSummaryBounds && mixedBounds.y >= mixedSummaryBounds.y - 1 &&
    mixedBounds.y + mixedBounds.height <= mixedSummaryBounds.y + mixedSummaryBounds.height + 1,
    'the full mixed base-and-bonus health consequence must fit in the mobile offering panel');
  const selectedSummary = await page.locator('#toll .offering-summary ul');
  assert.ok(await selectedSummary.evaluate(el => el.clientHeight > 0), 'selected offerings must remain visible in the compact summary');
  assert.match(await selectedSummary.innerText(), /Corazón/);
  assert.match(await selectedSummary.innerText(), /Corazón azul/);
  rec.step('verify mixed base and bonus hearts never claim both lost and unchanged health');
  await rec.shot('mixed-heart-cost');
  await page.locator('#toll [data-id="pay"]').focus();
  await page.keyboard.press('Shift+Tab');
  const focusedBounds = await page.locator('#toll .tile.cur').evaluate(el => {
    const tile = el.getBoundingClientRect();
    const layout = el.closest('.offering-layout').getBoundingClientRect();
    const scrollArea = el.closest('.offering-summary')?.querySelector('ul') ??
      el.closest('.offering-layout > section');
    const viewport = scrollArea.getBoundingClientRect();
    const hit = document.elementFromPoint((tile.left + tile.right) / 2, (tile.top + tile.bottom) / 2);
    return { top: tile.top, bottom: tile.bottom, viewportTop: Math.max(viewport.top, layout.top), viewportBottom: Math.min(viewport.bottom, layout.bottom), hit: !!hit?.closest('.tile.cur') };
  });
  assert.ok(focusedBounds.top >= focusedBounds.viewportTop - 1 && focusedBounds.bottom <= focusedBounds.viewportBottom + 1,
    'Tab must scroll the selected toll offering into view');
  assert.ok(focusedBounds.hit, 'the selected toll offering must be visible and receive pointer hits');
  const maxTabs = await page.locator('#toll .tile').count();
  for (let i = 0; i < maxTabs && (await selection()).focused !== 'pay'; i++) {
    await page.keyboard.press('Tab');
    const current = await selection();
    assert.equal(current.focused, current.highlighted);
  }
  assert.deepEqual(await selection(), { focused: 'pay', highlighted: 'pay' });
  assert.equal(await page.locator('#toll .go-row').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight), true,
    'both toll decisions must remain within the mobile viewport');
  rec.step('Tab scrolls the focused offering into view and reaches payment');
  rec.element('payment button', await page.locator('#toll [data-id="pay"]').innerText());
  await rec.shot('focused-payment');
  await page.keyboard.press('Enter');
  assert.deepEqual(await page.evaluate(() => window.tollFocusPayments), [{ floor: 1, ids: ['layer:0', 'heart:0'] }]);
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
