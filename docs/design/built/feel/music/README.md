# Music (built)

Up: [built feel](../README.md)

The game's music is the owner's songs, cut into short segments of about 25 to 30 seconds and played by place: each zone of the world (a floor, a biome, a story of the tree, a guardian's floor, an element room) names a pool of segments for exploring, one for a fight and one for a boss. Extracts start at random points, fade in and out, and leave random silences between them, so the music is never the same twice. The music has its own bus and its own mute switch, separate from the effects (the main menu's switch, `src/audio/mix.ts`). There is no volume slider.

| Document | Contents |
|---|---|
| [RULES.md](RULES.md) | When music plays: the run's start, exploring, fights, bosses, the Sanctuary, mute; the numbers |
| [ZONES.md](ZONES.md) | Which zones exist, how the game knows the player's zone, and which pool each plays |

## The songs

| Song (slug) | Mood | Role and encoding | Segments | Size | Pools |
|---|---|---|---|---|---|
| Weightless Dawn (`weightless-dawn`) | Initial, quite soft | ambient, stereo 48 kb/s | 8 | 1 283 KB | `dawn`, `dawnSoft`, `deep` |
| The Quiet Before Dawn (`quiet-before-dawn`) | Emotional strong | combat, stereo 48 kb/s | 8 | 1 252 KB | `beforeDawn`, `deep` |
| The Weight of Silence (`weight-of-silence`) | Boss Fight | boss, stereo 48 kb/s | 7 | 1 100 KB | `weight`, `epic`, `bossFight` |
| Between the Roots (`between-the-roots`) | Sparse piano growing into chamber layers | ambient, stereo 48 kb/s | 1 | 141 KiB | `dawn` |
| What Faces You (`what-faces-you`) | Moving, small encounter | combat, stereo 48 kb/s | 1 | 122 KiB | `beforeDawn` |
| The Weight of the Threshold (`weight-of-the-threshold`) | Epic boss statement | boss, stereo 48 kb/s | 1 | 154 KiB | `bossFight` |

26 segments, 4,158,846 bytes including the manifest. Each is under 200 KiB; the whole source is normalized to -16 LUFS before cutting, preserving its dynamics.

## How it is made

The original three legacy sources live outside git (`.local/music/`). The four owner-approved generated masters are archived separately in [assets-source/music](../../../../../assets-source/music/README.md), outside the game bundle. Only selected cuts 01/03/04 go in this catalog; 02 is exclusively a full-length journey piece. `scripts/music/segment.mjs` normalises each song, finds its cut points on the quiet windows between phrases, encodes the segments to `public/audio/music/` and writes `manifest.json`; its README records the analysis. Adding a song is the `sotano-music` skill's process: run the script on the folder, place the new segments in pools in `src/content/music/zones.ts`, run the tests.

## Code

- `src/content/music/zones.ts`: the pools and the zone table (the one place to change what plays where).
- `src/content/music/place.ts`: the zone of a place, from what the game knows (pure).
- `src/audio/music-plan.ts`: the planner, what to play next and how (pure, random function injected).
- `src/audio/music.ts`: the WebAudio player and the API the game calls.
- Hooks: `Game.newRun`, the room seal and clear, the challenge rooms, the boss room's seal and the boss overcome, `Game.tickMusic` (src/game/game.ts); the Sanctuary's open and close (src/game/meditation-view.ts).
- Tests: `tests/music-plan.test.ts`.
