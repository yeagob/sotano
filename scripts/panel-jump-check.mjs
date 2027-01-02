import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { recorded } from './recording.mjs';

const base = process.argv[2] ?? 'http://127.0.0.1:5173';
const url = new URL('?seed=JUMP1460', base).href;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

const check = (touch) => recorded(browser, {
  feature: 'popups', slug: touch ? 'panel-jump-touch' : 'panel-jump', issue: 1460, title: 'Jump closes the information panels',
  description: 'Opens the wall panel reader and an information card in play, closes them with jump, and checks that the player stays on the ground.',
  designDoc: 'docs/architecture/input/README.md', seed: 'JUMP1460', url, navigate: false,
  viewport: { width: 844, height: 390 }, ...(touch && { context: { hasTouch: true, isMobile: true } }),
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
  await page.evaluate(touch => {
    const g = window.S.game;
    g.hud.menu.started = true;
    g.input.use(touch ? 'touch' : 'keyboard');
    g.simulateUnlocked = true; g.input.engaged = true;
    window.S.god();
    const frame = g.input.endFrame.bind(g.input);
    window.frameCount = 0; window.peakY = -Infinity;
    g.input.endFrame = () => { frame(); window.frameCount++; window.peakY = Math.max(window.peakY, g.player.body.y); };
  }, touch);
  const frames = async n => { const f = await page.evaluate(() => window.frameCount); await page.waitForFunction(k => window.frameCount >= k, f + n, { timeout: 90000 }); };
  const isOpen = () => page.evaluate(() => window.S.game.hud.bannerOpen);
  const open = async kind => {
    await page.evaluate(kind => {
      const g = window.S.game;
      if (kind === 'card') { g.hud.presenceCard('wake.name', ['wake.name']); return; }
      const c = document.createElement('canvas');
      c.width = 896; c.height = 512;
      const x = c.getContext('2d');
      x.fillStyle = '#456'; x.fillRect(0, 0, 896, 512);
      g.readWallPanel(c);
    }, kind);
    await frames(4);
    assert.equal(await isOpen(), true, `${kind} must be open`);
    await page.evaluate(() => { window.peakY = -Infinity; window.floorY = window.S.game.player.body.y; });
  };
  const jumpWith = {
    keyboard: async () => { await page.keyboard.down('Space'); await frames(8); await page.keyboard.up('Space'); },
    gamepad: async () => { await page.evaluate(() => { window.padDown = 0; }); await frames(8); await page.evaluate(() => { window.padDown = null; }); },
    touch: async () => {
      const at = await page.evaluate(() => { const r = document.querySelector('#touch [data-a="jump"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
      await page.touchscreen.tap(at.x, at.y); await frames(8);
    },
  };
  await frames(30);
  for (const device of touch ? ['touch'] : ['keyboard', 'gamepad']) for (const kind of ['panel', 'card']) {
    await open(kind);
    if (kind === 'panel') await rec.shot(`${device}-${kind}`);
    await jumpWith[device]();
    assert.equal(await isOpen(), false, `${kind} must close with jump on ${device}`);
    const rise = await page.evaluate(() => window.peakY - window.floorY);
    assert.ok(rise < 0.05, `the closing jump on ${device} lifted the player ${rise}`);
    rec.step(`${kind} closed with jump on ${device}, no lift`);
    console.log(device, kind, 'ok', rise);
    await page.evaluate(() => { const i = window.S.game.input; i.engaged = true; });
    await frames(4);
  }
  if (!touch) {
    await page.evaluate(() => window.S.game.input.use('keyboard'));
    await page.evaluate(() => { window.peakY = -Infinity; window.floorY = window.S.game.player.body.y; });
    await jumpWith.keyboard();
    const rise = await page.evaluate(() => window.peakY - window.floorY);
    assert.ok(rise > 0.3, `a jump in play must still lift the player, got ${rise}`);
    console.log('jump in play', rise);
  }
});

try { await check(false); await check(true); } finally { await browser.close(); }
