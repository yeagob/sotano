---
name: sotano-music
description: How to add, cut, compress, place and document a song in The Roots, so that every zone, biome and encounter gets its music at a small size. Use it EVERY time the owner adds, removes or replaces a song, or changes the music of a zone, floor, biome, encounter, boss, the Sanctuary or the menu. Covers the segmentation script, the loudness and size budgets, the zone table, the tests and the docs. Also use sotano-docs, sotano-feature and sotano-i18n (if a song title is shown in the game).
---

# The Roots music skill

The owner keeps adding songs and wants each one to go through the same process. This skill is that process. It is the contract for `scripts/music/`, `public/audio/music/`, `src/content/music/` and `src/audio/music.ts`. If the code and this skill disagree, fix the one that is wrong in the same change and say so.

## 1. What the music is

- Music is **files**, unlike the effects (which are WebAudio synthesis, `src/audio/sfx.ts`). The owner's songs are cut into short **segments** (about 30 s). Only segments are committed to the ordinary runtime catalog. The songs themselves live outside git in `.local/music/`, which is ignored, and are never modified.
- The player hears segments by **zone**. A zone (a floor, a biome, a room type, an encounter) points at a **pool** of segments. The game picks from the pool with a seeded random presentation stream, never from world state (`sotano-feature` §3). Starts are random, silences are random, fades are always on.
- Mute: the music bus reads `isMuted('music')` from `src/audio/mix.ts`. The music never writes that flag.

## 2. Adding a song (the steps, in order)

