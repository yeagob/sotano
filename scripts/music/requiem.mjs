#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const cues = JSON.parse(readFileSync(join(ROOT, 'src/content/music/requiem.json'), 'utf8'));
const [mode, source, out] = process.argv.slice(2);
if (!['blocks', 'intro'].includes(mode) || !source || (mode === 'intro' && !out)) {
  console.error('node scripts/music/requiem.mjs blocks <song.mp3> [outDir]\nnode scripts/music/requiem.mjs intro <song.mp3> <outDir>');
  process.exit(1);
}
const hash = createHash('sha256').update(readFileSync(source)).digest('hex');
if (hash !== cues.sha256) throw new Error(`not the approved recording: ${hash}`);

const outDir = resolve(out ?? join(ROOT, 'public/audio/requiem'));
mkdirSync(outDir, { recursive: true });
const bar = cues.beatsPerBar * 60 / cues.bpm;

function cut(from, to, fades, kbps, file) {
  const filter = [`atrim=start=${from.toFixed(6)}:end=${to.toFixed(6)}`, 'asetpts=PTS-STARTPTS', `volume=${cues.gainDb}dB`, ...fades].join(',');
  execFileSync(process.env.FFMPEG || 'ffmpeg', ['-hide_banner', '-nostdin', '-v', 'error', '-y', '-i', source, '-af', filter,
    '-map', '0:a', '-map_metadata', '-1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', `${kbps}k`, file]);
  console.log(file, (to - from).toFixed(3), 's', statSync(file).size, 'bytes');
}

if (mode === 'blocks') cues.blockBars.forEach((at, i) => {
  const next = cues.blockBars[i + 1];
  const to = next === undefined ? cues.duration : next * bar + cues.overlap;
  cut(at * bar, to, [], 96, join(outDir, `requiem-${String(i + 1).padStart(2, '0')}.mp3`));
});
else for (const c of cues.intro) {
  const from = c.fromBar * bar, to = c.toBar * bar;
  cut(from, to, ['afade=t=in:d=0.01', `afade=t=out:st=${(to - from - bar).toFixed(6)}:d=${bar.toFixed(6)}`], 192, join(outDir, `requiem-cade-intro-${c.id}.mp3`));
}
