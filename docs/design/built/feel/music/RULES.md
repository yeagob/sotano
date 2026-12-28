# When music plays

Up: [music](README.md)

The owner's rules for the music (issue #217), as built in `src/audio/music-plan.ts` and `src/audio/music.ts`. The chances of a fight and a boss, and the silences of each zone, are in the zone table (`src/content/music/zones.ts`); the timings are named constants at the top of the planner.

## The run's start

- A new run (the landing's play, a new run, a rebirth) starts the zone's exploring music after half a second to two and a half seconds of silence.
- **60 % of the time it starts in the middle of the song**: a middle segment, from a random point in its first half, fading in over 3 to 6 s. The other 40 % it starts from the song's opening, from its first second, with a 0.3 s fade (the opening has its own soft start).
- The audio cannot start before the player's first click or key (the browser's rule). The run's music waits for it and starts then.

## Exploring

- An extract plays to the end of its segment and fades out over its last 3 to 6 s. Then the next extract comes: a random segment of the zone's pool, never the one just heard, from a random point (a fifth of the time from the song's opening).
- Between two extracts there is **sometimes a long silence** (20 to 75 s, with the zone's chance, 40 % by default) and otherwise a short breath (2 to 6 s). Often enough, 27.5 % of the time, the next extract comes at once: no breath, the fade of the one just heard runs straight into the next (exploring music only; a silent zone stays silent).
- Walking into a zone with another pool fades the music out and brings the new pool in, after a short silence (1 to 4 s) or, with the zone's arrival chance (30 % by default), a long one (8 to 30 s). A new place must hold for 2 s before it counts, so a doorway is not a journey. A zone with the same pool keeps the music playing.
- The chamber of silence is silent: its chances are 1, the music fades out there and stays out.

## Fights

- When a room seals with projections (or a challenge room starts), the fight's music comes **80 % of the time**, at once, with a 1.5 s fade in, from near the start of a middle segment of the zone's combat pool. The other 20 % the exploring music goes on.
- While the fight lasts, each segment hands over to the next with a 2.5 s crossfade, and 60 % of the time the next is the one that follows in the song, so the fight's music runs on.
- When the room clears, the fight's music fades out and the exploring music comes back after a silence (10 to 35 s, 60 % of the time; otherwise 2 to 5 s).

## Bosses

- When a boss room seals, the boss's music comes **95 % of the time**, with a 1 s fade in; it may start from its song's opening. **The first boss of a run always has music.**
- When the boss is overcome, its music fades out and the exploring music comes back as after a fight.
- In the sky, a guardian's floor plays the boss's song as its exploring music.

## The Sanctuary

- Opening a meditation fades the music out over 1.5 s. Nothing plays while the Sanctuary is open (its own generative sound, `src/audio/meditation.ts`, is separate).
- When the Sanctuary closes, the music comes back **unannounced**, after a pause of 20 to 90 s, from a random point of a middle segment, with a slow fade in (6 to 9 s).

## Mute

- The main menu's music switch fades the music bus to nothing over 1.2 s. The music goes on under it, so unmuting brings it back where it is, never from the start. A segment that would start while muted is not downloaded; the next one is asked for on unmute.
- The music never changes the effects' volume, and the effects never change the music's.
- The Sound page has three volume levels (issue #618): general, music and effects, each 0 to 100 in steps of 10, kept per browser (`roots.volume.*`, `src/audio/mix.ts`). The music bus plays at `MUSIC_LEVEL` times the general and music levels; a level change ramps in 0.15 s, so a drag is followed, and a mute still fades over 1.2 s.
- The music bus has one level, `MUSIC_LEVEL` (0.32). Only the bus's creation and the mute switch write its gain (`src/audio/music.ts`). A chakra opening, an achievement unlock and their chimes do not touch it: `tests/music-gain-chakra.test.ts` plays those calls and checks that the bus gain and the speaker connections stay unchanged.

## Pause and focus

- The music stops with the game: when the pause card opens, when the window loses focus, and when the page is hidden (a locked phone, a tab left). It stops on the exact sample, and when the game is back it goes on from that same point.
- The music holds for as long as any of those reasons stands. The clock is the audio's whole clock, so the effects stop with it.
- The game holds the music through `music.hold` (`src/audio/music.ts`): `pause` from the frame, `blur` and `hidden` from the window and the page events.

## Loading and memory

- Nothing is downloaded at boot. The manifest (a few kilobytes) is read when the audio unlocks; each segment is downloaded when a cue needs it and decoded with `decodeAudioData`. At most three decoded segments stay in memory; the oldest is dropped.
- All timing runs on the AudioContext's clock: a suspended context or a hidden tab stretches a silence and never skips or doubles one.

## Randomness

Every musical choice draws from the cosmetic stream (`fx`, [RNG.md](../../../../architecture/RNG.md)): the music decides no outcome, and the same seed does not give the same music.

## The tree's horizon cue (#1044)

Something on the Horizon starts on a continuous surface departure, crossing a radius of 88 blocks from the tree after being near it. It is not tied to headings, gaze, or holding a direction. The radius is a presentation approximation: a level-view calibration at seed F6AA AAAB, viewport 520 × 320, found the horizon clear at 85 blocks on the sampled east, north and northeast approaches, faint ridges by 95 north and northeast, and around 115 toward the east. Rendering, viewport and terrain may move the first glimpse. An arrival by teleport or a distant Continue does not arm it.

Once the full 177-second recording starts, turning back, stopping, and repeatedly crossing the radius do not fade or restart it. Pause and mute retain their existing handling; leaving the surface context and taking over with a boss, ending or meditation use the normal music priority. A refused start can retry on the same eligible departure until it is accepted or the player returns inside the radius.

The exterior Prescience panel uses that same horizontal radius, but not the music playback state: if the practice is active and the player is in its existing exterior context, the panel appears at the boundary and hides inside it even while the recording keeps playing.

## Requiem CADE (#1288)

The original song by Santiago and Anxo (4:06.7, 144 BPM, 148 bars of 1.667 s). It is cut on its own bars into 18 blocks, as many as Totality has checkpoints: eight bars each (13.33 s), except the breakdown (block 12, twelve bars, 20 s) and the ending (block 18). The composition is not edited. The cut points are in `src/content/music/requiem.json`; the blocks are fetched when needed, at most three decoded in memory.

- **The Ego cave.** The song starts at block 1 when the cave is entered and goes round until the encounter is resolved. The end of bar 146, where the song itself falls quiet, meets the first beat again while its last echo still rings. The conversation lowers it to 0.6. The pause card holds it on the exact sample; death, the release and leaving fade it out. Continue starts it from the beginning.
- **The climb to the Sun.** Landing on a checkpoint opens its block. When the next checkpoint is reached before the block ends, the next one follows on the exact beat, with no gap. Checkpoints reached early are kept. Otherwise the song fades over the last 3 s; a landing during that fade brings it back in 0.3 s and links it. After it has gone quiet, landing on a checkpoint, the next one or the one a fall led back to, starts that checkpoint's block.
- **Priority and mix.** It uses the music bus, with its volumes and mute, and holds back the zone's music while it plays. The Sanctuary, a dungeon boss and Unity take over from it. The meditation voices lower it while they speak.

Code: `src/audio/song-chain.ts` (the order and the links, pure), `src/audio/requiem.ts` (the player), `src/audio/music.ts` (`cave`, `climb`). Cutting: `scripts/music/requiem.mjs`. Tests: `tests/song-chain.test.ts`; browser check: `scripts/requiem-check.mjs`. Not yet heard on a device.

## The opening's song (#1285)

A 66 s cut of "Requiem CADE" (`public/audio/intro/requiem-cade-intro.mp3`, 96 kb/s) plays under the [opening cinematic](../../story/DREAM-INTRO.md), on the music bus. It is not in the segment catalogue. Its tail plays on under the menu, which is otherwise silent. The run's own start follows in play. A skip fades it in 0.6 s.
