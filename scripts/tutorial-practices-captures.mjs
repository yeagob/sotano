/** Recreate the localized tutorial captures with the production Practices HUD, using isolated example inventories.
 * Run with CHROMIUM_EXECUTABLE=/usr/bin/chromium node scripts/tutorial-practices-captures.mjs.
 * The layout-only crop omits the irrelevant menu rows; it does not change stat names, icons, values or effects.
 */
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const groups = {
  cast: ['damage', 'fireRate', 'size'],
  trajectory: ['shotSpeed', 'range', 'gravity'],
  break: ['mining', 'crush', 'headbutt'],
  move: ['moveSpeed', 'jump', 'airJumps'],
  walls: ['ledgeGrab', 'wallSlide', 'wallJumps'],
  pace: ['run', 'dash', 'crouch'],
  collect: ['reach', 'carry', 'magnet'],
  cubes: ['kick', 'throw'],
  resist: ['maxHearts', 'invuln', 'breath'],
  terrain: ['lavaWalk', 'sandTravel', 'walkSlow'],
  bombs: ['bombRadius', 'bombDamage', 'missile'],
  patterns: ['twinCast', 'triad', 'spiral'],
  special: ['flightDamage', 'freezeSphere', 'airShield'],
  discover: ['luck', 'prescience', 'recipes'],
};
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const view = { width: 1000, height: 800 };
const out = mkdtempSync(join(tmpdir(), 'roots-practices-capture-'));
try {
  for (const lang of (process.env.FIRST_ONLY ? ['es'] : ['es', 'en'])) {
    const url = server.resolvedUrls.local[0] + '?lang=' + lang + '&seed=S2AA-AABL';
    const rec = await startRecording(browser, {
      feature: 'tutorial-practices', slug: 'menu-' + lang, issue: 911, viewport: view, url, navigate: false,
      title: 'Practices tutorial interface captures', description: 'Open the real game and capture localized elements of its Practices HUD from an isolated example inventory.',
      designDoc: 'docs/design/built/levels/roots/TUTORIAL-PAGES.md', seed: 'S2AA-AABL',
    });
    let failure;
    try {
      const page = rec.page;
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.locator('#loading.hide').waitFor({ state: 'attached', timeout: 120000 });
      await page.locator('#play').click({ timeout: 60000 });
      await page.waitForFunction(() => window.S?.game?.input.playing, null, { timeout: 120000 });
      await page.evaluate(async () => {
        const g = window.S.game;
        const { ITEMS } = await import('/src/content/items/index.ts');
        const ids = ['grounding', 'grounding', 'exposure', 'habitstack', 'kaizen', 'fartlek', 'irimi'];
        for (const tag of ['root','sacral']) {
          const need = tag === 'root' ? 4 : 3;
          let n = ids.filter(id => ITEMS.find(i => i.id === id)?.tags?.includes(tag)).length;
          for (const item of ITEMS.filter(i => i.tags?.includes(tag) && !i.tags.includes(tag === 'root' ? 'sacral' : 'root'))) {
            if (n >= need) break;
            if (!ids.includes(item.id)) { ids.push(item.id); n++; }
          }
        }
        for (const id of ids) g.grant(id);
      });
      // Open via the production keyboard input and verify the inventory.
      await page.keyboard.press('Tab');
      await page.locator('#overlay[data-tab="items"] #inventory').waitFor({ state: 'visible', timeout: 30000 });
      await page.locator('#inventory .tile[data-id="grounding"]').focus(); // do not let mouse hover select a different practice
      await page.locator('#inventory .tile[data-id="grounding"]').dispatchEvent('click');
      await page.evaluate(() => {
        window.S.game.frame = () => {}; // hold the real rendered inventory; no game simulation during crops
        return document.fonts.ready;
      });
      assert.equal(await page.locator('#inventory h2').textContent(), lang === 'es' ? 'Prácticas' : 'Practices');
      rec.step('Open Practices with Tab and select the Grounding practice');
      rec.element('menu', await page.locator('#inventory h2').textContent());

      const dir = join(out, lang);
      mkdirSync(dir, { recursive: true });
      const capture = async (slug, build) => {
        await page.evaluate(build, slug);
        const clip = await page.locator('#training-capture').boundingBox();
        assert(clip && clip.width === 272 && clip.height === 424, 'capture frame has the intended size');
        const png = await page.screenshot({ clip, animations: 'disabled', timeout: 30000 });
        const dest = dir + '/' + slug + '.webp';
        const convert = spawnSync('convert', ['png:-', '-strip', '-quality', '90', 'webp:' + dest], { input: png });
        assert.equal(convert.status, 0, String(convert.stderr));
        console.log('Captured', dest);
        await page.evaluate(() => document.querySelector('#training-capture')?.remove());
        rec.step('Captured localized ' + slug);
      };
      await page.evaluate(() => {
        window.trainingStage = () => {
          const section = document.createElement('section');
          section.id = 'training-capture';
          // Keep the game’s inventory CSS and palette, reframe only the selected real rows.
          Object.assign(section.style, {
            position: 'fixed', inset: '24px auto auto 24px', zIndex: '2147483000', width:'272px', height:'424px',
            color: 'var(--ui-text-2)', background:'var(--pal-ink-void, #161213)', padding:'12px', boxSizing:'border-box', overflow:'hidden',
            display:'flex', flexDirection:'column', justifyContent: 'start', gap:'10px', textAlign:'left',
          });
          document.querySelector('#inventory').append(section);
          return section;
        };
        window.trainingClone = (selector) => {
          const source = document.querySelector('#inventory ' + selector);
          if (!source) throw new Error('Missing production HUD element: ' + selector);
          return source.cloneNode(true);
        };
      });
      const captureStats = async () => {
      for (const [slug, keys] of Object.entries(groups)) {
        const names = await page.evaluate((keys) => keys.map(k => document.querySelector('#inventory .stat-entry [data-stat="' + k + '"]')?.closest('dt')?.textContent),keys);
        assert(names.every(Boolean), slug + ' has every real stat row');
        await page.evaluate(keys => { window.trainingKeys = keys; }, keys);
        await capture(slug, (topic) => {
          const keys = window.trainingKeys;
          const stage = window.trainingStage();
          for (const [i,k] of keys.entries()) {
            const row = document.querySelector('#inventory .stat-entry [data-stat="' + k + '"]').closest('.stat-entry').cloneNode(true);
            Object.assign(row.style, { position:'absolute', left:'12px', right:'12px', top:(128 + i * (324 / keys.length))+'px', display:'block', padding:'8px', background:'var(--ui-line)' });
            const dt = row.querySelector('dt'), dd = row.querySelector('dd');
            Object.assign(dt.style,{fontSize:'18px',fontWeight:'bold',lineHeight:'1.1'});
            Object.assign(dd.style,{paddingLeft:'31px',marginTop:'3px',fontSize:'15px'});
            stage.append(row);
          }
          if (topic === 'trajectory') {
            // Different line shapes illustrate an earlier fall and a longer straight flight, not measured trajectories.
            const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
            svg.setAttribute('viewBox','0 0 248 84');
            svg.style.cssText = 'position:absolute;top:18px;left:12px;width:248px;height:84px';
            svg.innerHTML = '<path d="M10 15H230M10 15V75" stroke="#66787d" stroke-dasharray="3 4" fill="none"/><path d="M11 15H75Q158 15 170 77" stroke="#dc815e" stroke-width="4" fill="none"/><path d="M11 15H125Q202 15 217 77" stroke="#efc177" stroke-width="3" fill="none"/><path d="M11 15H176Q215 15 238 45" stroke="#b1ece2" stroke-width="3" fill="none"/>';
            stage.append(svg);
          }
        });
      }
      };
      for (const slug of (process.env.FIRST_ONLY ? ['practices'] : ['practices','stats','chakras','modifiers','copies','synergies','open-chakra'])) {
        await capture(slug, name => {
          const stage = window.trainingStage();
          const clone = window.trainingClone;
          const title = () => {
            const h = clone('h2');
            h.style.cssText = 'font: 28px/1.1 "Pixelify Sans",sans-serif; margin:4px 0; color: var(--ui-text)';
            return h;
          };
          const card = () => clone('.detail');
          const chakraTree = () => document.querySelector('#inventory summary[data-id="chakras"]').parentElement.cloneNode(true);
          const statsBlock = () => document.querySelector('#inventory summary[data-id="stats"]').parentElement.cloneNode(true);
          if (name === 'practices' || name === 'copies') {
            const grid = clone('.grid');
            for (const b of [...grid.children].slice(name === 'copies' ? 1 : 3)) b.remove();
            stage.append(title(), grid);
            const c = card();
            c.querySelectorAll('.d-block').forEach(x => { if (!x.classList.contains('d-game')) x.remove();
            for (const x of c.querySelectorAll('.d-game p:not(.effect)')) x.remove();
            Object.assign(c.querySelector('.d-name').style,{fontSize:'21px',overflowWrap:'normal'}); });
            stage.append(c);
          }
          if (name === 'modifiers') {
            const c = card();
            for (const b of c.querySelectorAll('.d-block')) if (!b.classList.contains('d-stats')) b.remove();
            c.querySelector('.d-name').style.fontSize = '21px';
            for (const fx of c.querySelectorAll('.fx li')) {
              fx.style.gap = '4px';
              fx.style.padding = '4px';
              fx.querySelector('b').style.fontSize = '17px';
            }
            stage.style.justifyContent = 'center';
            stage.append(c);
          }
          if (name === 'stats') {
            const section = statsBlock();
            section.open = true;
            const grid = section.querySelector('.stat-grid');
            for (const b of [...grid.children].slice(0,6).reverse()) if (b.querySelector('[data-stat="damage"]')) b.style.outline = '1px solid var(--ui-gold)';
            for (const b of [...grid.children].slice(6)) b.remove();
            stage.append(title(), section);
          }
          if (name === 'chakras' || name === 'open-chakra') {
            const tree = chakraTree();
            tree.open = true;
            if (name === 'chakras') {
              for (const row of tree.querySelectorAll('li')) {
                row.style.margin = '2px 0';
                row.style.padding = '2px 7px';
                if (row.classList.contains('on')) row.querySelector('span')?.remove();
              }
            }
            if (name === 'open-chakra') {
              const list = tree.querySelector('ul,ol');
              if (!list) throw new Error('Missing chapter list');
              for (const b of [...list.children].slice(0, -2)) b.remove();
              stage.style.justifyContent = 'center';
            }
            stage.append(tree);
          }
          if (name === 'synergies') {
            const block = clone('.syns');
            const item = [...block.querySelectorAll('li.on')].find(li => li.textContent.includes('Total Expansion') || li.textContent.includes('Expansión total'));
            if (!item) throw new Error('Missing active Total Expansion synergy: '+block.textContent);
            block.replaceChildren(item);
            const h = document.querySelector('#inventory .syns').previousElementSibling.cloneNode(true);
            stage.style.justifyContent = 'center';
            stage.append(h, block);
          }
        });
      }
      if (!process.env.FIRST_ONLY) await captureStats();
      await rec.shot('real-practices-menu');
      rec.element('chakra menu', await page.locator('#inventory summary[data-id="chakras"]').textContent());
    } catch (error) { failure = error; throw error; }
    finally { await rec.context.close(); console.log(JSON.stringify(await rec.finish({ result: failure ? 'fail' : 'pass', failure: failure?.message }))); }
  }
  cpSync(out, 'public/book/training', { recursive: true });
} finally {
  rmSync(out, { recursive: true, force: true });
  await browser.close();
  server.httpServer.closeAllConnections();
  await server.close();
}
