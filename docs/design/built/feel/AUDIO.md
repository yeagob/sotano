# Audio

Up: [built feel](README.md)

Sound effects use WebAudio: most are synthesised, and the approved achievement and practice rewards are small preloaded recordings. This document covers the effects; music has its own bus and its own record, not this one. The process for adding or changing any sound, and for asking whether a feature needs a music moment, is the skill [sotano-sound](../../../../.claude/skills/sotano-sound/SKILL.md). Code: `src/audio/sfx.ts` plays the sounds, `src/audio/cues.ts` holds their design as data (families, reaches, voices, motifs, the mute rule and the voice budget), and `src/audio/sky/` holds the sky creatures' own voices.

## What is built

- **97 named one-shot cues** in eleven families, and **20 placed (spatial) sounds** that have a place in the room. Sound pass 2 (issue #217) reviewed every earlier cue (the earlier count of 58 left several out) and added the boss defeat, the floor entry, the menu sounds, the stat ticks and the synergy (one-shot), and a boss's strike, the motifs and the creatures' calls (placed). The game-feel pass (below) added the way out of the water.
- **The Tier 4 welcome (issue #1291)** adds three practice cues, `sfx3.rareRoots`, `sfx3.rareBreath` and `sfx3.rareWonder`, one for each effect ([TIER-FOUR.md](TIER-FOUR.md)). They play once for each practice. `sfx2.rareItem` replaces the practice pickup when a Tier 4 practice is taken: the bowl «Cuenco» together with the last two seconds of the owner's sample «nebulosa».
- **The Instant Camera (issue #355)** adds two cues: `sfx3.shutter` (feedback), a high click, two square clacks of the shutter, a low knock and the whir of the print coming out; `sfx3.photoGone` (ui), a tick, a falling tone and a breath for a photo deleted for ever. Opening and closing the viewfinder, enlarging a photo and filling the wall are silent by decision: the toll's own sound and the achievement's fanfare already mark the moment ([PHOTOS](../levels/roots/PHOTOS.md#7-sound)).
- **The chakra reveal ceremony (issue #362)** adds three practice cues: `sfx3.chakraOpen`, a mallet's click, a low swell and a singing bowl on the path's own note (`chakraPitch` in `src/audio/cues.ts`: the seven notes of a major scale from G3, root low and crown high) with a slow beat and a long ring, when time stops for the ceremony; `sfx3.chakraLine`, a scratch, a rising band of noise and a soft glide up a fifth while the path's line is drawn; `sfx3.serpentLand`, a click, a dropping thud, a short rush and an open chord when the Kundalini Serpent lands. The card's words and the return of time are silent by decision ([CEREMONY](../practices/chakras/CEREMONY.md#sound)).
- **A game-feel layer over the impacts**: each impact is built of a transient, a body and a tail, every play varies a little in level, the splash and a hurt scale with their event, and a cue fired again at once is quieter or dropped (see "Game feel").
- **A voice for every being that fights or lives near you**: each of the 14 bosses has its own windup, strike and defeat; each of the 40 projections has a motif; each of the 13 friendly creatures has an idle call.
- **One mute switch for the effects.** The effects can be muted and unmuted (the music has its own switch). Volume levels sit beside the switches on the Sound page (issue #618, `src/audio/mix.ts`): a general level, a music level and an effects level, each 0 to 100 in steps of 10. The effects bus plays at the general level times the effects level; the switch still mutes it outright.

## Families

Each family keeps one recognisable voice, so the ear learns what kind of thing happened before it knows which.

- **Intentions.** The shot, in the intention it carries (see "The shot and the pickups"), the polarity tick, a missile's rising hiss, the love explosion's chord.
- **Blocks.** A hit, a break, a kick, a placement, a mend and a head-break knock: short noise bursts over a low body, lower and duller for harder blocks. A **thrown block** that strikes the ground or a wall sounds by its material (#1472, `sfx.thud`): a heavy crate for wood, a dry knock for everything else, louder the faster it hits.
- **Doors.** A door (a heavy swing that ends on the latch), an unlock, a key (a brass tick, a small inharmonic bell and the lock's spring), the seal and the slam.
- **Practices.** A pickup with one recording per tier, chosen by the owner (#1290): «Brote» for Tier 1, «Aliento» for Tier 2, «Semilla» for Tier 3 and «Cuenco» under «nebulosa» for Tier 4 (the old fanfare remains an immediate fallback), a full charge (a clear bell), Cut Ties (an airy swish), Remember Breathing (a warm, held roar), One Clear Cut (a deep sweep), Irimi's dash, Lucid Dream's swell and its last tick, Kairos's heartbeat, start, mark and release, the reveal of a boss's practice, and a synergy clicking into place (a bright pair with air over it).
- **Hearts.** Every kind of heart opens its pickup with the approved glass cue (`sfx3.heartPickup`, #1258) on its own pair of notes (`HEART_NOTES` in `src/audio/cues.ts`); blue, black, stone, blood and star then add their own signature 0.32 s later (`sfxHeart.collected`), and the first berserker heart still wakes the berserk roar. An extra heart that is spent has a loss sound; the black heart's aura has a soft, low hiss that swells in from silence on each pulse that touches a projection, at most once a second ([BLACK.md](../player/hearts/BLACK.md)). Healing is a rising pair.
- **Feedback.** Hurt, a bomb pickup (the former red-heart two-note chime), a fuse (a sputtering hiss), a spawn, a dissolve, the clearing of a room, a projection turning to your side (warm and rising), an ally turning back (cold and falling), a judgement, a death, a spit, the achievement reward, which depends on where it was earned (#1290): «Amanecer» on the surface and «Raíces» in the roots (the original chime is an immediate fallback if the recording is not ready), an object taken («Madera»), and the stat ticks that follow a practice's fanfare: one rising tick for each stat that went up and one falling tick for each that went down, at most four.
- **World.** Steam, catching fire, a splash that grows with the fall, the way out of the water, a gulp for breath, creaking, the rumble, the worm's tremor (loud on purpose, the owner's rule), the celestial bells, a step down, the **ascent with an allied boss** (#1290: the owner's recording *expansion*, `ascend-expansion.mp3`, starts when the current lifts the player and its hit lands about 2.6 s later, on the arrival at the upper floor; leaving the current early fades it out, and a synthetic rise covers it until the recording is decoded; it is never used in the climb to the Sun), and the **floor entry**: entering a new floor plays a falling rush, a low drop and a struck chord one semitone lower for each floor, major in the first floors, minor from floor 5 and diminished from floor 9, so the deeper circles sound darker.
- **Telegraphs.** The spatial cues of projections and bosses (below).
- **Bosses, motifs and creatures.** The beings' own voices (below).
- **Menus.** A move between tabs, a confirmation, a step back and a toggle (choosing a language), a denied action, a selection, the restart's soft breath and the field of view tick. The two light switches on the Graphics page reuse the field of view's tick (`sfx3.fov`): it rises when a light comes on and falls when it goes off.
- **The guided breath.** A soft bell that swells in and fades: heard when a kind's first friend joins and no meditation has been heard yet; its in-breath, out-breath and ending forms are kept for a guided breath.

## Placed sounds

Sounds that must be found start with a transient (a click or a crack), so the ear can locate the onset. The listener is the camera. Each placed sound has a **reach**, how far it carries (the inverse distance model: full level within the reference distance, then falling by the rolloff, held from the maximum distance on):

| Reach | Reference distance | Rolloff | Maximum distance | For |
|---|---|---|---|---|
| Near | 1.5 | 1.4 | 18 | Small sounds found close: a bolt, a leap, a hiding, a chirp, motifs and creatures |
| Room | 3 | 1.1 | 30 | Telegraphs heard across a room: omens, a breach, a line, a ring, a field, a pull, a sweep, a phase, a windup, a falter |
| Heavy | 5 | 0.9 | 40 | Heavy sounds heard across an arena: a slam, a quake, a boss's strike |

Before the pass every placed sound had one reach (2, 1 and 24).

- **Omens.** An omen opens with a short click, then a hum that rises from the floor, falls from the ceiling, or sits in a wall. A projection that hides and comes out again (Avoidance) opens its omen with a faint rising hum (`omen` cue) and its breakout with the hop sound (`leap`), so the coming is heard before it shows.
- **Breach.** A projection breaks out of its room: a crack and a square tone at the place of the breach.
- **Door slam.** A door slams shut at its own place in the room: a low thud, a growl and the knock of the wood.
- **Projection and boss cues.** Thirteen kinds: a line, a ring, a field, a pull, a sweep, a bolt, a leap, a hiding, a chirp, a phase, a windup (a rising growl before an attack), a quake (a deep thud under a crack of stone) and a falter. The bestiary designs how these sounds are used in a fight (its spatial sound section, [BESTIARY](README.md)).
- **Swell.** A low, unplaced swell before a later wave: more are coming.

## Bosses

Each boss speaks in its own voice: a root note, a timbre, the band of its grit (a noise layer) and the interval of a second voice, chosen for what it is. Resistance leans on a fifth, Inertia's two near tones beat slowly, the Insatiable gulps a hollow minor third, the Overwhelm piles a tritone, the Hoard clinks a fourth over a metal hiss, the Downpour falls a fourth under rain, the Threshold Guardian is a bare octave of stone, the Verdict strikes a hard fifth like a gavel, the Grudge grinds a minor second, the Old Rule sounds an old organ's fifth, the Furnace roars a rough third, the Impostor wavers on a borrowed unison, the Many Faces sing a chorus third, and the Shadow is your own voice an octave under.

- **Windup.** When a boss stops to wind up an attack, its root and its interval rise under a swell of its grit, at its place (room reach).
- **Strike.** When the attack lands, a crack of its grit and its interval falling onto the root (heavy reach). Only a boss has a strike sound: a projection's act already has its own cue.
- **Defeat.** When a boss is overcome, its voice sinks away under a long breath of its grit and the room's release chord rises out of it, heard over the whole arena. It replaces the plain room clear for a boss.

## Motifs

Each projection has a **motif**: a short signature of one to four notes on one timbre, under 0.6 seconds, heard at its place while it is near (within 9 blocks). The shape says the pattern: Doubt wavers, the Critic falls a sharp fourth, Panic races, Autopilot alternates like a machine, Craving reaches up, Gloom descends in minor, the Alarm is a siren, Perfectionism plays an exact arpeggio, Paralysis holds one stuck note, Procrastination is slow and its Laters shorter each time, What If asks in whole tones. No two projections share a motif. A boss's motif is its voice two octaves up. At most one motif plays every 1.6 seconds over all the hostile projections in reach, the nearest first, and each one at most once every 7 seconds, so a full room never turns into a choir.

## Creatures

Each friendly creature has a soft idle call at its place, the same shape as a motif and quieter: the Chirper's high triplet, the Bubbler's fifth, the Star-mite's bright pair, the Wonder's open chord. At most one creature calls every 3 seconds within 8 blocks, each at most once every 12 seconds. The shared maximum-growth joy cue (#1279) is a soft, upward two-part chirrup with a brief filtered breath and a ringing overtone, placed near the being. It plays on a crossing to 3× size whether or not a gift is rolled, never on a hit already at maximum. It uses the effects bus and a 0.2 s retrigger gap / 0.7 s recovery; no extra music or sound on intermediate growth.

### Sand and the desert worm (#661)

The first tremor stays the loud warning; the line it signals is loose pale dust, not excavation. Only voxels the moving mouth actually removes produce the placed crack and low, short grind (`wormCut`, room reach). A grain that ends on solid support can give a smaller dry knock and fine granular tail (`sandSettle`, near reach). The closest successful event per beat is used; there is no cue for hovering over intact support, for every cell in the same mouth slice, or for every downward transfer. Each family has both a simulation gap and its own WebAudio retrigger. Solid suffocation uses the ordinary damage response with a short, dry rasp rather than the water cue. No new music, lights, or gameplay items.

**The home of an allied boss (#1381).** One existing `sfx.mend` as the home starts to spread; folding away is silent on purpose, since the player is leaving or the boss's own cue plays.

**Taming and riding (#648).** The events and their sounds: the head bursting out of the sand to open every surfacing, as the cobra or the leap (the existing boom, `sfx2.boom`, with a shake; the cobra's strike keeps `sfx3.launch` and its landing the boom; the leap's strike is silent beyond the player's hurt, as before); each counted hit on the head, intention or Remember Breathing's tick (the existing soft chime, `sfx.mend`, retriggered by its own rule); the tame moment (the existing `sfx3.converted` two notes, with the gold flash and the presence card); a negative intention on the worm (the existing `sfx.denied`, at most every 3 s). One new cue, `sfx3.wormRise` (world family, unplaced: the rider is on the head), for each press of jump that lifts the tame head: a short grain of sand breaking loose (transient), a low sine that glides up half again, a fifth higher at each step of the rise (body), and a fine high sand pouring off the back (tail); its retrigger keeps fast presses from stacking. The decided silences: the joints taking the calm's colour have no sound of their own (the chime is the hit's), the blast count appearing is silent (the swallowed blast's muffled boom is its sound), the head falling back is silent, and the step off, held jump or crouch, keeps the dismount's existing reward sounds. No special music moment: the worm keeps its encounter cue (`outer-epic`), which already stops for a rider or a tame worm.

## The opening's voices (#1285)

The mother's "Good night" and the nine lines of the guide's walk are recorded clips, one per line and language (`public/audio/intro/`). They play on the effects bus, so its mute and level apply, and the song dips under them. [DREAM-INTRO](../story/DREAM-INTRO.md) has the timing.

## The mute switch

- The effects bus sits after the master and the slow's low-pass, and every game effect ends there: the one-shot cues, the placed sounds, the beings' voices, the echo, and the sky creatures' voices (the Sun has its own level that the silence does not lower; it reaches the speakers through this bus, so the mute still silences it).
- The effects bus follows the switch through an exponential ease (about a quarter of a second to silence), so muting never clicks. While it is muted and faded out, no new voice is built.
- **The meditation app is not on this bus**, by decision: the Sanctuary is a guided practice, so its breath, bells and generative sound stay audible when the effects are muted. Its sound has its own path to the speakers, and it follows the general level only (#618), not the effects level or the switch. The same path also plays the ascent's blocks and a friend's chime; see the open questions.

## Randomness

Every pitch variation (about ±8 % on a repeated sound, ±3 % on a chime), every level spread (±1.5 dB, below), every bubble's pitch and moment, and every noise slice's starting point comes from the sound's own cosmetic stream (`soundFx` in `core/fx.ts`, issue #645), which never decides an outcome, which the sandbox seeds to replay a scenario, and which nothing but the sound draws from: a sound can change freely without moving a loose cube, a creature or a sandbox report. The sound never reads the run's seeded streams.

## Voice budget

- One event plays one **voice**: at most five oscillators and three noise sources (an impact's transient, body and tail are each their own band), all sharing one placement.
- Every noise voice plays a slice of one shared three-second noise buffer from a random point: no buffer is built per sound.
- Sequences (a fanfare, a chime) are scheduled on the audio clock, not on timers.
- At most four block sounds (hit, break or mend) per simulation step; at most one motif every 1.6 seconds and one creature call every 3 seconds.
- Nothing is created per frame except by those schedulers.
- **No loop outlives its stop.** Every one-shot ends by a stop set on the audio clock when it starts, so an overlapping or retriggered cue can never leave a source running. The sustained voices have an explicit end that is never skipped: a Sanctuary sitting's drone, pad, LFOs and noise bed stop with the sitting (also when a second sitting starts or the sitting ends), and the dimension's charge hum stops when the window loses focus, the page is hidden or it unloads, not only in the frame that releases the fire button. `tests/sound-loops.test.ts` checks every source the cues, the placed sounds, the beings' voices, a slowed world, the mute and a sitting build.

## Game feel

The owner found the earlier sounds poor, the water splash above all. A sound is judged by its transient (the onset that says "now"), its body (the weight, low and short) and its tail (what the event leaves in the air), and by how it scales with the event. Code: `src/audio/cues.ts` (the sizes, the spread and the retrigger rules, pure and tested) and the `voice` wrapper in `src/audio/sfx.ts`.

- **The splash.** Falling or jumping into water plays, in under 1.2 seconds: a short high-passed hiss of spray (the transient), the slap of the surface (band-passed noise near 1 kHz, lower for a bigger splash), a low plunge that sweeps down (and, from about a three-block fall, a sub thump near 68 Hz), then a fizz of air (high-passed noise) and two or three bubbles that chirp upward. Its size is the speed the body meets the water at, clamped: a walk in (0 blocks/s) is a small wade, a one-block hop (7.5) about a third, a fall of seven blocks or more (20) the biggest. Lengths grow with the size and levels with its square root, so a hop already sounds well over a wade. A landing on a shallow floor that stopped the body in the same frame still counts its last frame's speed.
- **The jump and the landing** (#1472). Short recordings synthesised for the game, with a synthetic fallback until they are decoded. The jump rises with a breath of cloth; an air jump plays it higher and lighter. The landing has two voices, chosen by the speed the body meets the ground at (`landingCue`): a heel and toe step after a hop (8.4 blocks/s), and a deep blow with the body settling after it from 18 blocks/s, which is what a fall to another floor is (about 29). All have their body above 350 Hz as well as below, so a phone's speaker carries them.
- **The way out.** Leaving the water plays a lighter slap, the water running off the body and two drops, larger for a faster rise (a swim out is 5.2 blocks/s, a jump about 8).
- **Weight.** A hurt is heavier and lower for more damage (half a heart the smallest, two hearts or more the biggest); a block's hit and break are lower and heavier for a harder material (its tier).
- **Layers added.** A hit gained a click, a low knock and a little grit; a break a crack, a low thud and the crumble of its pieces; a kick the tap of the foot; the blast the rumble of the room settling; the shot a small low body; the gulp a burble and its bubbles; catching fire a low body and the crackle going on after; the stone heart's half-hit a click and a body; a breach a low body and its debris.
- **Spread.** Each of those plays at a level spread ±1.5 dB, on top of the pitch variation, so no two plays are the same.
- **Retrigger.** A cue that can fire in a quick run (a stream of shots, mining, a chain of blasts, a refused key, the splash) has a gap and a window: fired again inside the gap it is dropped, inside the window it is quieter (from about half to two thirds of its level, back to whole at the window's end). The gaps are 30 to 200 ms and the windows 0.25 to 0.7 s.
- **Levels.** The biggest splash peaks at about a boss strike's level and never above it; the worm's tremor, the blast and the floor entry stay the loudest. Measured offline by `tests/sfx-render.test.ts` (a stand-in for WebAudio in `tests/helpers/offline-audio.ts`), before the master's level, on one seeded play:

| Cue | Peak dB before | RMS dB before | Peak dB now | RMS dB now |
|---|---|---|---|---|
| sfx3.splash, walk in | -13.4 | -33.2 | -14.9 | -33.3 |
| sfx3.splash, one-block hop | -13.4 | -33.2 | -11.9 | -29.8 |
| sfx3.splash, long fall | -13.4 | -33.2 | -7.3 | -25.5 |
| sfx3.emerge, swim out | none | none | -17.6 | -34.5 |
| sfx.shoot | -11.8 | -25.9 | -9.9 | -25.4 |
| sfx.hit | -18.1 | -36.1 | -12.2 | -30.3 |
| sfx.break | -9.5 | -28.0 | -10.0 | -28.5 |
| sfx.kick | -10.7 | -24.5 | -10.8 | -24.6 |
| sfx2.boom | -4.1 | -19.2 | -3.6 | -21.7 |
| sfx3.hurt, one heart | -7.0 | -22.9 | -8.8 | -23.8 |
| sfx3.gulp | -14.3 | -27.5 | -13.2 | -28.9 |
| sfx3.catch | -18.7 | -37.6 | -16.0 | -34.7 |
| sfxHeart.stoneHit | -17.8 | -31.4 | -11.1 | -27.1 |
| spatial.breach | -14.0 | -30.1 | -10.4 | -28.7 |
| boss strike (reference, unchanged) | -8.3 | -24.3 | -8.4 | -24.3 |

The longer tails lower an RMS that is taken over the whole time a sound is heard (the blast, the break). This renderer is not the one the table below was measured on, so compare within each table.

### The shot and the pickups

The owner found the shot, the practice pickup, the bomb pickup and the key cheap and without intention: the shot was one falling sine for both intentions, and the pickups were two or four plain notes. They were rebuilt as layered voices, each within the voice budget. Code: `sfx.shoot`, `sfx2.item`, `sfx3.bombPickup` and `sfx2.key` in `src/audio/sfx.ts` (`SHOT_VOICE`, `SHOT_SPREAD`); tests in `tests/sfx-render.test.ts`.

- **The shot now: two soft bells (#1283).** The owner asked for something more elegant, subtle and bright, like a sweet, soft bell. The recordings `intention-positive.mp3` and `intention-negative.mp3` (`src/audio/intention-shots.ts`) are original, synthesised for the game. **Positive**: a clear bell on A5 with its octave, a fifth under the ring and a light spark of air. **Negative**: a rounder bell on A4 with a minor third and a low octave. 0.8 s with the ring fading early, so a run of shots does not pile up; peak near -8 dBFS and momentary loudness -22 LUFS, as the ones before. The synthesised shot below remains the immediate fallback while they load.
- **The shot.** It is told the intention the player holds (`sfx.shoot(polarity)`). Both intentions are one family with the same five layers: a click, a body whose pitch moves, an overtone, a low weight an octave under, and a tail of air. **Positive** sits on C5: a high-passed click near 5.2 kHz, a 1.5 to 3 ms onset, a body that rises onto its note from 6 % under and lifts 5 % by its end, a clean sine an octave up, a light weight on C4, and air that sweeps up from 2.4 to 5.2 kHz; about 0.17 s. **Negative** sits a minor third under, on A4: a duller band-passed click near 3.4 kHz, a 3 to 6 ms onset, a body that drops onto its note from 14 % over and sinks 14 % by its end, a triangle on the note itself (darker, a little thicker), a heavier weight on A3 that falls further, and a rush that sinks from 1.8 kHz to 700 Hz; about 0.19 s.
- **Every shot is a little different.** Each one draws afresh from the sound stream (`soundFx`) around the same centre: its note ±1.5 %, the depth of its onset glide ±0.03, the click's band ±12 %, the overtone's level ±25 %, its length ±12 % and its onset within its range, on top of the ±1.5 dB level spread. It never wanders: every draw is from the same centre, not from the last shot. Its retrigger rule is a 40 ms gap and a floor of 0.7 over 0.22 s, so a fast stream stays full and never stacks.
- **The practice pickup.** A rising sweep of air (500 Hz to 5.5 kHz, swelling in over 0.14 s) leads into a warm bell struck on C5 at 65 ms with a soft mallet tick; its octave is doubled by a twin a few cents apart, so it beats slowly and shimmers; a glassy G6 blooms out of it at 0.16 s, a rising fifth that is the cue's identity; a soft C3 foundation swells under it; a breath of high air hangs over the end. About 1.1 s, nudged ±3 % a play.
- **The red heart pickup (#1235).** A glass E5 over a warm E4, a bright C6 answer and one quiet reflection leave a short glow. It replaces the ordinary heal cue on red pickups that actually restore health and opens the pickup of every special heart (#1258), each on its own notes: stone G4, black A4, blood B♭4, berserker D5, red E5, blue G5 and star B5, each with a higher answer. It does not play for potions or other healing. It follows the effects bus and mute, with a 60 ms repeat gap. No music change.
- **The bomb pickup (#1235).** After hearing the alternatives, the owner chose the exact previous red-heart sound: two ascending sine notes (523, 784 Hz, 90 ms apart; 150 ms decay). This deliberate exception to layering and pitch/level variation preserves the approved cue exactly, while its 60 ms repeat rule, effects bus and mute remain in force. One cue on collection, none on spawning or placement. The key stays unchanged and the red heart has its new glass reward. Historical audit levels below predate this revision.
- **The key.** A brass tick (a narrow band of noise near 4.2 kHz), a small struck bell on G5 with two inharmonic partials (×2.32 and ×4.18) over a short low knock on D4, then the lock's spring: a latch click at 0.1 s and a short note on D6 that wobbles and settles. About 0.64 s. Brighter, shorter and more metallic than the practice pickup, which is warm and harmonic.
- The key and the bomb pickup have a retrigger rule (a 60 ms gap), since several can be collected at once.

Measured on the renderer above, mean of eight plays (the peak's maximum over them in brackets):

| Cue | Peak dB before | RMS dB before | Length s before | Peak dB now | RMS dB now | Length s now |
|---|---|---|---|---|---|---|
| sfx.shoot, positive | -10.7 (-9.8) | -25.8 | 0.11 | -10.3 (-9.1) | -27.0 | 0.17 |
| sfx.shoot, negative | same as positive | same | same | -8.9 (-7.6) | -24.5 | 0.19 |
| sfx2.item | -16.3 | -28.9 | 0.49 | -10.0 (-8.6) | -27.5 | 1.12 |
| sfx3.bombPickup | -19.7 | -28.9 | 0.18 | -14.2 (-12.4) | -29.4 | 0.46 |
| sfx2.key | -17.2 | -31.2 | 0.21 | -13.0 (-11.3) | -32.1 | 0.64 |

## The audit (sound pass 2)

Each cue was rendered offline by a stand-in for WebAudio and measured before the master's level, at its reference distance for a placed sound: its peak and its RMS (over the time it sounds), in decibels below full scale. The pass raised the cues that were too quiet for what they mark (the door, the judgement, the fuse, the catching fire, the creak, a line, a pull, a hiding, the windup, the black heart's aura, a hit) and lowered the ones that were loud for how often they play (the kick, the rumble). The worm's tremor stays the loudest sound by the owner's rule. Every tone now starts with a 4 ms ramp and every noise with at least 2 ms (no click on the first sample), the heavy sounds use a low-pass instead of a band-pass for more body, and steam a high-pass for more air. The stat ticks' RMS counts the half second they wait for the fanfare. "new" marks a sound the pass added; for bosses, motifs and creatures one example of each is listed.

| Cue | Family | Reach (ref / rolloff / max) | Peak dB before | RMS dB before | Peak dB now | RMS dB now |
|---|---|---|---|---|---|---|
| sfx.shoot | intention | unplaced | -12.3 | -25.4 | -12.2 | -25.0 |
| sfx.hit | block | unplaced | -18.8 | -34.8 | -17.9 | -33.7 |
| sfx.break | block | unplaced | -7.5 | -25.2 | -9.7 | -26.7 |
| sfx.pickup | feedback | unplaced | -18.4 | -27.9 | -19.8 | -29.2 |
| sfx.kick | block | unplaced | -6.0 | -21.5 | -9.5 | -24.0 |
| sfx.place | block | unplaced | -13.6 | -28.2 | -12.1 | -28.9 |
| sfx.denied | ui | unplaced | -18.4 | -28.2 | -20.0 | -30.0 |
| sfx.select | ui | unplaced | -20.9 | -34.4 | -20.6 | -33.7 |
| sfx.mend | block | unplaced | -20.2 | -32.6 | -18.7 | -30.8 |
| sfx.headbutt | block | unplaced | -14.5 | -29.3 | -17.1 | -31.4 |
| sfx2.boom | feedback | unplaced | -4.2 | -18.4 | -3.0 | -19.1 |
| sfx2.door | door | unplaced | -24.4 | -38.9 | -18.6 | -33.0 |
| sfx2.unlock | door | unplaced | -20.0 | -29.9 | -20.0 | -29.3 |
| sfx2.key | door | unplaced | -17.0 | -31.3 | -17.4 | -30.8 |
| sfx2.item | practice | unplaced | -15.7 | -28.7 | -16.5 | -28.7 |
| sfx2.descend | world | unplaced | -11.6 | -25.4 | -13.3 | -26.2 |
| sfx2.swish | practice | unplaced | -11.8 | -29.3 | -13.2 | -29.7 |
| sfx2.charged | practice | unplaced | -18.9 | -32.4 | -18.8 | -32.5 |
| sfx2.beam | practice | unplaced | -13.2 | -29.2 | -15.0 | -29.4 |
| sfx2.greatcut | practice | unplaced | -5.3 | -22.5 | -6.1 | -23.1 |
| sfx3.bell | breath | unplaced | -23.1 | -36.1 | -22.6 | -36.1 |
| sfx3.hurt | feedback | unplaced | -5.8 | -22.0 | -6.4 | -22.8 |
| sfx3.heal | heart | unplaced | -16.4 | -29.0 | -16.2 | -28.3 |
| sfx3.bombPickup | feedback | unplaced | -18.4 | -27.7 | -19.5 | -28.8 |
| sfx3.phaseStart | practice | unplaced | -17.8 | -30.2 | -18.0 | -30.2 |
| sfx3.phaseTick | practice | unplaced | -22.8 | -36.1 | -21.5 | -34.5 |
| sfx3.fuse | feedback | unplaced | -26.4 | -42.1 | -16.5 | -36.6 |
| sfx3.spawn | feedback | unplaced | -14.4 | -28.0 | -15.1 | -28.1 |
| sfx3.dissolve | feedback | unplaced | -15.3 | -31.7 | -15.0 | -31.5 |
| sfx3.seal | door | unplaced | -20.4 | -35.2 | -19.8 | -35.8 |
| sfx3.clear | feedback | unplaced | -16.6 | -30.0 | -17.0 | -29.7 |
| sfx3.rumble | world | unplaced | -5.6 | -19.8 | -8.0 | -21.6 |
| sfx3.tremor | world | unplaced | -1.1 | -14.7 | -1.0 | -14.8 |
| sfx3.polarity | intention | unplaced | -17.7 | -31.7 | -17.3 | -31.3 |
| sfx3.dash | practice | unplaced | -13.5 | -30.9 | -14.5 | -30.6 |
| sfx3.launch | intention | unplaced | -13.2 | -31.0 | -11.7 | -31.5 |
| sfx3.loveBoom | intention | unplaced | -14.3 | -27.4 | -13.1 | -27.3 |
| sfx3.converted | feedback | unplaced | -17.2 | -29.6 | -17.0 | -28.7 |
| sfx3.achievement | feedback | unplaced | -19.4 | -32.0 | -17.4 | -31.4 |
| sfx3.celestialBells | world | unplaced | -22.2 | -36.4 | -22.2 | -36.4 |
| sfx3.relapsed | feedback | unplaced | -16.5 | -30.8 | -16.1 | -30.6 |
| sfx3.judge | feedback | unplaced | -24.9 | -38.3 | -19.2 | -34.6 |
| sfx3.death | feedback | unplaced | -14.0 | -25.4 | -13.6 | -25.2 |
| sfx3.reveal | practice | unplaced | -15.8 | -27.6 | -16.0 | -27.5 |
| sfx3.hiss | world | unplaced | -15.5 | -32.9 | -15.5 | -32.1 |
| sfx3.catch | world | unplaced | -20.5 | -36.5 | -18.2 | -33.6 |
| sfx3.splash | world | unplaced | -10.8 | -29.6 | -11.8 | -31.1 |
| sfx3.gulp | world | unplaced | -14.4 | -27.2 | -14.3 | -27.0 |
| sfx3.creak | world | unplaced | -24.4 | -39.2 | -21.2 | -35.2 |
| sfx3.spit | feedback | unplaced | -14.5 | -28.8 | -14.3 | -28.4 |
| sfx3.restart | ui | unplaced | -16.0 | -29.9 | -17.2 | -29.9 |
| sfx3.fov | ui | unplaced | -22.7 | -36.1 | -21.5 | -34.6 |
| sfx3.shutter | feedback | unplaced | new | new | -12.3 | -37.0 |
| sfx3.photoGone | ui | unplaced | new | new | -18.8 | -33.4 |
| sfx3.chakraOpen | practice | unplaced | new | new | -9.5 | -28.6 |
| sfx3.chakraLine | practice | unplaced | new | new | -20.5 | -40.2 |
| sfx3.serpentLand | practice | unplaced | new | new | -11.1 | -29.5 |
| sfxHeart.blue | heart | unplaced | -17.2 | -30.0 | -17.1 | -28.6 |
| sfxHeart.black | heart | unplaced | -17.3 | -30.0 | -17.5 | -29.8 |
| sfxHeart.blackAura | heart | unplaced | -30.4 | -45.1 | -26.5 | -42.1 |
| sfxHeart.stone | heart | unplaced | -12.7 | -30.7 | -14.8 | -30.8 |
| sfxHeart.stoneHit | heart | unplaced | -15.7 | -30.8 | -16.9 | -30.7 |
| sfxHeart.blood | heart | unplaced | -11.1 | -25.4 | -12.1 | -25.8 |
| sfxHeart.bloodEnd | heart | unplaced | -20.1 | -32.6 | -18.7 | -31.1 |
| sfxHeart.star | heart | unplaced | -17.0 | -29.7 | -18.1 | -30.3 |
| sfxHeart.starEnd | heart | unplaced | -21.7 | -34.4 | -20.9 | -33.4 |
| sfxHeart.berserk | heart | unplaced | -10.5 | -27.0 | -12.9 | -28.2 |
| sfxHeart.layerLost | heart | unplaced | -11.0 | -30.4 | -13.5 | -31.3 |
| sfxHeart.berserkEnd | heart | unplaced | -16.4 | -33.4 | -17.3 | -33.8 |
| sfxHeart.reflect | heart | unplaced | -17.7 | -31.0 | -17.7 | -31.5 |
| sfxKairos.beat | practice | unplaced | -14.3 | -27.9 | -13.2 | -27.2 |
| sfxKairos.start | practice | unplaced | -17.1 | -30.0 | -17.0 | -29.9 |
| sfxKairos.mark | practice | unplaced | -19.0 | -32.9 | -18.8 | -32.5 |
| sfxKairos.release | practice | unplaced | -10.7 | -26.8 | -11.2 | -27.6 |
| sfxStat.synergy | practice | unplaced | new | new | -17.5 | -35.9 |
| spatial.omen-floor | telegraph | room (3 / 1.1 / 30) | -12.5 | -29.0 | -14.0 | -28.9 |
| spatial.omen-ceiling | telegraph | room (3 / 1.1 / 30) | -12.8 | -29.0 | -13.0 | -28.9 |
| spatial.omen-wall | telegraph | room (3 / 1.1 / 30) | -11.5 | -30.0 | -13.4 | -29.4 |
| spatial.breach | door | room (3 / 1.1 / 30) | -13.0 | -28.7 | -11.0 | -29.3 |
| spatial.slam | door | heavy (5 / 0.9 / 40) | -7.3 | -23.3 | -8.8 | -23.6 |
| spatial.swell | feedback | unplaced | -14.0 | -29.0 | -14.0 | -29.1 |
| cue.line | telegraph | room (3 / 1.1 / 30) | -17.6 | -37.7 | -11.6 | -33.4 |
| cue.ring | telegraph | room (3 / 1.1 / 30) | -12.7 | -27.2 | -11.9 | -27.1 |
| cue.field | telegraph | room (3 / 1.1 / 30) | -18.0 | -32.8 | -16.8 | -31.8 |
| cue.pull | telegraph | room (3 / 1.1 / 30) | -24.5 | -40.2 | -17.9 | -33.7 |
| cue.sweep | telegraph | room (3 / 1.1 / 30) | -16.6 | -33.2 | -17.9 | -33.8 |
| cue.bolt | telegraph | near (1.5 / 1.4 / 18) | -18.2 | -32.4 | -13.4 | -34.3 |
| cue.leap | telegraph | near (1.5 / 1.4 / 18) | -16.2 | -30.8 | -17.5 | -31.4 |
| cue.hide | telegraph | near (1.5 / 1.4 / 18) | -24.3 | -40.6 | -25.2 | -39.8 |
| cue.chirp | telegraph | near (1.5 / 1.4 / 18) | -21.0 | -33.1 | -24.5 | -36.1 |
| cue.phase | telegraph | room (3 / 1.1 / 30) | -16.1 | -31.2 | -16.5 | -31.2 |
| cue.windup | telegraph | room (3 / 1.1 / 30) | -21.7 | -36.9 | -19.7 | -33.1 |
| cue.quake | telegraph | heavy (5 / 0.9 / 40) | -7.4 | -22.6 | -7.7 | -23.0 |
| cue.falter | telegraph | room (3 / 1.1 / 30) | -19.2 | -34.6 | -17.5 | -33.3 |
| boss.resistance.windup | boss | heavy (5 / 0.9 / 40) | new | new | -16.1 | -30.8 |
| boss.resistance.strike | boss | heavy (5 / 0.9 / 40) | new | new | -7.6 | -24.0 |
| boss.resistance.defeat | boss | unplaced | new | new | -13.0 | -29.3 |
| boss.shadow.windup | boss | heavy (5 / 0.9 / 40) | new | new | -15.9 | -30.0 |
| boss.shadow.strike | boss | heavy (5 / 0.9 / 40) | new | new | -7.9 | -22.3 |
| boss.shadow.defeat | boss | unplaced | new | new | -14.6 | -28.9 |
| motif.doubt | motif | near (1.5 / 1.4 / 18) | new | new | -23.1 | -33.8 |
| motif.critic | motif | near (1.5 / 1.4 / 18) | new | new | -25.3 | -38.3 |
| motif.panic | motif | near (1.5 / 1.4 / 18) | new | new | -23.3 | -32.1 |
| creature.bubbler | creature | near (1.5 / 1.4 / 18) | new | new | -22.2 | -34.0 |
| floor.1 | world | unplaced | new | new | -7.6 | -23.1 |
| floor.6 | world | unplaced | new | new | -7.6 | -23.1 |
| floor.12 | world | unplaced | new | new | -7.6 | -23.1 |
| ui.move | ui | unplaced | new | new | -23.6 | -36.4 |
| ui.confirm | ui | unplaced | new | new | -22.5 | -35.7 |
| ui.back | ui | unplaced | new | new | -23.7 | -36.6 |
| ui.toggle | ui | unplaced | new | new | -25.0 | -37.7 |
| stat.up | feedback | unplaced | new | new | -23.6 | -45.4 |
| stat.down | feedback | unplaced | new | new | -23.3 | -44.6 |

## Not built

The sounds the pass did not build are in [AUDIO-NOT-BUILT](../../not-built/feel/AUDIO-NOT-BUILT.md): ambience per floor, element loops (water, lava, fire), creature movement and interaction sounds, the inventory's slot and comparison sounds, and the lion's own roar.

## Open questions

- The meditation app's path also plays the ascent's blocks and a friend's chime outside the Sanctuary, so the effects mute leaves them audible too. Should they move to the effects bus?

### Surface footsteps (#894)

Walking gives a very soft, brief contact sound. There are seven material voices: masonry/stone (including ores and bedrock), dirt/sand, grass/leaves/moss, wood/bamboo/roots, ice, solid clouds/mist, and metal/glass. Unknown solid materials use stone, not silence. Each voice blends heel and toe with two fresh articulations from the presentation-only sound stream; it never changes the run's RNG or world. Three sources per step use the existing effects master and mute/slow rules; no audio assets or allocations are retained, and the noise source reuses the shared buffer. A 160 ms retrigger gap protects a rapid burst.

A step is due after 1.15 blocks of actual horizontal movement while grounded, deliberately walking, and not gliding, swimming, airborne, phasing, dead, carried, dashing, or riding a worm. Landing uses its existing cue, rather than a simultaneous step. Actual movement instead of held keys keeps silence against walls; displacement over 0.65 blocks in a single frame (or above 30 blocks/s for a long frame) resets the pace as a teleport. A 300 ms cadence cap limits this frequent effect to at most 3.34 starts/s. The material lookup runs only on a due step: one voxel at the centre, then at most four footprint corners if the player is on an edge. On the rare unsupported edge, the result is silence. No scan or audio node is created every frame. This applies in the dungeon, the exterior, the sky and the separate Ego cave. No music change is needed: the local step belongs below the existing ambience.

### Projection pass (#535)

Noise has a dedicated room-range warning: a brief 784 Hz serrated onset, descending answer and narrow hiss. Its 150 ms retrigger gate and short decay limit overlapping voices; it uses the usual effects master and mute. Dash trails and the ice flash accompany sweep and wind-up cues. Block theft uses the block break cue. Passive mending is silent by design, differentiated from player healing by visible motes. Craving keeps the fading wind, Tribunal and Margin their regular shot cues.
