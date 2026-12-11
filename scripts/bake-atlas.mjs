import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';

import { atlasInputsDigest, atlasStamp } from './atlas-inputs.ts';

const check = process.argv.includes('--check');
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined });
  const page = await browser.newPage();
  await page.goto(new URL('robots.txt', server.resolvedUrls.local[0]).href);
  const proof = await page.evaluate(async check => {
    const { buildProceduralAtlas, prepareBakedAtlas, buildAtlas } = await import('/src/render/atlas.ts');
    const original = buildProceduralAtlas().image;
    if (!check) return original.toDataURL('image/png').split(',')[1];
    // Load the checked-in bytes directly so a failed decode cannot pass through the procedural fallback.
    const image = new Image();
    image.src = '/atlas-umbral.png';
    await image.decode();
    if (original.width !== image.naturalWidth || original.height !== image.naturalHeight) return false;
    await prepareBakedAtlas();
    const baked = buildAtlas().image;
    const candidate = document.createElement('canvas');
    candidate.width = image.naturalWidth; candidate.height = image.naturalHeight;
    candidate.getContext('2d').drawImage(image, 0, 0);
    const pixels = c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const expected = pixels(original);
    return pixels(candidate).every((byte, i) => byte === expected[i])
      && pixels(baked).every((byte, i) => byte === expected[i]);
  }, check);
  if (check) {
    if (!proof || (await readFile(atlasStamp, 'utf8')).trim() !== atlasInputsDigest()) throw new Error('Baked atlas differs. Regenerate it with npm run atlas:bake.');
    console.log('Baked atlas matches the procedural source pixel for pixel.');
  } else {
    await writeFile(new URL('../public/atlas-umbral.png', import.meta.url), Buffer.from(proof, 'base64'));
    await writeFile(atlasStamp, atlasInputsDigest() + '\n');
    console.log('Wrote public/atlas-umbral.png and its source stamp');
  }
} finally {
  await browser?.close();
  await server.close();
}
