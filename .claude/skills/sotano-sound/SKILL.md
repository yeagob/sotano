---
name: sotano-sound
description: How every sound of The Roots is designed, added and checked. Use it EVERY time a feature is added or changed that the player hears, and EVERY time a sound (a one-shot cue, a placed sound, a boss's, a motif's, a creature's, a menu's) is added, changed or removed. Also use it to decide whether a feature needs a special music moment (then sotano-music). Covers the families and their voices, the event checklist, the layers (transient, body, tail), variation, polarity and intention, pickups, levels, the retrigger and voice budget, the mute rule, the tests and the docs.
---

# The Roots sound skill

Sounds use WebAudio (`src/audio/sfx.ts`): most are synthesised, and the owner-approved achievement and practice rewards are preloaded audio assets with synthetic fallbacks. Music is files and has its own skill, `sotano-music`. The design of every effect is data in `src/audio/cues.ts`: its family, its retrigger rule, its spread. This skill is the process and the taste. The full record of what exists is `docs/design/built/feel/AUDIO.md`. If this skill and the code disagree, fix the one that is wrong in the same change and say so.

The owner has said, in several rounds, what the sound must do. Those rules are binding.

## 1. The first question for any feature

Before writing code for a feature the player can see, hear or feel, list what happens to the player, one line per event:

