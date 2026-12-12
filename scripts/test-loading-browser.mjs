import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { chromium, devices } from 'playwright';
import { preview } from 'vite';

const server = await preview({ base: process.env.ROOTS_BUNDLE_PATH || '/', preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const url = server.resolvedUrls.local[0];
const embed = createServer((_, res) => {
  res.setHeader('content-type', 'text/html');
  res.end(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}iframe{display:block;border:0;width:100vw;height:100dvh}</style><iframe src="${url}?seed=S2AA-AABL" allow="fullscreen; gamepad" sandbox="allow-scripts allow-same-origin allow-pointer-lock"></iframe>`);
});
await new Promise(resolve => embed.listen(0, '127.0.0.1', resolve));

const launch = (...args) => chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', ...args],
});
const timeout = 60_000;
const ready = target => target.locator('#loading.hide').waitFor({ state: 'attached', timeout });
const probe = page => page.addInitScript(() => {
  window.__bootStages = [];
  const observer = new MutationObserver(records => {
    for (const record of records) if (record.target.id === 'loading-progress' && record.attributeName === 'value') {
      window.__bootStages.push([record.oldValue, record.target.getAttribute('value')]);
    }
  });
  observer.observe(document, { subtree: true, attributes: true, attributeOldValue: true });
});

let browser;
let blocked;
try {
  browser = await launch();
  const desktop = await browser.newPage({ viewport: { width: 907, height: 510 }, locale: 'fr-FR', reducedMotion: 'reduce' });
  await probe(desktop);
  await desktop.goto(url + '?seed=S2AA-AABL', { waitUntil: 'domcontentloaded' });
  await ready(desktop);
  assert.deepEqual(await desktop.evaluate(() => window.__bootStages.map(([previous]) => previous)), [null, '1', '2', '3']);
  assert.equal(await desktop.locator('#loading-progress').getAttribute('value'), '4');
  assert.equal(await desktop.locator('html').getAttribute('lang'), 'en');
  assert.match(await desktop.locator('#play').innerText(), /New Game$/);
  assert.match(await desktop.locator('#loading-quote').textContent(), /^«… .+ …»$/);
  assert.equal(await desktop.locator('#loading .loading-icon').evaluate(img => img.naturalWidth), 192);
  await desktop.locator('#play').click({ timeout });
  await desktop.waitForFunction(() => window.S?.game.input.playing, undefined, { timeout });
  await desktop.waitForFunction(() => S.game.room > 0, undefined, { timeout });
  await desktop.evaluate(async () => {
    const save = S.game.runSave;
    save.request();
    save.tick(0, true, S.game);
    await save.flush();
  });
  await desktop.evaluate(() => localStorage.setItem('sotano.locale', 'es'));
  await desktop.reload({ waitUntil: 'domcontentloaded' });
  await ready(desktop);
  assert.equal(await desktop.locator('html').getAttribute('lang'), 'es');
  const continueButton = desktop.locator('#continue-run');
  await continueButton.waitFor({ timeout });
  await continueButton.click({ timeout });
  await desktop.waitForFunction(() => document.getElementById('loading').dataset.mode === 'realm'
    && document.getElementById('loading').classList.contains('hide'), undefined, { timeout });
  assert.equal(await desktop.locator('#loading-progress').getAttribute('value'), null);
  await desktop.waitForFunction(() => S.game.hud.menu.started, undefined, { timeout });
  await desktop.close();
  console.log('PASS desktop stages, logo, New Game, save, Continue and indeterminate transition.');

  const mobile = await browser.newPage({ ...devices['Pixel 7'], locale: 'es-MX', viewport: { width: 390, height: 700 } });
  await mobile.goto('http://127.0.0.1:' + embed.address().port, { waitUntil: 'domcontentloaded' });
  const frame = mobile.frameLocator('iframe');
  await ready(frame);
  assert.equal(await frame.locator('html').getAttribute('lang'), 'es');
  assert.equal(await frame.locator('#loading-progress').getAttribute('aria-label'), 'Cargando…');
  await frame.locator('#rotate').waitFor({ timeout });
  await mobile.setViewportSize({ width: 800, height: 450 });
  await frame.locator('#rotate').waitFor({ state: 'hidden', timeout });
  await frame.locator('#play').tap({ timeout });
  await frame.locator('button[data-a=cast]').waitFor({ timeout });
  await mobile.close();
  console.log('PASS Spanish mobile iframe, rotate, New Game and touch controls.');

  const fallback = await browser.newPage();
  let missed = false;
  await fallback.route('**/atlas-umbral.png', route => {
    missed = true;
    return route.fulfill({ status: 404, body: '' });
  });
  await fallback.goto(url, { waitUntil: 'domcontentloaded' });
  await ready(fallback);
  assert.equal(missed, true);
  await fallback.close();
  console.log('PASS atlas missing: procedural fallback reaches the title.');

  const brokenModule = await browser.newPage({ locale: 'es-ES' });
  const index = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
  const start = index.match(/<script type="module"[^>]+src="([^"]+)"/)?.[1];
  assert.ok(start);
  const entry = new URL(start, url).href;
  await brokenModule.route('**/assets/main-*.js', route =>
    route.request().url() === entry ? route.continue() : route.abort());
  await brokenModule.goto(url, { waitUntil: 'domcontentloaded' });
  await brokenModule.locator('#loading-error').waitFor({ timeout });
  assert.match(await brokenModule.locator('#loading-error').innerText(), /No se pudo cargar/);
  assert.ok(await brokenModule.locator('#loading-retry').isVisible());
  await brokenModule.close();
  console.log('PASS failed module: localized error and retry.');

  blocked = await launch('--disable-webgl');
  const errorPage = await blocked.newPage({ ...devices['Pixel 7'], viewport: { width: 390, height: 700 } });
  await errorPage.goto(url + '?lang=es', { waitUntil: 'domcontentloaded' });
  await errorPage.locator('#loading-error').waitFor({ timeout });
  assert.match(await errorPage.locator('#loading-error').innerText(), /WebGL 2/);
  assert.ok(await errorPage.locator('#loading-retry').isVisible());
  assert.equal(await errorPage.locator('#loading-progress').isVisible(), false);
  console.log('PASS missing WebGL: Spanish recovery remains visible in portrait.');
} finally {
  await blocked?.close();
  await browser?.close();
  embed.close();
  server.httpServer.close();
}
