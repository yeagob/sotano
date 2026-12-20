// Browser regression for the real local book editor. No writes or external services.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startEditorServer } from '../tools/book-editor/server.mjs';

const { server, url } = await startEditorServer({ port: 0 });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.locator('#jump option').filter({ hasText: '6 · tutorial-meaning' }).waitFor({ state: 'attached' });
  await page.locator('#jump').selectOption('6');
  await page.locator('#next').click();
  assert.equal(await page.locator('#jump').inputValue(), '-1');
  const catalogue = [];
  for (let n = 1; n <= 5; n++) {
    await page.locator('#page-head h1').filter({ hasText: `Achievements ${n} / 5` }).waitFor();
    await page.waitForFunction(() => document.querySelectorAll('#grid .cell canvas.missing').length === 0);
    const cards = page.locator('#grid .cell .cap span:first-child').filter({ hasText: /^guide-/ });
    assert.equal(await cards.count(), n === 5 ? 12 : 22);
    catalogue.push(...await cards.allTextContents());
    if (n === 1) {
      await page.locator('#grid .cell').first().click();
      assert.equal(await page.locator('#inspector canvas').count(), 2);
      assert.equal(await page.locator('#inspector h3').count(), 2);
      assert.equal(await page.locator('#page-del').isDisabled(), true);
    }
    await page.locator('#next').click();
  }
  assert.equal(new Set(catalogue).size, 100);
  const practiceIds = [];
  for (let n = 1; n <= 5; n++) {
    await page.locator('#page-head h1').filter({ hasText: `Practices ${n} / 5` }).waitFor();
    await page.waitForFunction(() => document.querySelectorAll('#grid .cell canvas.missing').length === 0);
    const cards = page.locator('#grid .cell .cap span:first-child').filter({ hasText: /^practice-guide-/ });
    assert.equal(await cards.count(), n === 5 ? 20 : 22);
    practiceIds.push(...await cards.allTextContents());
    if (n === 1) {
      await page.locator('#grid .cell').first().click();
      assert.equal(await page.locator('#inspector canvas').count(), 2);
      assert.equal(await page.locator('#inspector h3').count(), 2);
      assert.equal(await page.locator('#page-del').isDisabled(), true);
    }
    await page.locator('#next').click();
  }
  assert.equal(new Set(practiceIds).size, 108);
  assert.equal(await page.locator('#jump').inputValue(), '7');
  assert.match(await page.locator('#page-head input').first().inputValue(), /^book-title$/);
  assert.equal(await page.locator('#save').evaluate(b => b.classList.contains('dirty')), false);
  await page.locator('#prev').click();
  assert.equal(await page.locator('#jump').inputValue(), '-10');
  console.log('PASS real editor: tutorial → 100 bilingual achievement cards → 108 bilingual practice cards → unchanged book page 7; reverse works');
} finally {
  await browser.close();
  await server.close();
}
