// Real production files in a sandboxed, cross-origin portal frame; no dev server or game URL in the outer frame.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright';
import { startRecording } from './recording.mjs';

const root = resolve('dist-crazygames');
const prefix = '/portal/nested/build/';
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.webp': 'image/webp', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.wav': 'audio/wav' };
const listen = server => new Promise(ok => server.listen(0, '127.0.0.1', ok));
const origin = server => 'http://127.0.0.1:' + server.address().port;
const files = createServer((req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1');
  const f = u.pathname.startsWith(prefix) ? resolve(root, decodeURIComponent(u.pathname.slice(prefix.length)) || 'index.html') : null;
  if (!f || !f.startsWith(root + sep) || !existsSync(f) || !statSync(f).isFile()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.setHeader('content-type', mime[extname(f)] ?? 'application/octet-stream');
  createReadStream(f).pipe(res);
});
await listen(files);
const base = origin(files) + prefix;
const embed = createServer((req, res) => {
  const dimension = new URL(req.url, 'http://127.0.0.1').searchParams.has('dimension');
  res.setHeader('content-type', 'text/html');
  res.end(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}iframe{display:block;border:0;width:100vw;height:100dvh}</style><iframe src="${base}${dimension ? 'dimension.html' : 'index.html?seed=S2AA-AABL'}" sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-downloads" allow="gamepad; autoplay; clipboard-write"></iframe>`);
});
await listen(embed);
const url = origin(embed);
const timeout = 45000;
const scenario = process.env.CG_QA_SCENARIO || 'all';
const observeMs = Number(process.env.CG_QA_SECONDS || (scenario === 'first-minute' ? '60' : '5')) * 1000;
const ready = target => target.locator('#loading.hide').waitFor({ state: 'attached', timeout });
const inside = page => page.frames().find(f => f.url().startsWith(base));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const recordings = [];

async function run(slug, description, contextOptions, body) {
  console.log('RUN', slug);
  const rec = await startRecording(browser, {
    feature: 'crazygames-portal', slug, issue: null, title: 'CrazyGames portable portal smoke', description,
    url, seed: 'S2AA-AABL', viewport: { width: 800, height: 450 }, navigate: false, contextOptions,
  });
  const errors = [];
  const page = rec.page;
  page.on('pageerror', e => errors.push(String(e)));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  page.on('requestfailed', r => {
    const err = r.failure()?.errorText;
    if (err !== 'net::ERR_ABORTED') errors.push(err + ' ' + r.url());
  });
  await page.addInitScript(() => {
    window.__fullscreenCalls = 0;
    window.__clipboardWrites = [];
    window.__drawnText = [];
    const fullscreen = Element.prototype.requestFullscreen;
    if (fullscreen) Element.prototype.requestFullscreen = function (...args) {
      window.__fullscreenCalls++; return fullscreen.apply(this, args);
    };
    if (navigator.clipboard) navigator.clipboard.writeText = async text => { window.__clipboardWrites.push(text); };
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      window.__drawnText.push(String(text)); return fillText.call(this, text, ...args);
    };
  });
  try {
    rec.step('Open cross-origin nested iframe in a new disposable browser profile');
    const before = Date.now();
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    const f = page.frameLocator('iframe');
    await ready(f);
    const frame = inside(page);
    const menuMs = Date.now() - before;
    assert.ok(frame);
    assert.equal(await f.locator('html').getAttribute('data-distribution'), 'crazygames');
    assert.equal(await f.locator('html').getAttribute('lang'), 'en');
    assert.match(await f.locator('#play').innerText(), /New Game/);
    assert.equal(await f.locator('#fullscreen').count(), 0);
    assert.equal(await f.locator('[data-act="site-share"]').count(), 0);
    assert.equal(await f.locator('a[target="_blank"]').count(), 0);
    assert.equal(await f.locator('#news.show').count(), 0);
    assert.equal(await frame.evaluate(() => performance.getEntriesByType('resource').some(r => r.name.includes('/_vercel/insights'))), false);
    assert.equal(await frame.evaluate(() => [innerWidth, innerHeight, devicePixelRatio].join('/')), '800/450/1');
    const minUiFont = await frame.evaluate(() => {
      const shown = [...document.querySelectorAll('#overlay *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
      return Math.min(...shown.map(e => parseFloat(getComputedStyle(e).fontSize)));
    });
    assert.ok(minUiFont >= 11, 'Minimum visible menu font was ' + minUiFont);
    rec.element('title', await f.locator('#play').innerText());
    await rec.shot('title');
    console.log('TITLE', slug, menuMs, minUiFont);
    const result = await body({ rec, page, f, frame, menuMs, minUiFont });
    const fatal = errors.filter(x => !x.includes('net::ERR_ABORTED'));
    assert.deepEqual(fatal, [], 'Portable asset and browser errors');
    const meta = await rec.finish({ result: 'pass', run: { menuMs, minUiFont, ...result, errors } });
    recordings.push({ slug, dir: rec.relativeDir, ...meta.run });
    console.log('PASS', JSON.stringify(recordings.at(-1)));
  } catch (e) {
    console.error('FAIL', slug, rec.relativeDir, e, errors);
    await rec.finish({ result: 'fail', failure: e, run: { errors } });
    throw e;
  }
}

try {
  if (scenario !== 'mobile') await run(scenario === 'first-minute' ? 'desktop-first-minute' : 'desktop-controls', 'A fresh 800 x 450 DPR 1 desktop portal frame opens directly to the title. Start with one actual click, verify genuine pointer lock, keyboard movement, panel sharing without a website, pause/unlock, and seed copying.', { locale: 'es-ES', deviceScaleFactor: 1 }, async ({ rec, page, f, frame }) => {
    rec.step('Click New Game (one click, no announcement)');
    const clickTime = Date.now();
    await f.locator('#play').click({ timeout });
    await frame.waitForFunction(() => window.S?.game.input.playing && window.S.game.room >= 0, null, { timeout });
    const firstInputMs = Date.now() - clickTime;
    const initialTransfer = await frame.evaluate(() => {
      const entries = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')];
      return { bytes: entries.reduce((sum, e) => sum + (e.transferSize || 0), 0), requests: entries.length };
    });
    console.log('INPUT', firstInputMs, initialTransfer);
    await frame.waitForFunction(() => document.pointerLockElement === document.getElementById('game'), null, { timeout: 10000 });
    rec.element('pointer lock', 'Canvas is genuinely pointer-locked');
    assert.equal(await frame.evaluate(() => window.S.game.input.device), 'keyboard');
    rec.step('Move forward briefly with keyboard and look around');
    const before = await frame.evaluate(() => { const p = S.game.player.body; return [p.x,p.z]; });
    await page.keyboard.down('w'); await page.waitForTimeout(500); await page.keyboard.up('w');
    const after = await frame.evaluate(() => { const p = S.game.player.body; return [p.x,p.z]; });
    const movement = Math.hypot(after[0]-before[0], after[1]-before[1]);
    assert.ok(movement > .05, 'W must move the player in the iframe');
    await page.mouse.move(455, 234); await page.waitForTimeout(250);
    await rec.shot('first-movement');
    console.log('LOCKED + MOVE', movement);
    rec.step('Look briefly to each side, move laterally and jump through the ordinary controls');
    await page.keyboard.down('a'); await page.waitForTimeout(300); await page.keyboard.up('a');
    await page.keyboard.press('Space'); await page.waitForTimeout(350);
    await page.keyboard.down('d'); await page.waitForTimeout(300); await page.keyboard.up('d');
    await page.mouse.move(399, 220); await page.waitForTimeout(350);
    // One-minute observation of the fresh run: periodic safe look and movement, not a debug teleport.
    while (Date.now() - clickTime < observeMs) {
      if (await frame.evaluate(() => window.S.game.input.playing && !window.S.game.hud.bannerOpen)) {
        await page.keyboard.down('w'); await page.waitForTimeout(220); await page.keyboard.up('w');
        await page.mouse.move(400 + (Date.now() % 60) - 30, 225);
      }
      await page.waitForTimeout(2000);
    }
    rec.step('Unlock and pause with Escape after the observed gameplay');
    await page.keyboard.press('Escape');
    await frame.waitForFunction(() => !document.pointerLockElement && !window.S.game.input.playing, null, { timeout: 10000 });
    await frame.waitForFunction(() => document.body.classList.contains('game-menu-visible') && getComputedStyle(document.getElementById('overlay')).display === 'flex', null, { timeout: 6000 });
    console.log('UNLOCKED + PAUSE', await frame.evaluate(() => ({ playing:S.game.input.playing, menu:document.getElementById('overlay').dataset.page, locked:!!document.pointerLockElement })));
    await page.waitForTimeout(300);
    await rec.shot('pause-unlocked');
    if (scenario === 'first-minute') return { firstInputMs, initialTransfer, pointerLock:true, movement, observedMs:Date.now()-clickTime };
    rec.step('Open Options > Credits; no external links');
    await f.getByRole('button', { name: 'Options', exact: true }).click({ timeout: 5000 });
    await frame.waitForFunction(() => document.getElementById('overlay').dataset.page === 'options', null, { timeout: 5000 });
    console.log('OPTIONS');
    await f.getByRole('button', { name: 'Credits', exact: true }).click({ timeout: 5000 });
    await frame.waitForFunction(() => document.getElementById('overlay').dataset.page === 'credits', null, { timeout: 5000 });
    assert.equal(await f.locator('.credits a').count(), 0);
    await rec.shot('credits-no-links');
    rec.step('Open the run journal, copy the visible seed through the existing control');
    await f.locator('#menu-back').click({ timeout: 5000 });
    await frame.waitForFunction(() => document.getElementById('overlay').dataset.page === 'options', null, { timeout: 5000 });
    await f.locator('[data-page-link="journal"]').click({ timeout: 5000 });
    await frame.waitForFunction(() => document.getElementById('overlay').dataset.page === 'journal', null, { timeout: 5000 });
    await f.locator('#seed').click({ timeout: 5000 });
    const copied = await frame.evaluate(() => window.__clipboardWrites.at(-1));
    assert.match(copied, /[A-Z0-9 ]+ · v65/);
    assert.ok(!copied.includes('http'));
    const state = await frame.evaluate(() => ({ gen: S.game.rng.genVersion, inputs: S.game.startInputs, room: S.game.room, version: document.getElementById('version').textContent }));
    assert.equal(state.gen, 65);
    assert.equal(state.inputs.finiteExterior, true);
    assert.equal(state.inputs.rapportTierThree, true);
    rec.step('Use the real loaded wall panel and its image-share button, via the same HUD method as a positive intention');
    await frame.evaluate(() => {
      const g = S.game;
      const slot = [...g.tablets.slots.values()].find(s => s.canvas && s.canvas.width > 0);
      if (!slot) throw new Error('No real wall panel canvas');
      g.hud.closeScreen(g);
      g.readWallPanel(slot.canvas);
    });
    const button = f.locator('.panel-toolbar button');
    await button.waitFor({ timeout: 20000 });
    await frame.waitForFunction(() => !document.querySelector('.panel-toolbar button')?.disabled, null, { timeout: 20000 });
    const download = page.waitForEvent('download', { timeout: 20000 });
    await button.click();
    const received = await download;
    assert.equal(received.suggestedFilename(), 'the-roots-panel.png');
    assert.equal(await frame.evaluate(() => window.__drawnText.some(s => s.includes('theroots.localplayer.dev') || s.includes('assets.example.test'))), false);
    await rec.shot('panel-share');
    const fullscreenCalls = await frame.evaluate(() => window.__fullscreenCalls);
    assert.equal(fullscreenCalls, 0);
    return { firstInputMs, initialTransfer, pointerLock: true, movement, fullscreenCalls, copied, state, downloadedPanel: received.suggestedFilename() };
  });
  if (scenario !== 'desktop' && scenario !== 'first-minute') await run('touch-landscape', 'Touch device in the same 800 x 450 sandbox starts and uses the mobile controls without requesting fullscreen, including the Dimension.', { locale: 'es-ES', deviceScaleFactor: 1, hasTouch: true, isMobile: true }, async ({ rec, f, frame, page }) => {
    rec.step('Tap New Game on a touch device, not a mouse');
    await f.locator('#play').tap({ timeout });
    await frame.waitForFunction(() => window.S?.game.input.playing && window.S.game.input.device === 'touch', null, { timeout });
    await f.locator('button[data-a=cast]').waitFor({ timeout });
    assert.equal(await frame.evaluate(() => window.__fullscreenCalls), 0);
    assert.equal(await f.locator('#fullscreen').count(), 0);
    await rec.shot('mobile-controls');
    rec.step('Resize to portrait, verify the existing rotate instruction, then return to landscape');
    await page.setViewportSize({ width: 450, height: 800 });
    await f.locator('#rotate').waitFor({ timeout });
    await rec.shot('portrait-rotate');
    await page.setViewportSize({ width: 800, height: 450 });
    await f.locator('#rotate').waitFor({ state: 'hidden', timeout });
    rec.step('Open Dimension from its actual packaged entry point and tap');
    await page.goto(url + '/?dimension=1', { waitUntil: 'domcontentloaded' });
    const d = page.frameLocator('iframe');
    await ready(d);
    const dimensionFrame = inside(page);
    await d.locator('#c').tap({ position: { x: 400, y: 225 }, timeout });
    assert.equal(await dimensionFrame.evaluate(() => window.__fullscreenCalls), 0);
    await rec.shot('dimension-touch');
    return { fullscreenCalls: 0, controlsVisible: true, landscapeSupported: true, dimensionFullscreenCalls: 0 };
  });
} finally {
  await browser.close();
  await Promise.all([embed, files].map(server => new Promise(ok => { server.closeAllConnections(); server.close(ok); })));
}
