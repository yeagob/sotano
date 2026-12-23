import { existsSync, lstatSync, realpathSync, rmSync, readdirSync } from 'node:fs';
import { resolve, sep, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
const dist = resolve(workspace, 'dist-crazygames');
if (!existsSync(join(dist, 'index.html')) || !existsSync(join(dist, 'assets')) ||
    lstatSync(dist).isSymbolicLink() || !realpathSync(dist).startsWith(workspace + sep)) {
  throw new Error('Expected the dedicated, freshly generated portal output directory.');
}
// The portal has no marketing/SEO/news UI. Keep gameplay audio, book art, fonts, atlas, both realms and the panel frame.
for (const name of ['marketing', 'news', 'robots.txt', 'sitemap.xml', 'llms.txt', 'social-card.jpg',
  'social-card-umbral.jpg', 'the-roots-cover.jpg', 'header_low.jpeg']) {
  const target = resolve(dist, name);
  if (!target.startsWith(dist + sep)) throw new Error('Unexpected pruning path');
  if (existsSync(target)) {
    if (!realpathSync(target).startsWith(dist + sep)) throw new Error('Pruning target resolves outside portal output');
    rmSync(target, { recursive: lstatSync(target).isDirectory(), force: false });
  }
}
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const target = join(dir, e.name);
    return e.isDirectory() ? files(target) : [lstatSync(target).size];
  });
}
const sizes = files(dist);
const bytes = sizes.reduce((a, b) => a + b, 0);
console.log(`CrazyGames output: ${sizes.length} files, ${bytes} bytes (${(bytes / 1e6).toFixed(2)} MB uncompressed).`);
if (sizes.length > 1500 || bytes > 50e6) throw new Error('CrazyGames Basic Launch file-count or initial bundle limit exceeded (no SDK).');
if (bytes > 20e6) console.warn('Above the 20 MB mobile-homepage initial bundle target (no SDK).');
