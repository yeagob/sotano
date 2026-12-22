// The preview of a news item for the owner (.claude/skills/sotano-news/SKILL.md §5): the panel open in both languages, on
// a desktop and at a phone's size, from a running dev server. It ignores the switch and stores nothing.
//
//   npx vite --port 5188 --strictPort      (in another terminal)
//   node scripts/news-capture.mjs <news id> [http://localhost:5188/]
//
// The pictures are in the shots/ of each run folder it prints (.local/recordings/news-panel/).

import { chromium } from 'playwright';
import { recorded } from './recording.mjs';

const [id, base = 'http://localhost:5188/'] = process.argv.slice(2);
if (!id) { console.error('usage: node scripts/news-capture.mjs <news id> [url]'); process.exit(1); }

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const lang of ['es', 'en']) for (const [size, viewport] of [['desktop', { width: 1280, height: 800 }], ['phone', { width: 812, height: 375 }]]) {
    let dir = '';
    await recorded(browser, {
      feature: 'news-panel', slug: `preview-${lang}-${size}`, viewport, designDoc: 'docs/design/built/feel/NEWS.md',
      title: `News preview: ${id}, ${lang}, ${size}`, description: 'Opens the news item as a preview and captures its top and its end. Passes when the panel opens.',
      url: `${base}?lang=${lang}&news=${id}`,
    }, async rec => {
      dir = rec.relativeDir;
      await rec.page.locator('#news.show').waitFor({ timeout: 120000 });
      await rec.page.waitForTimeout(800);
      rec.element('#news-title', await rec.page.locator('#news-title').innerText());
      await rec.shot('top');
      rec.step('scroll to the end');
      await rec.page.evaluate(() => { const s = document.querySelector('.news-scroll'); s.scrollTop = s.scrollHeight; });
      await rec.shot('end');
    });
    console.log(dir);
  }
} finally { await browser.close(); }
