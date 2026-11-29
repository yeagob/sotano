// Shrinks the images in public/ with ffmpeg (no npm dependency; sharp is not installed).
//
//   node scripts/shrink-images.mjs [originals-dir]
//
// The first run copies every original out of the repository, into originals-dir (default
// ../Sotano-assets-original next to the repository), and never overwrites a copy that is already
// there. Every later run encodes from that copy, so running it twice never compresses twice.
// A file is replaced only when the new encoding is smaller. Sizes and dimensions never change,
// so og:image and the social card keep their 1200 × 630.

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const originals = resolve(process.argv[2] ?? join(root, '..', 'Sotano-assets-original'));
if (originals.startsWith(resolve(root))) { console.error('shrink-images: the originals must live outside the repository'); process.exit(2); }

/** ffmpeg arguments per extension. WebP and JPEG are re-encoded at a lower quality; a PNG is reduced to its
 *  256 best colours with error diffusion (lossless PNG compression alone saves nothing on painted art). */
const ENCODE = {
  '.webp': ['-c:v', 'libwebp', '-quality', '72', '-compression_level', '6', '-preset', 'picture'],
  '.jpg': ['-c:v', 'mjpeg', '-q:v', '4', '-huffman', 'optimal'],
  '.jpeg': ['-c:v', 'mjpeg', '-q:v', '4', '-huffman', 'optimal'],
  '.png': ['-vf', 'split[a][b];[a]palettegen=max_colors=256:stats_mode=full[p];[b][p]paletteuse=dither=sierra2_4a', '-c:v', 'png', '-compression_level', '100'],
};

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (ENCODE[extname(name).toLowerCase()]) files.push(p);
  }
})(pub);

let before = 0, after = 0;
const rows = [];
for (const file of files.sort()) {
  const rel = relative(pub, file);
  const orig = join(originals, rel);
  if (!existsSync(orig)) { mkdirSync(dirname(orig), { recursive: true }); copyFileSync(file, orig); }
  const ext = extname(file).toLowerCase();
  const tmp = file + '.shrink' + ext;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', orig, '-map_metadata', '-1', ...ENCODE[ext], '-frames:v', '1', tmp]);
  const was = statSync(file).size, src = statSync(orig).size, now = statSync(tmp).size;
  if (now < was) renameSync(tmp, file); else rmSync(tmp);
  const kept = Math.min(now, was);
  before += src; after += kept;
  rows.push(`${rel.replace(/\\/g, '/').padEnd(40)} ${String(src).padStart(9)} → ${String(kept).padStart(9)}  ${((100 * kept) / src).toFixed(0).padStart(3)}%`);
}
console.log(rows.join('\n'));
console.log(`${'total'.padEnd(40)} ${String(before).padStart(9)} → ${String(after).padStart(9)}  ${((100 * after) / before).toFixed(0).padStart(3)}%`);
console.log(`originals: ${originals}`);
