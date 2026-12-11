#!/usr/bin/env node
// Cuts the owner's songs into short segments for the music player (issue #217, the sotano-music skill).
//
//   node scripts/music/segment.mjs [songDir] [--out <dir>] [--analyse] [--curated]
//
//   songDir    folder of songs named "<Mood> - <Title>.mp3" (default: D:/Projects/Sotano/.local/music).
//              The folder is the WHOLE set: every run rebuilds public/audio/music from it.
//   --out      where the segments and manifest.json go (default: public/audio/music).
//   --analyse  print each song's numbers (duration, loudness, silences, energy profile, cut points) and write nothing.
//
// Steps per song: (1) two-pass loudnorm to -16 LUFS integrated, -1 dBTP (the whole song, so its own dynamics stay);
// (2) an energy profile in 0.25 s windows; (3) the trailing silence is trimmed; (4) cut points near every ~28 s,
// each moved within +-3 s to the quietest window (a dip between phrases); (5) each segment encoded to mp3 within the
// budget of its role (BUDGET below); (6) manifest.json lists every segment. ffmpeg comes from $FFMPEG or the PATH.
// No dependencies beyond Node and ffmpeg.

import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';

/** Loudness target (skill §3). */
const LUFS = -16, TRUE_PEAK = -1, LRA = 11;
/** Encoding per role. 48 kb/s at 32 kHz keeps a 30 s segment under 200 KB and the whole set under 4 MB (measured:
 *  64 kb/s mono and 96 kb/s stereo give 240 KB and 360 KB per 30 s, over the budget). */
const BUDGET = {
  ambient: { channels: 2, kbps: 48, rate: 32000 },
  combat: { channels: 2, kbps: 48, rate: 32000 },
  boss: { channels: 2, kbps: 48, rate: 32000 },
};
const SEGMENT_MAX_BYTES = 200 * 1024;
const SET_MAX_BYTES = 4 * 1024 * 1024;
/** Segment lengths in seconds: the target, the hard range, and how far a cut may move to find a dip. */
const TARGET = 28, MIN_LEN = 20, MAX_LEN = 40, SNAP = 3;
/** Energy profile window, and the level under which the end of a song counts as silence. */
const WIN = 0.25, TAIL_DB = -45;
/** Energy tag thresholds on the mean window level (dBFS) of the normalised segment: under QUIET is 1, under MOVING is 2. */
const QUIET = -24, MOVING = -19.5;

const args = process.argv.slice(2);
const flag = n => args.includes(n);
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const positional = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--out');
const songDir = resolve(positional[0] ?? 'D:/Projects/Sotano/.local/music');
const outDir = resolve(ROOT, opt('--out') ?? 'public/audio/music');
const analyseOnly = flag('--analyse');
const curatedOnly = flag('--curated'); // update only the owner's archived additions, never erase older clips
const config = JSON.parse(readFileSync(join(HERE, 'songs.json'), 'utf8')).songs;

const ff = (a, opts = {}) => execFileSync(FFMPEG, ['-hide_banner', '-nostdin', ...a], { maxBuffer: 1 << 29, ...opts });
/** ffmpeg writes its analysis (loudnorm, silencedetect) to stderr. */
const ffStderr = a => spawnSync(FFMPEG, ['-hide_banner', '-nostdin', ...a], { maxBuffer: 1 << 26 }).stderr.toString();

/** "the-quiet-before-dawn" -> "quiet-before-dawn": the song slug, from its title. */
function slugOf(title) {
  return title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').replace(/^(the|a|an)-/, '');
}

/** The role of a song: songs.json first, else from its mood. */
function roleOf(slug, mood) {
  if (config[slug]?.role) return config[slug].role;
  if (/boss|fight|battle/i.test(mood)) return 'boss';
  if (/strong|combat|tense|war|chase/i.test(mood)) return 'combat';
  return 'ambient';
}

function measure(file) {
  const err = ffStderr(['-i', file, '-af', `loudnorm=I=${LUFS}:TP=${TRUE_PEAK}:LRA=${LRA}:print_format=json`, '-f', 'null', '-']);
  const json = err.slice(err.lastIndexOf('{'), err.lastIndexOf('}') + 1);
  return JSON.parse(json);
}