- every action the player takes (jump, land, shoot, place, break, pick up, open, use, hurt, heal, die),
- every outcome the world gives back (a hit lands, a door opens, a room clears, a projection turns, a boss winds up),
- every state change the player can notice (entering water, a new floor, a zone, a practice's stat).

Each line gets one of two answers: **a sound**, which you then design by §3, or **silence on purpose**, written down with the reason (for example, a hit that reaches a projection is already felt through the projection's own cue). A line with no answer is a gap, and gaps are how the jump, the landing and the cube bounce went unheard for a long time. Check the list against `src/audio/cues.ts` (`CUE_FAMILY`) and the call sites in `src/game/game.ts` before you say the feature is done.

## 2. The music question for any feature

Every feature asks once: **does this moment need a special music effect?** The answers:

- **No.** The zone's existing pool carries it. Most features are this.
- **A stinger** (a short sound on top of the music). Use a cue from §3, not a song.
- **A change of pool** (a zone, a fight, a boss, the Sanctuary, a silence). This is a music change: read `sotano-music`, and the zone table in `src/content/music/zones.ts`.
- **Unsure.** Ask the owner in one short question, naming the feature and the moment. Meaning and mood are the owner's call.

Never start or stop music from another system's code except through the music player's API (`src/audio/music.ts`). Never choose music from the run's world state; the presentation stream decides (§4).

## 3. Designing a sound

### Families

Every cue belongs to one family (`CUE_FAMILY`). A family keeps one recognisable voice, so the ear learns what kind of thing happened before it knows which. The families are: intention, block, door, practice, heart, feedback, world, telegraph, boss, motif, creature, ui, breath. A new cue joins a family. A new family needs the owner's say-so and a line in AUDIO.md.

### The shape of a good sound

Judge every sound by three parts and by how it scales:

1. **Transient**: the onset that says "now". A click, a crack, a sharp band of noise, 2 to 6 ms. Without it a sound is a wash.
2. **Body**: the weight, low and short. A pitch that moves (a drop, a rise, a glide) reads as motion; a flat pitch reads as a beep.
3. **Tail**: what the event leaves in the air: a fizz, a bubble, a ring, a rush that fades.

Layer them as separate voices where the budget allows (§5). Vary the level and the pitch a little on every play (§4). Scale the size with the event: a hop is not a fall, a light hit is not a heavy one. Clamp the scale so the biggest event is the loudest and nothing clips.

### Intention and identity

- **A player's action carries its intention.** The shot is the same family for both polarities, but the positive one sits brighter and shorter, the negative one darker and heavier, and both are recognisable at once. When a sound must say a choice, give the two choices a shared family and a clear difference in pitch centre, onset, glide and tail. Do not give them a different family.
- **A pickup has an identity.** A pickup is a reward, so it must be memorable. Practices are warm and harmonic (a bell, a glassy fifth over a foundation). Bombs use the owner-approved former red-heart two-note chime (an explicit exception to layering and variation, #1235). Keys are brass and metal (a tick, an inharmonic bell, a spring). No two pickups share a shape, and none is a plain arpeggio of square or triangle notes.
- **An event that happens often is quiet.** A cube bouncing, a footstep, a repeated tick: very soft, short, and retriggered (§5). A rare event can be loud.
- **A heavy outcome is heavy.** A worm's tremor, a blast, a floor entry, a boss's strike. Tune them as the loudest sounds, and check the level table (§6).

### Placement

A placed sound (heard at its place in the room) starts with a transient so the ear can locate it. Pick a reach from `AUDIO.md`: **near** for small sounds found close, **room** for telegraphs heard across a room, **heavy** for sounds across an arena. Do not invent a fourth reach without the owner.

### Voices of beings

A boss has its own voice (root, timbre, grit, a second voice in an interval that says what it is). A projection has a motif (one to four notes, under 0.6 s, one timbre, no two alike). A creature has a soft call. A new being gets all of these, chosen for what it is, and is written into AUDIO.md's Bosses or Motifs or Creatures section.

## 4. Randomness and the rules around it

- Variation uses `fx.random` (`src/core/fx.ts`, the presentation stream). **Never `Math.random` inside `src/audio`** (a test checks this).
- Variation never changes a world outcome, and the sound never reads the run's seeded streams. Presentation may differ between two plays of the same run; the game must not.
- Each play draws again around the same centre: pitch about ±8 % on a repeated sound, ±1.5 % on a shot's note, the level spread ±1.5 dB on every cue. A sound must not wander, and two plays must not be identical.
- The mute switch: every effect goes through the effects bus, which eases to silence in about a quarter of a second. While muted, no new voice is built. Nothing bypasses the bus except the meditation app, by decision (AUDIO.md, "The mute switch").

## 5. Budgets and retriggers

- One event is one **voice**: at most five oscillators and three noise sources, all on one placement. Noise slices come from the shared buffer, never a new buffer per sound.
- Sequences (fanfares, chimes) are scheduled on the audio clock, not on timers.
- A cue that can fire in a quick run has a `RETRIGGER` rule in `src/audio/cues.ts`: a **gap** (inside it the repeat is dropped) and a **window** with a **floor** (inside it the repeat is quieter, back to full at the window's end). Gaps are 30 to 200 ms, windows 0.25 to 0.7 s. Give every cue that can stack (shots, hits, pickups collected together, splashes, bounces) a rule.
- Block sounds: at most four per simulation step. Motifs: at most one every 1.6 s. Creature calls: at most one every 3 s.
- Nothing is created per frame except by those schedulers.

## 6. Levels

- The biggest splash never exceeds a boss strike's peak. The worm's tremor, the blast and the floor entry stay the loudest.
- A pickup, a shot and a bounce stay clear of clipping: mean peak under -6 dBFS offline (AUDIO.md, the table).
- Measure with the offline renderer (`tests/helpers/offline-audio.ts`, used by `tests/sfx-render.test.ts`). Compare numbers only inside one table: the renderer is an approximation, not the browser.

## 7. Process, in order

1. Answer §1 (the event list) and §2 (the music question) for the feature. Write the answers in the feature's doc.
2. For each sound: choose the family, the voice (transient, body, tail), the reach, the variation, the retrigger rule. Put the cue in `CUE_FAMILY` and, if it can repeat, in `RETRIGGER`.
3. Write the voice in `src/audio/sfx.ts` through `voice(name, build)`. Keep the public function names; if a signature changes, update every caller in `src/game/game.ts` and say so.
4. Tests: `tests/sfx-cues.test.ts` (the table matches the code, the families and rules exist, nothing calls `Math.random`) and `tests/sfx-render.test.ts` (peaks, lengths, the layers, the polarity, the variation, the retrigger). Add the new cue to them.
5. Docs: update `docs/design/built/feel/AUDIO.md` (built text only; ideas not built go to `docs/design/not-built/feel/AUDIO-NOT-BUILT.md`). Add the changelog fragment `docs/changelog.d/<issue>.md` (skill `changelog`).
6. Checks: `npm run typecheck` and `npx vitest run` must pass. Then ask the owner to listen. No agent can hear audio: say so in the report.

## 8. What never to do

- Never ship a sound that is the same for two different intentions.
- Never reuse one cue for two different events because it is the nearest one.
- Never add a sound with no transient, or a pickup that is a plain arpeggio.
- Never let a frequent event be loud.
- Never use `Math.random` in `src/audio`, or let a sound decide an outcome.
- Never add a song or music moment without `sotano-music`.
- Never start or stop music from outside the music player's API.
- Never guess the owner's taste on a new sound: describe what it is made of and ask.

## 9. Owner feedback log (append, newest last)

- (2026-11-29) The owner found the water splash too weak and the existing sounds poor. Lesson: judge a sound by its transient, body and tail together, and by how it scales with the event. Fixed by the splash layers and the way-out sound.
- (2026-11-29) The jump, the landing after a fall and a cube bouncing had no sound at all. Lesson: run the event list (§1) before calling a feature done; a missing sound is a gap, not a detail. Fixed with a jump, a landing that grows with the fall, and a very quiet bounce.
- (2026-11-30) The owner found the shot the same for both intentions and the practice, bomb and key pickups cheap. Lesson: a choice that the player makes must sound different, and a pickup is a reward with its own identity. Fixed with the polarity-shaped shot (varied per play) and three pickups rebuilt as layered voices.
- (2026-11-30) The owner asked for a sound skill that every feature and sound reads, and that asks whether a feature needs a music moment. Lesson: the process must be read before the work, not after; this skill is that process.

- (2026-12-13, #894) Seven player footstep material families share a quiet heel-to-toe sound, each with two sound-stream articulations. Their pace counts actual grounded distance and queries the support voxel only at the due step; swimming, gliding, flight and teleporting do not trigger it. Do not fetch a separate buffer per step, spawn nodes per animation frame or share the run RNG.
- (2026-12-13) The owner chose the second «Luz entre las hojas» listening variant as the achievement reward. Preserve the approved recording. Later, the owner also chose the Brote echo variant for practice pickups.
- (2026-12-28, #1290, #1258) The owner liked several candidates and gave each a place: one practice pickup per tier (Brote, Aliento, Semilla, Cuenco), «Amanecer» for surface achievements, «Raíces» for achievements in the roots, «Madera» for objects. «Luz entre las hojas» is retired. The hearts sounded too alike: each kind now plays the same cue on its own notes.
