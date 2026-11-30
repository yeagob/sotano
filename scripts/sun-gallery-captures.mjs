// The Sun's art captures for the sotano-art gate (docs/art/sky/totality.md): the gallery's sky-totality section in
// colour, in greyscale and under the three colour-blindness filters the gallery offers. Each capture is a Playwright
// run and is recorded with its metadata (.claude/skills/sotano-recordings/SKILL.md) under .local (git-ignored):
//
//   node scripts/sun-gallery-captures.mjs
//
// The gallery is deterministic (?gallery=sky-totality), so the same captures come out on every run.

import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)('playwright');
const sleep = ms => new Promise(r => setTimeout(r, ms));

const FILTERS = [['colour', ''], ['grey', 'grey'], ['deutan', 'deutan'], ['protan', 'protan'], ['tritan', 'tritan']];

const server = await createServer({ root, logLevel: 'error', server: { port: 0 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

let result = 'pass', failure = null;
const files = [];
const rec = await startRecording(browser, {
  feature: 'sun-fire',
  slug: 'gallery-captures',
  issue: null,
  title: 'The Sun in the gallery: colour, greyscale and three colour-blindness filters',
  description: 'The sky-totality section of the gallery (the Sun from the solar approach, its volume at the last jump), captured in colour and under each filter the gallery offers. Captures for the sotano-art gate; a pass means every capture was written.',
  url: `${base}?gallery=sky-totality`,
  designDoc: 'docs/design/built/levels/totality/THRESHOLD.md',
  viewport: { width: 1280, height: 720 },
});
try {
  for (const [name, filter] of FILTERS) {
    const url = `${base}?gallery=sky-totality${filter ? `&filter=${filter}` : ''}`;
    rec.step(`the gallery, ${name}`);
    await rec.page.goto(url);
    await rec.page.waitForFunction(() => document.querySelectorAll('canvas').length > 0, null, { timeout: 120_000 });
    await sleep(4000);
    await rec.shot(`totality-${name}`);
    files.push(`shots/totality-${name}.png`);
  }
} catch (e) {
  result = 'fail';
  failure = e instanceof Error ? e.message : String(e);
} finally {
  const meta = await rec.finish({ result, failure });
  console.log(JSON.stringify({ dir: rec.relativeDir, result: meta.result, failure: meta.failure, files }));
  await browser.close();
  await server.close();
}
process.exit(result === 'pass' ? 0 : 1);
