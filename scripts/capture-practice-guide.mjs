// Take authentic captures of the same UI component used by the game and practice editor.
// CHROMIUM_EXECUTABLE=/usr/bin/chromium node scripts/capture-practice-guide.mjs
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
const base = fileURLToPath(new URL('..', import.meta.url));
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const temp = mkdtempSync(join(tmpdir(), 'roots-practice-guide-'));
const out = join(base, 'public/book/practices');
const rows = { en: {}, es: {} };
const css = readFileSync(join(base, 'index.html'), 'utf8');
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 900, height: 1080 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await page.route('**/practice-capture.html', route => route.fulfill({ contentType:'text/html', body: css.replace(/<script type="module" src="\/src\/entry\.ts"><\/script>/, '') }));
  await page.goto(server.resolvedUrls.local[0] + 'practice-capture.html', { waitUntil: 'domcontentloaded' });
  const ids = await page.evaluate(async () => {
    const { GUIDE_PRACTICES } = await import('/src/content/book/practice-guide.ts');
    const { practiceDetailHtml } = await import('/src/game/practice-card.ts');
    const { itemText, practiceTeaching } = await import('/src/i18n/content.ts');
    const { setLocale } = await import('/src/i18n/index.ts');
    const { applyPaletteCss } = await import('/src/render/icons.ts');
    const { HUD_ICONS } = await import('/src/content/hud-icons.ts');
    applyPaletteCss(HUD_ICONS);
    const el = document.getElementById('inventory');
    document.body.replaceChildren(el);
    window.testCapture = (i, lang) => {
      setLocale(lang);
      document.documentElement.lang = lang;
      const d = GUIDE_PRACTICES[i];
      const tx = itemText(d), lesson = practiceTeaching(d);
      el.innerHTML = practiceDetailHtml(d, tx, lesson);
      // The digest runs in Node without requiring a second copy of the visual markup.
      return practiceDetailHtml(d, tx, lesson, [], source => JSON.stringify(source.icon));
    };
    return GUIDE_PRACTICES.map(d => d.id);
  });
  const cdp = await page.context().newCDPSession(page);
  await page.addStyleTag({ content: ':root { --u:2px } #inventory { display:block!important; position:absolute!important; width:784px; inset:0 auto auto 0!important; padding:0!important; background:#1b1815 } #inventory .detail { margin:0 }' });
  await page.evaluate(async () => { await document.fonts.load('20px "Pixelify Sans"'); await document.fonts.ready; });
  let max = 0;
  for (const lang of ['en', 'es']) for (const [i, id] of ids.entries()) {
    const markup = await page.evaluate(({ i, lang }) => window.testCapture(i, lang), { i, lang });
    rows[lang][id] = createHash('sha256').update(markup).digest('hex');
    await page.evaluate(async () => {
      await document.querySelector('#inventory .d-head img').decode();
      await new Promise(resolve => requestAnimationFrame(resolve));
    });
    const clip = await page.locator('#inventory .detail').boundingBox();
    if (!clip || clip.width !== 784 || clip.height > 1000) throw Error(`Invalid or clipped ${lang}/${id}: ${JSON.stringify(clip)}`);
    max = Math.max(max, clip.height);
    const shot = await cdp.send('Page.captureScreenshot', { format:'png', clip: { x: 0, y: 0, width: clip.width, height: Math.ceil(clip.height), scale: 1 }, captureBeyondViewport:false });
    writeFileSync(join(temp, `${lang}-${i}.png`), Buffer.from(shot.data, 'base64'));
    const icon = await page.locator('#inventory .d-head img').boundingBox();
    writeFileSync(join(temp, `${lang}-${i}.json`), JSON.stringify(icon));
    if (i % 22 === 0) console.log(lang, i + 1, id);
  }
  mkdirSync(out, { recursive: true });
  const generator = `from PIL import Image
import sys, os, math, json
root, tmp, count = sys.argv[1], sys.argv[2], int(sys.argv[3])
for lang in ['en', 'es']:
  os.makedirs(os.path.join(root, lang), exist_ok=True)
  for page in range(math.ceil(count/22)):
    canvas = Image.new('RGB', (2400, 2160), '#1b1815')
    overlays = []
    for cell in range(22):
      n=page*22+cell
      if n>=count: break
      im=Image.open(os.path.join(tmp, lang+'-'+str(n)+'.png')).convert('RGB')
      original = im.copy()
      im.thumbnail((600,360), Image.Resampling.LANCZOS)
      # Text keeps the existing high-quality reduction, while the icon's approved
      # pixel art remains unblended and is not changed by whole-sheet quantization.
      rect = json.load(open(os.path.join(tmp, lang+'-'+str(n)+'.json')))
      box = (round(rect['x']), round(rect['y']), round(rect['x']+rect['width']), round(rect['y']+rect['height']))
      scaled = tuple(round(v * (im.width/original.width if i%2==0 else im.height/original.height)) for i,v in enumerate(box))
      icon = original.crop(box).resize((scaled[2]-scaled[0],scaled[3]-scaled[1]),Image.Resampling.NEAREST)
      origin = ((cell%4)*600+(600-im.width)//2,(cell//4)*360+(360-im.height)//2)
      canvas.paste(im, origin)
      overlays.append((icon, (origin[0]+scaled[0],origin[1]+scaled[1])))
    # Restore the previous small atlas budget for text and background. The actual
    # native icon rectangles are composited AFTER quantization, byte-for-byte.
    canvas = canvas.quantize(colors=80, dither=Image.Dither.NONE).convert('RGB')
    for icon, position in overlays:
      canvas.paste(icon, position)
    canvas.save(os.path.join(root, lang, 'page-'+str(page+1)+'.webp'), 'WEBP', lossless=True, method=6)
`;
  const result = spawnSync('python', ['-c', generator, out, temp, String(ids.length)], { encoding: 'utf8' });
  if (result.status !== 0) throw Error(result.stderr);
  writeFileSync(join(base, 'tests/fixtures/practice-guide-content.json'), JSON.stringify(rows, null, 2) + '\n');
  console.log(`Captured ${ids.length} cards per language; tallest unscaled card: ${max}px`);
} finally {
  await browser?.close();
  server.httpServer.closeAllConnections();
  await server.close();
  rmSync(temp, { recursive:true, force:true });
}