function normalise(file, m, wav) {
  const f = `loudnorm=I=${LUFS}:TP=${TRUE_PEAK}:LRA=${LRA}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  ff(['-v', 'error', '-y', '-i', file, '-af', f, '-ar', '48000', '-c:a', 'pcm_s16le', wav]);
}

/** Level of each WIN-second window in dBFS (mono, 8 kHz). */
function profile(wav) {
  const raw = ff(['-v', 'error', '-i', wav, '-ac', '1', '-ar', '8000', '-f', 's16le', '-']);
  const s = new Int16Array(raw.buffer, raw.byteOffset, raw.length >> 1);
  const n = Math.round(8000 * WIN), out = [];
  for (let i = 0; i + n <= s.length; i += n) {
    let e = 0;
    for (let j = i; j < i + n; j++) e += s[j] * s[j];
    out.push(10 * Math.log10(e / n / (32768 * 32768) + 1e-12));
  }
  return out;
}

function silences(file) {
  const err = ffStderr(['-i', file, '-af', 'silencedetect=noise=-40dB:d=0.4', '-f', 'null', '-']);
  const out = [];
  for (const m of err.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)) out.push([+(+m[1]).toFixed(2), +(+m[2]).toFixed(2)]);
  return out;
}

/** Cut points (seconds) for a song of `len` seconds with window levels `db`, every segment within [MIN_LEN, maxLen]. */
function cuts(db, len, maxLen) {
  const n = Math.max(1, Math.ceil(len / Math.min(TARGET, maxLen)));
  const at = [0];
  for (let i = 1; i < n; i++) {
    const ideal = (i * len) / n, prev = at[at.length - 1], left = n - i;
    // the range that keeps this segment and all the later ones inside the hard limits
    const lo = Math.max(ideal - SNAP, prev + MIN_LEN, len - left * maxLen), hi = Math.min(ideal + SNAP, prev + maxLen, len - left * MIN_LEN);
    let best = Math.max(lo, Math.min(hi, ideal)), bestCost = Infinity;
    for (let w = Math.ceil(lo / WIN); w * WIN <= hi; w++) {
      // the quietest window, a little against moving far from the even split
      const cost = (db[w] ?? 0) + 0.3 * Math.abs(w * WIN - ideal);
      if (cost < bestCost) { bestCost = cost; best = w * WIN; }
    }
    at.push(+best.toFixed(2));
  }
  at.push(+len.toFixed(2));
  return at;
}

const energyOf = meanDb => (meanDb < QUIET ? 1 : meanDb < MOVING ? 2 : 3);
const sparkline = db => { const ch = ' .:-=+*#'; let s = ''; for (let i = 0; i < db.length; i += 8) { const v = db.slice(i, i + 8).reduce((a, b) => a + b, 0) / Math.min(8, db.length - i); s += ch[Math.max(0, Math.min(7, Math.round((v + 40) / 4)))]; } return s; };

const masters = Object.entries(config).filter(([, song]) => song.master);
const owned = new Set(masters.map(([slug]) => slug));
const files = curatedOnly ? [] : readdirSync(songDir).filter(f => /\.mp3$/i.test(f)).sort().map(file => ({ file, src: join(songDir, file) }));
if (!curatedOnly && !files.length) throw new Error('Empty legacy source directory (use --curated for archived masters only)');
for (const [, song] of masters) files.push({ file: `${song.role} - ${song.title}.mp3`, src: join(ROOT, 'assets-source/music', song.master) });
if (!files.length) { console.error(`no .mp3 in ${songDir}`); process.exit(1); }
const tmp = join(tmpdir(), `roots-music-${process.pid}`);
mkdirSync(tmp, { recursive: true });
const baseline = curatedOnly && !analyseOnly ? JSON.parse(readFileSync(join(outDir, 'manifest.json'), 'utf8')) : { songs: [], segments: [] };
const songs = baseline.songs.filter(s => !owned.has(s.slug)), segments = baseline.segments.filter(s => !owned.has(s.track));
if (!analyseOnly) mkdirSync(outDir, { recursive: true });

try {
  for (const { file, src } of files) {
    const name = basename(file, '.mp3');
    const dash = name.indexOf(' - ');
    const mood = dash >= 0 ? name.slice(0, dash).trim() : '';
    const title = dash >= 0 ? name.slice(dash + 3).trim() : name;
    const slug = slugOf(title), role = roleOf(slug, mood), enc = BUDGET[role];
    const maxLen = Math.min(MAX_LEN, Math.floor((SEGMENT_MAX_BYTES * 8 * 0.97) / (enc.kbps * 1000)));
    const m = measure(src);
    const wav = join(tmp, `${slug}.wav`);
    normalise(src, m, wav);
    const db = profile(wav);
    let last = db.length - 1;
    while (last > 0 && db[last] < TAIL_DB) last--;
    const len = Math.min(db.length * WIN, (last + 1) * WIN + 0.5);
    const at = cuts(db, len, maxLen);
    if (songs.some(s => s.slug === slug)) throw new Error('Duplicate master: ' + slug);
    songs.push({ slug, title, mood, role, duration: +(db.length * WIN).toFixed(2), lufsIn: +m.input_i, channels: enc.channels, kbps: enc.kbps });
    console.log(`\n${title} [${slug}] role=${role} mood="${mood}" length=${(db.length * WIN).toFixed(1)}s used=${len.toFixed(1)}s in=${m.input_i} LUFS tp=${m.input_tp} lra=${m.input_lra}`);
    console.log(`  silences: ${JSON.stringify(silences(src))}`);
    console.log(`  energy (2 s per char): |${sparkline(db)}|`);
    console.log(`  cuts: ${at.join(', ')}`);
    for (let i = 0; i + 1 < at.length; i++) {
      if (config[slug]?.keep && !config[slug].keep.includes(i + 1)) continue;
      const start = at[i], end = at[i + 1], dur = +(end - start).toFixed(2);
      const w = db.slice(Math.floor(start / WIN), Math.floor(end / WIN));
      const mean = w.reduce((a, b) => a + b, 0) / w.length;
      const id = `${slug}-${String(i + 1).padStart(2, '0')}`;
      const seg = { id, file: `${id}.mp3`, track: slug, role, start, end, duration: dur, energy: energyOf(mean), opening: i === 0, loop: i > 0 && i + 2 < at.length, bytes: 0 };
      if (!analyseOnly) {
        const out = join(outDir, seg.file);
        ff(['-v', 'error', '-y', '-ss', String(start), '-t', String(dur), '-i', wav, '-af', `afade=t=in:d=0.02,afade=t=out:st=${Math.max(0, dur - 0.06)}:d=0.06`,
          '-ac', String(enc.channels), '-ar', String(enc.rate), '-c:a', 'libmp3lame', '-b:a', `${enc.kbps}k`, '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0', out]);
        seg.bytes = statSync(out).size;
        if (seg.bytes > SEGMENT_MAX_BYTES) throw new Error(`${seg.file} is ${seg.bytes} B, over ${SEGMENT_MAX_BYTES}`);
      }
      console.log(`  ${id}  ${start.toFixed(2)}-${end.toFixed(2)}  ${dur.toFixed(1)}s  mean ${mean.toFixed(1)} dB  energy ${seg.energy}${seg.opening ? '  opening' : ''}${seg.loop ? '  loop' : ''}${seg.bytes ? `  ${(seg.bytes / 1024).toFixed(0)} KB` : ''}`);
      segments.push(seg);
    }
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

if (!analyseOnly) {
  segments.sort((a, b) => (a.track < b.track ? -1 : a.track > b.track ? 1 : a.start - b.start));
  songs.sort((a, b) => (a.slug < b.slug ? -1 : 1));
  const manifest = { version: 1, lufs: LUFS, songs, segments };
  writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
  const media = new Set(segments.map(s => s.file));
  const stale = curatedOnly ? baseline.segments.filter(s => owned.has(s.track)).map(s => s.file) : readdirSync(outDir);
  for (const f of stale) if (/\.mp3$/.test(f) && !media.has(f)) rmSync(join(outDir, f));
  const total = readdirSync(outDir).reduce((s, f) => s + statSync(join(outDir, f)).size, 0);
  console.log(`\n${segments.length} segments, ${(total / 1024).toFixed(0)} KB in ${outDir}`);
  if (total > SET_MAX_BYTES) { console.error(`over the set budget of ${SET_MAX_BYTES} B`); process.exit(1); }
}