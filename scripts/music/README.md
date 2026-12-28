# Music segmentation

`segment.mjs` turns the owner's songs (`.local/music/`, never committed, never modified) into the segments the game plays (`public/audio/music/`, committed). The process around it is the `sotano-music` skill; the design is [docs/design/built/feel/music/](../../docs/design/built/feel/music/README.md).

```
node scripts/music/segment.mjs [songDir] [--out public/audio/music] [--analyse]
```

- The folder is the whole set: a run deletes the old segments and writes every song's again, with `manifest.json`.
- A song is named `<Mood> - <Title>.mp3`. Its slug is the title's (a leading "The" dropped). Its role (ambient, combat, boss) comes from `songs.json`, or else from words in its mood ("boss", "fight": boss; "strong", "combat": combat; else ambient).
- `--analyse` prints the numbers and writes nothing. ffmpeg comes from `$FFMPEG` or the PATH.

## What it does

1. Two-pass `loudnorm` of the whole song to -16 LUFS integrated, -1 dBTP, linear (the song keeps its own dynamics; songs and zones match each other).
2. An energy profile in 0.25 s windows; the trailing silence (under -45 dBFS) is trimmed.
3. Cut points near every 28 s (never under 20 s, never over the length that fits 200 KB), each moved within 3 s to the quietest window, a little against moving far.
4. Each segment encoded with a 20 ms fade in and 60 ms fade out against clicks: mp3, 32 kHz, 48 kb/s, joint stereo for every song (the ambient song was mono and was upmixed at -3.01 dB, so its level holds), with no tags.
5. Energy tag from the segment's mean window level: under -24 dBFS is 1, under -19.5 is 2, else 3. The first segment is the `opening`; the middle ones are `loop`.

## Why 48 kb/s

Measured on 30 s of the boss song: 96 kb/s stereo is 361 KB, 64 kb/s (mono or stereo) 241 KB, 56 kb/s stereo 211 KB, 48 kb/s 181 KB. Only 48 kb/s keeps a 30 s segment under 200 KB and the three songs (623 s) under 4 MB. At 32 kHz the encoder keeps more of the band at that rate than at 44.1 kHz. Opus would be smaller at the same quality but needs a check of every target browser (Safari decodes Opus only in recent versions), so mp3 stays.

## The analysis (2026-11-29)

No song has a silence inside it (silencedetect at -40 dB, 0.4 s): each has only its final 1.7 to 1.8 s of silence, which is trimmed. Cuts fall on the quiet windows between phrases.

| Song | Loudness in | Length used | Shape | Cuts (s) |
|---|---|---|---|---|
| Weightless Dawn | -14.9 LUFS, LRA 11.4 | 218.3 s | soft intro to 20 s, full 20-125 s, a quiet valley 125-147 s, full again 147-190 s, soft ending | 0, 26, 54.25, 84.75, 107.5, 136.25, 163.75, 193.75, 218.25 |
| The Quiet Before Dawn | -13.4 LUFS, LRA 7.7 | 213 s | quiet intro to 16 s, strong and steady 16-185 s, softer from 185 s | 0, 28, 52.75, 82, 108, 132, 159.5, 187.25, 213 |
| The Weight of Silence | -13.7 LUFS, LRA 10.0 | 187.3 s | rising intro to 7 s, steady 7-147 s, a drop 147-157 s, a full surge 157-172 s, long fade | 0, 23.75, 56, 78.5, 105.5, 133, 157.75, 187.25 |

Result: 23 segments of 22.5 to 32.3 s, 132 to 189 KB each, 3 642 KB in all with the manifest.

## Curated additions
Run `node scripts/music/segment.mjs --curated --analyse` to analyze the three pool masters without writing audio. Run `node scripts/music/segment.mjs --curated` to encode the configured selections from `assets-source/music/` into the existing manifest, leaving incumbent recordings byte-for-byte unchanged. The full rebuild takes the legacy source folder and includes these curated cuts too. The continuous journey master 02 is not listed in `songs.json`; never slice it.

With no interior silence crossing -40 dB for 0.4s, the edits use low-energy phrase boundaries. Ordinals in `keep` refer to full-song segmentation. An edition can include a middle phrase without publishing the song opening. Whole sources are two-pass normalized to -16 LUFS/-1 dBTP; each cut retains its relative energy.

| Master | Original LUFS / LRA | Source range (s) | Selection |
|---|---|---|---|
| Between the Roots | -12.14 / 9.7 | 51.25–75.25 | moving piano phrase emerging from the sparse intro, energy 2 |
| What Faces You | -12.33 / 9.7 | 48.5–69.25 | quick, full pulse with a distinct ending, energy 3 |
| The Weight of the Threshold | -11.66 / 7.5 | 77–103.25 | sustained high-energy central statement, not the quiet boss intro, energy 3 |

## Requiem CADE
`node scripts/music/requiem.mjs blocks <song.mp3>` cuts the 18 blocks into `public/audio/requiem/` (mp3, 44.1 kHz stereo, 96 kb/s, 2.9 MB in all). `node scripts/music/requiem.mjs intro <song.mp3> <outDir>` cuts the proposals for the opening cinematic. The script refuses any file whose SHA-256 is not the approved recording's. The whole song takes one fixed gain (-3.97 dB, from -12.03 to -16 LUFS), so its dynamics stay.
