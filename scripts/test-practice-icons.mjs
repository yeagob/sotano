/** CHROMIUM_EXECUTABLE=/usr/bin/chromium node scripts/test-practice-icons.mjs */
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 2, hasTouch: true });
  await page.route('**/practice-proof.html', route => route.fulfill({
    contentType: 'text/html',
    body: html.replace(/<script type="module" src="\/src\/entry\.ts"><\/script>/, ''),
  }));
  await page.goto(server.resolvedUrls.local[0] + 'practice-proof.html');
  const result = await page.evaluate(async () => {
    const { ITEM_BY_ID } = await import('/src/content/items/index.ts');
    const { palCss } = await import('/src/content/palette.ts');
    const { iconCanvas, iconDataUrl, iconTexture } = await import('/src/render/icons.ts');
    const { practiceBannerHtml, practiceDetailHtml } = await import('/src/game/practice-card.ts');
    const { itemText, practiceTeaching } = await import('/src/i18n/content.ts');
    const { Pickups } = await import('/src/entities/pickups.ts');

    function legacyCanvas(icon, scale) {
      const c = document.createElement('canvas');
      c.width = c.height = 14 * scale;
      const g = c.getContext('2d');
      const solid = (x, y) => x >= 0 && x < 12 && y >= 0 && y < 12 && icon.rows[y][x] !== '.';
      g.fillStyle = palCss('ink.line');
      for (let y = -1; y <= 12; y++) for (let x = -1; x <= 12; x++) {
        if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) {
          g.fillRect((x + 1) * scale, (y + 1) * scale, scale, scale);
        }
      }
      for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
        if (!solid(x, y)) continue;
        g.fillStyle = '#' + icon.palette[icon.rows[y][x]].toString(16).padStart(6, '0');
        g.fillRect((x + 1) * scale, (y + 1) * scale, scale, scale);
        if (!solid(x, y - 1) && scale >= 3) {
          g.fillStyle = 'rgba(255,255,255,0.25)';
          g.fillRect((x + 1) * scale, (y + 1) * scale, scale, Math.max(1, scale >> 2));
        }
      }
      return c;
    }
    const { GENERATION_ITEMS } = await import('/src/content/items/index.ts');
    const legacy = GENERATION_ITEMS.filter(d => d.icon.rows.length === 12);
    for (const def of legacy) for (const scale of [1, 2, 3, 4, 5, 6]) {
      if (iconCanvas(def, scale).toDataURL() !== legacyCanvas(def.icon, scale).toDataURL()) {
        throw Error('Legacy pixel mismatch: ' + def.id + '@' + scale);
      }
    }

    const base = { ...ITEM_BY_ID.get('bilateral'), id: 'legacy-test-fixture', icon: legacy[0].icon };
    const fixture = { ...base, id: 'detailed-test-fixture', icon: {
      rows: Array.from({ length: 48 }, (_, y) => y < 4 || y >= 44 ? 'x' + '.'.repeat(46) + 'x' :
        '.'.repeat(20) + 'x'.repeat(8) + '.'.repeat(20)),
      palette: { x: 0xf29a50 },
    } };
    const c = iconCanvas(fixture, 4);
    if (c.width !== 56 || c.height !== 56 || c !== iconCanvas(fixture, 2) ||
        iconDataUrl(fixture, 2) !== iconDataUrl(fixture, 6)) throw Error('Native raster not shared');
    const g = c.getContext('2d');
    for (const x of [4, 51]) for (const y of [4, 51]) {
      if (g.getImageData(x, y, 1, 1).data.join(',') !== '242,154,80,255') throw Error('Clipped or off-centre art');
    }
    if (g.getImageData(0, 4, 1, 1).data[3] || g.getImageData(55, 51, 1, 1).data[3] ||
        g.getImageData(0, 0, 1, 1).data[3]) throw Error('Native art padding is not transparent');

    const pickups = new Pickups({ add() {} });
    const previous = pickups.add('item', 0, 0, 0, 0, base).obj.getObjectByName('icon');
    const current = pickups.add('item', 0, 0, 0, 0, fixture).obj.getObjectByName('icon');
    if (!previous.scale.equals(current.scale) || current.material.map !== iconTexture(fixture) ||
        current.material.map === previous.material.map ||
        current.material.map.magFilter !== previous.material.map.magFilter ||
        current.material.map.minFilter !== previous.material.map.minFilter ||
        current.material.map.generateMipmaps) throw Error('World sprite size or texture strategy changed');

    const banner = document.getElementById('banner'), pause = document.getElementById('inventory');
    const hud = document.getElementById('items');
    for (const el of [banner, pause, hud]) el.style.setProperty('display', 'block', 'important');
    let legacyDisplay;
    for (const def of [base, fixture]) {
      banner.innerHTML = practiceBannerHtml(def, itemText(def), [], [], 'touch');
      pause.innerHTML = practiceDetailHtml(def, itemText(def), practiceTeaching(def));
      hud.innerHTML = '<img alt="" src="' + iconDataUrl(def, 2) + '">';
      const imgs = [banner, pause, hud].map(el => el.querySelector('img'));
      await Promise.all(imgs.map(img => img.decode()));
      const display = imgs.map(img => [img.getBoundingClientRect().width, img.getBoundingClientRect().height]);
      if (def === base) legacyDisplay = display;
      else if (JSON.stringify(display) !== JSON.stringify(legacyDisplay) ||
          imgs.some(img => img.naturalWidth !== 56) || display.some(([w, h]) => !w || !h)) {
        throw Error('Mobile HUD, pickup banner or book/pause component resized the detailed icon');
      }
    }
    return { legacy: legacy.length, display: legacyDisplay, sceneRaster: c.width };
  });
  console.log('PASS practice icons, mobile DPR 2,', JSON.stringify(result));
} finally {
  await browser?.close();
  server.httpServer.closeAllConnections();
  await server.close();
}
