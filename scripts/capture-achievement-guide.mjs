// Capture the actual in-game achievement HUD, using isolated test fixtures, not claiming 100 natural playthroughs.
// Run: CHROMIUM_EXECUTABLE=/usr/bin/chromium node scripts/capture-achievement-guide.mjs [max-count]
// These assets depict the award UI only: no synthetic gameplay scenes or fabricated outcomes.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
const base = new URL('..', import.meta.url).pathname;
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
const tmp = mkdtempSync(join(tmpdir(), 'roots-ach-guide-'));
try {
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, reducedMotion: 'reduce' });
  // The actual production page/CSS and Hud prototype, with the 3D boot removed for a fast, isolated capture.
  const source = readFileSync(join(base,'index.html'),'utf8').replace(/<script type="module" src="\/src\/entry\.ts"><\/script>/, '');
  await page.route('**/hud-test.html', route => route.fulfill({ contentType:'text/html', body:source }));
  await page.goto(server.resolvedUrls.local[0] + 'hud-test.html', {waitUntil:'domcontentloaded'});
  const ids = await page.evaluate(async () => {
    const { Hud } = await import('/src/game/hud.ts');
    const { applyPaletteCss } = await import('/src/render/icons.ts');
    const { HUD_ICONS } = await import('/src/content/hud-icons.ts');
    applyPaletteCss(HUD_ICONS);
    const el = document.getElementById('achievement');
    document.body.replaceChildren(el);
    window.testHud = Object.create(Hud.prototype);
    window.testHud.achievementEl = el;
    window.testHud.lastAchievement = null;
    return (await import('/src/content/achievements.ts')).ACHIEVEMENTS.map(a => a.id);
  });
  const take = Number(process.argv[2] || ids.length);
  const cdp = await page.context().newCDPSession(page);
  await page.addStyleTag({content:'canvas { visibility:hidden!important } #achievement { transition:none!important; animation:none!important; width:400px!important; height:220px!important; display:flex!important; align-items:center!important; background:#1b1815!important } #achievement > .ach { width:100%!important }'});

  for (const lang of ['en','es']) {
    await page.evaluate(async lang => (await import('/src/i18n/index.ts')).setLocale(lang), lang);
    const out = join(base,'public','book','achievements',lang);
    mkdirSync(out,{recursive:true});
    for (let i=0;i<Math.min(take,ids.length);i++) {
      const id=ids[i], path=join(tmp,lang+'-'+i+'.png');
      await page.evaluate(({id}) => {
        const keys = { name:`achievement.${id}.name`, desc:`achievement.${id}.desc`, kicker:'achievement.card.kicker', mastery:'achievement.card.mastery' };
        window.testHud.achievementNotice(keys, 1, 120_000, () => {});
        // The level is awarded in earned order, not catalogue order. Omit it rather than show a fictional level.
        document.querySelector('#achievement .ach-mastery').style.display='none';
      }, {id});
      const rect = await page.locator('#achievement').boundingBox();
      if (!rect || rect.width !== 400 || rect.height !== 220) throw Error('HUD bounds: '+JSON.stringify(rect));
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
      const shot = await cdp.send('Page.captureScreenshot', { format:'png', clip: {...rect, scale:1}, captureBeyondViewport:false });
      writeFileSync(path, Buffer.from(shot.data, 'base64'));

      console.log(lang, i+1, id);
    }
  }
  // Each image sheet contains exactly one 4×6 spread; final spread may have unused cells.
  const generator = `from PIL import Image
import sys, os, math
root, tmp, count = sys.argv[1], sys.argv[2], int(sys.argv[3])
for lang in ['en', 'es']:
  os.makedirs(os.path.join(root, lang), exist_ok=True)
  for page in range(math.ceil(count/22)):
    canvas = Image.new('RGB', (1600, 1320), '#1b1815')
    for cell in range(22):
      n=page*22+cell
      if n>=count: break
      im=Image.open(os.path.join(tmp, lang+'-'+str(n)+'.png')).convert('RGB')
      im.thumbnail((400,220), Image.Resampling.LANCZOS)
      canvas.paste(im, ((cell%4)*400+(400-im.width)//2,(cell//4)*220+(220-im.height)//2))
    canvas.save(os.path.join(root, lang, 'page-'+str(page+1)+'.webp'), 'WEBP', quality=82, method=5)
`;
  const result = spawnSync('python', ['-c', generator, join(base,'public','book','achievements'), tmp, String(Math.min(take,ids.length))], {encoding:'utf8'});
  if(result.status !== 0) throw Error(result.stderr);
  writeFileSync(join(base,'public','book','achievements','CAPTURE-NOTES.txt'),
    'These are captures of the actual in-game achievement HUD shown using isolated test fixtures. They do not claim each condition was naturally played. The dynamically awarded mastery line is hidden to avoid representing a false level.\n');
} finally { await browser?.close(); server.httpServer.closeAllConnections(); await new Promise(resolve=>server.httpServer.close(resolve)); rmSync(tmp,{recursive:true,force:true}); }