1. **Ask before you cut** when the song's meaning, mood or zones are not clear. The owner decides which zone a song belongs to. Ask in one short question (the song, its proposed mood, its proposed zones), then wait.
2. **Put the file in `.local/music/`** with the name `<Mood> - <Title>.mp3`. Never copy it into `public/`, never commit it.
3. **Analyse**: run the analysis of `scripts/music/segment.mjs` on the file (flags in that script's header). Read: duration, integrated loudness, silent gaps, and the energy profile. Keep the numbers in your report.
4. **Cut** into segments of **20 to 40 s**, preferring cut points on silences, energy changes or bar lines. Each segment gets, in the manifest:
   - `id` (song slug plus a two-digit number, for example `weight-of-silence-03`),
   - `track` (the song's slug), `start` and `end` in seconds of the source,
   - `energy` (1 quiet, 2 moving, 3 full),
   - `opening` (true when it starts a song's introduction; such a segment may be heard from its start only),
   - `loop` (true when its ends can be faded into any other segment of the same pool).
5. **Encode** with the budgets in §3. Loudness is normalised before encoding, so every zone sits at the same level.
6. **Set the song's role** in `scripts/music/songs.json` (calm, combat or boss). A song missing from that file takes its role from its mood. Then **place the segments in pools**: `src/content/music/zones.ts` (the single table, see §4). A segment that no pool uses is an error (a test fails). A zone with no pool is an error too.
7. **Test**: `npm run typecheck` and `npx vitest run` must pass. The music tests check that every manifest file exists and fits the budget, every zone pool has segments of the right kind, and the probabilities hold.
8. **Document** in `docs/design/built/feel/music/`: one row per song (its mood, its zones, its segment count, its total size). Move any not-built music idea to `docs/design/not-built/` per `sotano-design`. Add the changelog fragment `docs/changelog.d/<issue>.md` (skill `changelog`).
9. **Listen check**: no agent can hear audio. Say so in the report, and ask the owner to listen to each new pool before it ships.

## 3. Budgets (hard limits, measured, not guessed)

| Item | Limit |
|---|---|
| Loudness | each whole song normalised to integrated -16 LUFS (ffmpeg `loudnorm`, two passes, linear), so quiet intros stay quiet |
| Encoding, ambient segments | mp3, stereo, 32 kHz, 48 kb/s |
| Encoding, combat and boss segments | mp3, stereo, 32 kHz, 48 kb/s |
| One segment | at most 200 KB (measured: 132 to 189 KB for 22 to 32 s) |
| The whole `public/audio/music/` set | at most 4 MB including the manifest (measured: 3.56 MiB for 23 segments) |

Measured on a 30 s clip: 96 kb/s stereo gave 361 KB and 64 kb/s mono gave 241 KB, both over the segment limit. The 48 kb/s rates above are the only ones that fit. Measure a new song before choosing; do not trust these numbers for a different source.
| Boot | no music file is fetched at boot; a zone fetches its pool when the player enters it |
| Decoded buffers in memory | a small fixed cap (the music player evicts the oldest) |

A segment or set that goes over a limit is not shipped. Lower the bitrate first, then the length. Ask the owner before any budget is raised.

## 4. The zone table

`src/content/music/zones.ts` maps each zone id to its pools. Ids come from the code (`src/content/levels.ts`, `src/world/*`), never from the doc names. A zone entry says:

- `ambient`: the pool for exploring (weighted, with the chance of silence),
- `combat`: the pool for a fight that starts there (with the chance it plays),
- `boss`: the pool for a boss fight (with the chance it plays; the first boss of a run always plays),
- `silence`: the chance that the zone starts quiet.

Zones that must have music, at least an `ambient` pool each (check the built docs, `docs/design/built/levels/README.md`):

- the Roots (floor 0) and its teaching rooms, the Tree-of-Life floors, the circles 1 to 9, the silence chamber, the lava below, the toll,
- the surface, the Outer Void (the sea and stilt village, the desert, the mountains and temple, the ice, the lakes, the lava trap), the worm desert,
- the giant tree (trunk, branches, canopy, leaves, stars, wind, bark), totality,
- the element rooms (water, lava, fire), the sky guardians (`docs/design/built/sky/`),
- the combat and boss encounters, the Sanctuary (meditation) and the landing menu.

A zone may share a pool with another. A pool is a set of segments tagged by mood and energy, so one song can fill many zones.

## 5. What never to do

- Never commit a song to the ordinary runtime catalog, or a segment that no pool uses. By owner-approved exception, the four December 11 masters live unmodified under `assets-source/music/`, outside the public build. Their English source titles, hashes, durations and permitted roles are indexed there. The second master is reserved for a dedicated continuous journey cue.
- Never go over a budget to make a segment sound better.
- Never fetch all music at boot.
- Never choose a segment from the world state or the run seed; use the presentation stream (`sotano-feature` §3).
- Never stop or start music inside another system's code except through the music player's API (`src/audio/music.ts`).
- Never show a song's title in the game without `sotano-i18n` (both languages).

## 6. Owner feedback log (append, newest last)

- (2026-11-29) The owner wants music for every zone and biome and very small files. Lesson: the zone table is the one place to change what plays where, so the owner's edits never need a code change.
- (2026-11-29, build report) The bitrates first written here (64 and 96 kb/s) could not meet the segment limit; measuring showed 48 kb/s at 32 kHz is the fit. Lesson: a budget written before measuring is a guess; measure, then write the number. Open for the owner: the silence chamber stays quiet, and the sky guardians' floors play the boss song as their exploring music. Both are the music agent's choices, not yet confirmed by the owner.
- (2026-12-08, issue #618) The owner asked for every ambient song to be stereo like combat and boss. The mono ambient segments were upmixed to stereo at -3.01 dB (the loudness of a mono file read as stereo is 3 dB higher), so their measured level is unchanged (a correction of 0.44 dB was measured and applied). The budget held (3.72 MB, largest segment 194 KB). Lesson: a channel change is a level change; measure before and after, and keep the song's integrated level.
- (2026-12-27, issue #1283) The owner heard the worm's music stop after about 30 s. Three things did it: the cue ended when the rider mounted or the head swam 22 blocks away, and the song has a quiet bridge (`-06`, 15 dB down) and an ending (`-07`) that sound like silence. Lesson: before a song is used for a cue that must last, measure the level second by second inside each segment, and give the cue a pool of the segments that hold it (`epic`).
