[Presences](README.md)

# The Sanctuary: the Boundary's meditation app

Up: [presences](README.md) · Status: built (owner, 2026-11-09, issue #35: the Boundary's real-world request cards are replaced by one meditation app hidden inside the game; owner update, 2026-11-10: each sitting lasts a random 20–40 seconds; issue #160, 2026-11-19: sit again, choose another, Add time and one reward per visit; issue #203, 2026-11-19: optional spoken guidance, §7a, made with Chatterbox; owner, 2026-11-19: Add time in steps up to one hour, and the hour of meditation; issue #1077, 2026-12-19: the three secret sittings, §3a). Code: `src/content/presences/meditations.ts` (the six meditations, a sitting's time, the reward), `src/game/meditation-app.ts` (the screens, the clock, the outcome), `src/game/meditation-view.ts` (the layer on the page), `src/render/meditation-scenes.ts` (the scenes), `src/audio/meditation.ts` (the music and the cues), `src/audio/meditation-voice.ts` (the spoken guidance), `scripts/meditation-voice/generate.py` (its clips, made offline), `public/audio/meditation/` (the clips), `src/game/game.ts` (`touchGuards`, `touchChests`, `openSanctuary`, `answerGuard`, `answerTutorialChest`), `src/content/palette/meditation.ts` (its colours). Tests: `tests/meditation.test.ts`, `tests/secret-meditations.test.ts`, `tests/meditation-app.test.ts`, `tests/meditation-sessions.test.ts`, `tests/meditation-voice.test.ts`, `tests/controls.test.ts`. In the debug console, `S.sanctuary()` opens it without a Boundary.

The Boundary keeps the centre chest of its vault. In the Roots' tutorial, the same Boundary stands above the unlocked treasure chest. Walking up to either opens the Sanctuary: a full-screen meditation app with its own look, sound and motion, unlike anything else in the game. The player takes a quick reward at once, or chooses a meditation whose duration is randomly set to a whole number from 20 through 40 seconds.

## Public meditation link

[Open Sanctuary in English](https://theroots.localplayer.dev/?meditation=1&lang=en) · [Abrir el Santuario en castellano](https://theroots.localplayer.dev/?meditation=1&lang=es).

The direct link skips the opening dream and starts at the existing Roots Sanctuary chest. It opens the normal Meditate / Fast screen, with the original library, optional voice, repeat and Add time controls. A guest may sit as often as they wish before taking the single reward; the usual secret-sitting unlocks still apply. The Home close button takes the quick reward on this route, then returns to the game. The existing reward chest is resolved once, using the normal quality bands and pool rules, before the gameplay checkpoint. Its practice and opened state are saved together.

If a run is already saved, the normal replacement confirmation appears before any new run can overwrite it. Keeping the old run (or backing out of the question) removes the one-time address flag and leaves Continue available. A newer-format protected slot cannot be overwritten; the meditation can be used without saving a new run. The profile is not reset. No generation or save format changes.

The address flag is consumed when the entry starts or is declined. The initial checkpoint is beside the real chest. A reload before closing a visit follows normal Continue (the sitting itself is not saved; approach or use a positive intention on the unopened chest to reopen it). After closing, Continue restores the dispensed reward or the held practice without reopening the chest. Audio resumes on real taps or clicks, subject to the player's settings. The direct entry and its confirmation can be used in mobile portrait or landscape; after leaving Sanctuary the normal game's landscape rotation prompt returns.

## 1. Meaning

- **Concept:** `Boundaries` ([CONCEPTS.md](../../../lore/CONCEPTS.md)). The Boundary guards a sanctuary: a ring it keeps whole. A boundary is what keeps a space for you. The app is that space, kept for as long as the player chooses to stay. Its name comes from the Boundary's own ring.
- **Why it breaks the game's look.** The depths are dark, cold and made of cubes. The Sanctuary is outside them: round, soft, slow, in colour. The break is the meaning: inside the boundary, nothing of the depths gets in.
- **Plain words.** The app guides attention and breath in plain words. It promises nothing, measures nothing and says nothing about the player's life. The first screen says that stopping is always fine.
- **The practices are the game's own.** Each of the six meditations is a tier 1 or tier 2 practice of the game, with its source in the library ([SOURCES.md](../../../lore/SOURCES.md)). No practice is invented for the app, and no tradition, figure or sacred symbol appears in it.

## 2. Flow

| Step | Screen | What the player sees | Leaves to |
|---|---|---|---|
| 1 | Approach | Within about two blocks of a Boundary that still keeps its chest, the world fades and the app opens. The world is paused underneath. | Home |
| 2 | Home (choose the reward) | The app's name, one line on what it is, and two choices: **Meditate** (the better reward, selected first) and **Fast**; once a sitting is finished in this visit, the second reads **Take your reward**. A note: one reward per visit. A small note: stopping is always fine. A close ✕ means "not now". | Library, or out |
| 3 | Library | Six meditations as cards: name, one line, tier mark, a live swatch of its colours. Choosing one begins a randomly timed sitting of 20–40 seconds. Once the secret sittings are open (§3a), three more cards sit around the six. | Session, or back to Home |
| 4 | Session | The scene of the meditation, a timer counting down, the part's name, one sampled instruction for up to six seconds, the breath cue, and a control bar that hides after six seconds without input. The bar holds Pause, Next part, **Add time** (its label names the next step: 30 seconds, 1 minute, 5 minutes, 10 minutes, then 10 minutes at a time, up to one hour), Sound, Calm visuals, Voice and Leave. | End, or the leave sheet |
| 5 | Leave sheet | Opened by Leave. The clock stops. **Stay** (selected first) or **Leave with the quick reward**; once a sitting is finished in this visit, **Leave with your reward**. The text says what leaving gives. | Session, or out |
| 6 | End | When the timer reaches zero: the shared ending, a gesture for the day (§3c), and three choices: **Receive** (the better reward, selected first), **Sit again** (the same meditation, a new random length) and **Choose another meditation** (the library). | Out (Receive), or Session, or Library |

Out means the app fades, the world resumes and the Boundary answers:

- **Not now** (the ✕ on Home, before any sitting is finished): nothing is given, the chest stays locked, the Boundary stays. It asks again once the player has stepped more than three blocks away and come back, or at once when a positive intention reaches the Boundary. A short notice says so. After a finished sitting, not now gives the earned reward instead (§3).
- **Fast** or **the better reward**: the chest opens, the practice is spat up from it, and the Boundary leaves the room.

## 3. Rewards

A **visit** is one opening of the Sanctuary, from the Boundary to the moment the app closes. The reward is decided by the visit, not by the sitting.

| Outcome | How | Practice drawn from the treasure pool |
|---|---|---|
| Quick | Before any sitting is finished: **Fast** on Home, or **Leave with the quick reward** from a session, at any time | Tier 1 or 2 |
| Better | Once a sitting is finished in the visit: the timer of a sitting reaches zero, and then any way out of the visit (Receive, Leave with your reward, Back, not now) | Tier 3 in the Roots, tier 3 or 4 in a vault |
| Not now | The ✕ or Back on Home, before any sitting is finished | Nothing, and no penalty |

Rules:

- Home labels the sparks “Reward:” and shows two above Meditate and one above Fast until a sitting is finished (#1312). The sparks suggest the relative strength of a single practice. They do not count items or guarantee a multiplier. Each group has an accessible name with the usual quality range for that chest. If no eligible practice remains in range, the pool can fall back to another quality.
- The quick reward is always one press away on the first screen. The meditation is never required.
- **Leaving early is always allowed and never costs anything.** Leaving an unfinished sitting gives the quick reward (when nothing is earned yet). Leaving after a finished sitting gives the better reward, never the quick one: leaving never takes an earned reward back.
- **One reward per visit.** The first finished sitting earns the better reward. A sit again, a choice of another meditation or any later finished sitting adds nothing: the reward is given once, when the app closes. The reward is for the meditation finished first (the achievement of that meditation is recorded for it).
- After an outcome the app accepts no more input, and an opened chest ignores a second answer.
- Pausing never completes a sitting: only the timer reaching zero does.
- The random length does not change the reward: every sitting from 20 through 40 seconds earns the same band, and Add time (§5b) does not change it either.
- A reload ends the visit: the app is not saved, so an earned reward that was not yet given is not given. The chest was not opened, so nothing is lost for good: the Boundary asks again and the player can sit again.
- The reward is not the practice reserved for the room at the start of the run; it is a runtime draw, like every chest's.
- The game takes the player's word. It sees only its own clock, not whether the player sat still, and it never says otherwise.

## 3a. The three secret sittings (issue #1077)

Three sittings appear only after the owner's unlock. They are extras, to meditate more: finishing each all the way through three times across runs earns the single **Kundalini Yoga** achievement. No individual secret sitting grants a practice or a dedicated reward (a finished secret sitting earns the visit's better reward like any finished sitting, §3).

**The unlock** (`secretMeditationsOpen` in `src/content/presences/meditations.ts`, read in `openSanctuary`, `src/game/game.ts`): the save holds **all six** meditation achievements (`meditation.ground`, `dusk`, `night`, `box`, `warm` and `river`, each earned by finishing that meditation three times), **or** `meditation.hour` (one hour of meditation in all). It reads the achievements the save already keeps; the unlock rule itself does not store anything new. The collective achievement counts full sittings separately once recorded; it does not open the library. Until then the library shows the six alone, and no screen names the three (no greyed-out card).

**Where they sit.** One above the six and one at each side (a triangle): Mula bandha above, the Sufi circle on the left, the Breath of fire on the right. Each card has a ring of its own accent and reads **Secret** (*Secreta*) where the six show their tier. Under 1080 px wide the three stack above the six (Mula bandha, then the other two side by side); under 460 px everything is one column. The arrows and the stick step to the nearest card that lies that way on screen (`nearestTile`, `src/game/meditation-view.ts`); touch and the mouse press the cards.

**Their own length.** Each is timed by its technique, so it has a fixed length range (`length`) instead of 20 to 40 seconds, and the shares of its parts are chosen so the technique lands on the owner's numbers for every length it can roll. Add time is not offered (a held breath, a timed circle or the quick breath is never lengthened), and **Next part** shortens the sitting instead of sharing the time: the parts after it keep their lengths, so a hold never grows.

| Sitting (EN / ES) | Length | Parts (share, pace, scene effect) | The technique |
|---|---|---|---|
| **Mula bandha** / *Mula bandha* | 36 to 53 s | Arrive (16 %, natural, `emberAtBase`), Breathe in (8 %, one in-breath, `lightClimbs`), Hold and lift (56 %, one held breath, `ringHolds`), Let go (20 %, out then in, `ringOpens`) | Breathe in, then hold for **20.2 to 29.7 s** while the pelvic floor is gently squeezed and lifted. The words say "pelvic floor" (*suelo pélvico*) and nothing more explicit |
| **Sufi circle** / *Círculo sufí* | 40 s exactly | One way (50 %, `circleOneWay`), The other way (50 %, `circleOtherWay`); both 2.5 s in, 2.5 s out | Seated chest circles: **forward on the in-breath, back on the out-breath**; 20 s one way, then 20 s the other |
| **Breath of fire** / *Respiración de fuego* | 34 to 50 s | Arrive (20 %, natural, `embersGather`), Breath of fire (60 %, 0.5 s in, 0.5 s out, `pulseFlares`), Rest (20 %, natural, `coalsSettle`) | **20.4 to 30 s** of quick, even breaths through the nose, about one a second: the out-breath is the forceful one, with the navel drawn in, and the in-breath comes by itself (the standard technique; the owner once wrote the reverse, the orchestrator chose the standard, 2026-12-19). The breath word alternates *Breathe in*, *Breathe out* with no count (a beat under two seconds shows the word alone) |

**Safety.** Each card's line and each sitting's first guidance line (the first part has one line, so it is always shown) say to stop if dizzy or unwell. No medical claim and no promise of benefit.

**Scenes** (`src/render/meditation-scenes.ts`, **provisional until the gallery gate**: greyscale and colour-blind captures, [DECISIONS §10.8](../../../art/DECISIONS.md)). The same language as the six: a still gradient, one shape that follows the breath, motes, nothing that flashes, no figure, body or symbol.

- **Mula bandha** (garnet, rose ring, `med.mula.*`): an ember at the base of a column of light. The in-breath climbs the column; during the hold the ring at the base draws tight and stands still, the motes stop, and a thin arc around the ring runs down with the hold; the out-breath opens the ring and lets the motes rise.
- **Sufi circle** (emerald, gold ring, `med.sufi.*`): a light, the chest, traces a ring seen a little from above, nearer and lower in front on the in-breath, further on the out-breath, with a short trail; motes whirl around it the same way. At the halfway point the whirl slows, stops and turns, and the light swings through the front into the other way.
- **Breath of fire** (charcoal, orange-white core, `med.fire.*`): a core of light that swells on each quick out-breath and settles on each in-breath, throwing a few sparks; embers gather to it at the start and settle as coals at the end. Only the core's size follows the quick breath (about 1 Hz, under the 3 Hz limit); its light changes slowly.

**Sound.** Each has its own music and cue entry (Mula bandha on the low earth texture with a held note during the hold; the Sufi circle on wind; the Breath of fire on the breath texture, a puff of air on each out-breath). **Voice:** their clips are not generated yet (`scripts/meditation-voice/generate.py`), so their lines are read and not spoken; the view skips the voice for a secret sitting until the clips exist.

**What they still count for.** A finished secret sitting is a finished meditation: it earns the visit's better reward, its seconds count toward the hour of meditation (a total of all sitting), and it counts in the ego's journal as a meditation completed. It never counts toward any of the six meditation achievements.

## 3b. The progress of each meditation (issue #1457)

Each card of the library shows how many times its meditation has been completed, from none to three, on its orb of colours:

| Completed | Orb | Ring around it |
|---|---|---|
| Never | Dim | Three faint arcs |
| Once | A little brighter | One arc lit |
| Twice | Nearly full light, with a faint halo | Two arcs lit |
| Three times or more | Full light, with a halo | Three arcs lit |

- It reads the counts the save already keeps for the meditation achievements (`AchievementKeeper.sittings`), for the six and for the secret three. Nothing new is stored, and it stays at three afterwards.
- Like those achievements, it counts one sitting per visit: the first one finished. The library shows it at once when the player chooses another meditation in the same visit.
- The count is also the orb's accessible name (`sanctuary.sittings`). Tests: `tests/meditation-progress.test.ts`.

## 3c. A gesture for the day (issue #1498)

The end screen offers one small thing to do outside the game, under the line *A gesture for your day* (*Un gesto para tu día*). It comes from the meditation just finished, so the practice goes on after the game is closed.

- Each of the six has five gestures and each secret sitting has three (`GESTURES`, `gesture.<meditation>.<n>`), in both languages.
- **One a day.** The player's own calendar day picks it (`gestureNumber`): a meditation keeps its gesture all day and brings the next one the day after. A later sitting of the same visit moves one further, so sitting again brings another. It draws nothing from the seeded generators, so it never changes a reward.
- **It is an offer.** No reminder, no streak, no question about whether it was done, no reward. Nothing is saved.
- The line that explains the reward sits under the three choices, smaller, so the gesture is what is read first. On a short screen the three choices share one row.
- The voice does not speak it: it has no clips.

| Meditation | Gestures |
|---|---|
| Grounding | Before you leave home, feel both feet on the floor.<br>In the next queue, loosen your knees and notice the weight of your body.<br>For your next twenty steps, notice each foot as it lands.<br>When you sit down, let the chair do all the work.<br>When you wash your hands, feel the water until you are done. |
| Gratitude | Thank someone for one specific thing.<br>Tonight, remember one good thing before you turn off the light.<br>Look at something you use every day and think of who made it.<br>Taste the first bite of your next meal without doing anything else.<br>Tell someone about something good that happened to you. |
| Visualization | Before you start something hard, picture yourself taking the first step.<br>Look at the sky for three breaths.<br>Tomorrow, before you get up, picture one quiet moment of the day.<br>Find a light you like today and stay with it for a moment.<br>The next time you have to wait, go back to your quiet place for a moment. |
| Box Breathing | Today, before you answer someone, take one breath.<br>Before you open the next message, let the air out slowly.<br>When you change tasks, leave one breath between them.<br>Before you go through a door, take one full breath.<br>If something rushes you, start by breathing out. |
| Self-Compassion | If something goes wrong today, speak to yourself as you would to someone you love.<br>Write to someone just to wish them a good day.<br>Leave one thing undone today, and let that be fine.<br>Silently wish something good to the next person you pass.<br>Rest for five minutes without having to earn them. |
| Listening to the River | In your next conversation, listen to the end before you speak.<br>When you go outside, look for the farthest sound.<br>The next time you have to wait, leave your phone in your pocket.<br>When a worry comes back, let it go by once without following it.<br>Listen to a whole song without doing anything else. |
| Mula bandha | When you sit down today, let your back grow long from its base.<br>Before you stand up, notice where the strength comes from.<br>After a while in your chair, get up and stretch slowly. |
| Sufi circle | Roll your shoulders slowly, first one way and then the other.<br>Put on a song and let your body move as it likes.<br>Go home by a different way. |
| Breath of fire | Start with the thing you have been putting off.<br>Move until you feel a little warmer, in your own way.<br>When something makes you angry, wait three breaths before you answer. |

## 4. The six meditations

Every meditation has five parts. A part has its own scene effect, its own harmony, its own sound cue when it begins, its guidance lines and its breath pace. The first part arrives and the last returns; the three in between are the practice.

Tier is the tier of the practice the meditation comes from. It only says how much the sitting asks of attention; it does not change the reward.

### 4.1 Grounding (tier 1)

- **Practice and source:** Grounding (`somatic`): coming back to the body.
- **What the player does:** feels the weight of the body, part by part, from the feet up.
- **Colours:** loam, moss and warm clay, with a pale seed light.
- **Scene:** a horizon of two slow hills with the ground below it. Motes sink instead of rising.
- **Music:** a low drone on D, a Dorian pad, wooden bell notes far apart; a deep earth rumble under it.
- **Sounds:** in-breath a low rising hum, out-breath a falling hum; each part opens with two low wooden notes.

| Part | Share | Breath | Scene effect | What it guides |
|---|---|---|---|---|
| Arrive | 10% | natural | Dust settles: motes fall and come to rest on the horizon | Sit or lie down, let the body be heavy |
| Feet and legs | 25% | in 4, out 6 | Roots grow down from the horizon, a little with each breath | Feet, the ground under them, the legs |
| Belly and back | 25% | in 4, out 6 | A soft column of light rises from the ground through the centre | The seat, the belly moving, the back |
| Shoulders and face | 25% | in 4, out 8 | Leaves gather above the horizon and sway | Shoulders drop, the jaw, the eyes |
| Return | 15% | natural | Everything glows together and slows | The whole body at once, then the room |

### 4.2 Gratitude (tier 1)

- **Practice and source:** Gratitude Journal (`positive-psychology`): noticing what goes well.
- **What the player does:** brings to mind one thing, then another, that is good to have, and stays with each.
- **Colours:** dusk plum, rose and amber, with a warm lantern light.
- **Scene:** an evening sky. Lanterns of soft light rise from below, one for each breath out.
- **Music:** a drone on F, a major pentatonic pad, clear bell notes; a faint evening wind.
- **Sounds:** in-breath a soft rising fifth, out-breath a lantern chime; each part opens with a three-note rising bell.

| Part | Share | Breath | Scene effect | What it guides |
|---|---|---|---|---|
| Arrive | 10% | natural | The sky darkens to dusk; first sparks drift up | Settle, a few easy breaths |
| Something small | 25% | in 4, out 6 | One lantern is lit in the centre and stays | One small good thing of today |
| Something that holds you | 25% | in 4, out 6 | Lanterns rise in pairs and keep each other's pace | Something that supports: a place, a habit, a thing |
| Something given | 25% | in 5, out 7 | Many lanterns; the sky fills slowly | Something that came without being earned |
| Return | 15% | natural | The lanterns become a slow field of stars | Let the list go, keep the warmth |

### 4.3 Visualization (tier 1)

- **Practice and source:** Visualization (`sports-psych`): seeing before doing.
- **What the player does:** builds a quiet place in the mind's eye, one sense at a time, and rests there.
- **Colours:** night teal, deep blue and aurora green, with a pale star light.
- **Scene:** a night sky over layered mountains, with ribbons of aurora and still water below. The breath is the moon.
- **Music:** a drone on E, a Lydian pad, glassy high notes; a thin shimmer of air.
- **Sounds:** in-breath a glassy rise, out-breath a soft fall; each part opens with two high notes a fifth apart.

| Part | Share | Breath | Scene effect | What it guides |
|---|---|---|---|---|
| Arrive | 10% | natural | Stars come out one by one | Close the eyes or rest them on the screen |
| The way there | 20% | in 4, out 6 | Mountains rise out of the dark in three layers | A path to a place that feels quiet |
| The place | 30% | in 4, out 6 | Aurora ribbons unfold across the sky | What is seen there: light, shapes, distance |
| The senses | 25% | in 5, out 7 | Still water mirrors the sky; ripples cross it | What is heard, the air on the skin |
| Return | 15% | natural | A pale dawn rises behind the mountains | The place stays; come back to the room |

### 4.4 Box Breathing (tier 2)

- **Practice and source:** Box Breathing (`breathwork`): paced breathing in four equal sides.
- **What the player does:** breathes in, holds, breathes out and holds, each for the same count, with rests of natural breath.
- **Colours:** indigo and slate blue, with a clear white-blue bead.
- **Scene:** a square with soft corners. A bead of light travels its four sides, one side per count.
- **Music:** a drone on A, a suspended pad that never resolves until the last part; no noise layer.
- **Sounds:** four notes, one for each side (up, stay, down, stay); each part opens with a low bell.

| Part | Share | Breath | Scene effect | What it guides |
|---|---|---|---|---|
| Arrive | 10% | natural | The square draws itself, side by side | Sit upright, find the natural breath |
| Four sides | 25% | box 4-4-4-4 | One square; the bead leaves a short trail | The count of four on each side |
| The square holds | 25% | box 4-4-4-4 | Nested squares answer the bead like an echo | The holds are rests, not effort |
| Wide square | 25% | box 5-5-5-5 | A field of faint tiles lights outward from the square | A slower count, the same ease |
| Return | 15% | natural | The corners soften until the square is a circle | Let the count go; the breath breathes itself |

### 4.5 Self-Compassion (tier 2)

- **Practice and source:** Self-Compassion (`self-compassion`): meeting yourself as you would meet a friend.
- **What the player does:** offers a few kind wishes inward, then to someone close, then outward.
- **Colours:** plum, rose and peach, with a warm pale centre.
- **Scene:** a soft orb in the centre. Rings of warmth leave it with each breath out; petals drift.
- **Music:** a drone on G, a warm major pad with an added sixth, round bell notes; a breath of soft noise on each out-breath.
- **Sounds:** in-breath a warm swell, out-breath a soft open fifth; each part opens with a slow two-note chime.

| Part | Share | Breath | Scene effect | What it guides |
|---|---|---|---|---|
| Arrive | 10% | natural | The orb appears and steadies | Settle; a hand on the chest if that is comfortable |
| For yourself | 25% | in 4, out 6 | Rings of warmth leave the orb and stay close | Kind wishes inward |
| For someone close | 25% | in 4, out 6 | A second orb appears beside the first; their rings meet | The same wishes for someone easy to wish well |
| For everyone | 25% | in 5, out 7 | Many small orbs across the screen, joined by faint lines | The same wishes, widened without limit |
| Return | 15% | natural | The orbs drift back into one glow | Rest in the warmth that is left |

### 4.6 Listening to the River (tier 2)

- **Practice and source:** Thinking, Waiting, Fasting, its waiting (`siddhartha`, `tao-te-ching`); the concept is *Listening to the river*.
- **What the player does:** listens to whatever sound is there, lets thoughts pass like leaves on water, and waits.
- **Colours:** river green, deep blue and silver, with a pale moon light.
- **Scene:** water seen from above. Streams of light flow across it; leaves ride them; drops make rings.
- **Music:** a drone on C, a Mixolydian pad, soft plucked notes like drops; a river of filtered noise that never stops.
- **Sounds:** in-breath almost silent, out-breath a wash of water; each part opens with three falling drops.

| Part | Share | Breath | Scene effect | What it guides |
|---|---|---|---|---|
| Arrive | 10% | natural | Still water; a drop falls and rings spread | Settle; nothing to do yet |
| Sounds | 25% | natural | The streams begin to flow; a ring opens where each sound would be | Near sounds, far sounds, the silence between |
| Leaves | 30% | in 4, out 6 | Leaves appear upstream and drift off the screen | A thought comes, it is a leaf, it goes |
| The whole river | 20% | natural | The streams widen and shimmer from bank to bank | Sounds, breath and thoughts as one river |
| Return | 15% | natural | The water slows to still; the moon lies on it | Keep the listening; come back |

### 4.7 The shared ending

Every meditation ends the same way, in the app's own colours (night blue, a pale dawn and warm white). The scene of the meditation fades; every mote on screen drifts to the centre and becomes one seed of light; the seed opens in three slow rings; a low chord resolves upward and a single bell rings. The screen says the time is complete and the Boundary opens its chest. **Receive** closes the app.

## 5. How a meditation adapts to its length

- The parts keep their shares, so a 40-second sitting is the same meditation as a 20-second one, slower.
- Each part samples one of its guidance lines when the sitting begins. It appears at the start of that part for up to six seconds; the rest of the part is quiet.
- The breath pace is stretched by a hair so that a whole number of breaths fits in each part. A part never ends mid-breath.
- **Next part** moves on without shortening the sitting: the time left in the part is shared among the parts that follow. The timer never jumps. The last part cannot be skipped.
- The timer shows minutes and seconds left. It reads the full length at the start and 0:00 only at the end.
- The clock is the app's own: it measures real time while the session is running, and stops while it is paused or the leave sheet is open. It does not depend on the frame rate. A hidden tab stops the game's frames, so each frame counts at most 250 ms (`AppClock`): the time the tab was hidden is not counted, and a sitting cannot end while the game is not drawing it.

## 5b. Add time, sit again, choose another

- **Add time** (the bar's *Add 30 seconds*, *Add 1 minute*, *Add 5 minutes* or *Add 10 minutes*, in a sitting, running or paused). Each press adds the next step of the list: 30 seconds, 1 minute, 5 minutes, 10 minutes; after that every press adds 10 minutes. The last press is cut short so the sitting ends on one hour and never past it. Once the sitting is an hour long the choice reads *No more time to add* and does nothing. The part in course keeps its end, so the time it has left does not change; the added time is shared by the parts that follow, by their shares. In the last part it goes to that part. A new sitting starts with none.
- **Sit again** (the End screen). A new sitting of the same meditation, with a new random length from 20 through 40 seconds and its own clock from zero. The visit's reward is unchanged.
- **Time meditated.** Every sitting finished in a visit adds its full length to the visit's total, added time included (a sitting left early adds nothing). The total is sent with the visit's outcome to the Roots' achievements, where the hour of meditation adds it across runs ([ACHIEVEMENTS](../progression/ACHIEVEMENTS.md)).
- **Choose another meditation** (the End screen). The library, on the same visit. Choosing a meditation begins a sitting as usual.
- Each sitting is a finished meditation or it is not: only the timer reaching zero finishes it, so a sitting left early is never counted.

## 5a. The words of each part

Every line is in English and Spanish in `src/i18n/locales/`. They are short, they ask and never order, and none says anything about the player's life. English, in the order they are shown:

**Grounding** (*Enraizamiento*)

| Part | Lines |
|---|---|
| Arrive | Sit or lie down, whichever is easier. Let the body be heavy. / Close your eyes, or rest them on the screen. |
| Feet and legs | Feel your feet. Notice what they touch. / Feel the ground holding them. It holds without effort. / Let the attention rise through the legs, slowly. |
| Belly and back | Feel where the body rests on the seat or the bed. / Notice the belly moving with the breath. / Feel the back, from its base to the neck. |
| Shoulders and face | Let the shoulders drop a little on each breath out. / Loosen the jaw. Let the tongue rest. / Soften the eyes and the forehead. |
| Return | Feel the whole body at once, heavy and held. / Notice the room around you. Come back when you are ready. |

**Gratitude** (*Gratitud*)

| Part | Lines |
|---|---|
| Arrive | Settle where you are. Take a few easy breaths. / There is nothing to find yet. Only to arrive. |
| Something small | Bring to mind one small good thing. Any one will do. / Stay with it. Notice what is good about it. / On each breath out, let it be enough. |
| Something that holds you | Think of something that supports you: a place, a habit, a thing. / Notice how it is there without being asked. / Breathe with it for a while. |
| Something given | Think of something that came to you without being earned. / Let another one come, and another. No need to count. / If nothing comes, the breath itself is one. |
| Return | Let the list go. Keep the warmth that is left. / Notice the room around you. Come back when you are ready. |

**Visualization** (*Visualización*)

| Part | Lines |
|---|---|
| Arrive | Close your eyes, or rest them on the screen. / Let the breath slow down by itself. |
| The way there | Imagine a path. It leads somewhere quiet. / Walk it slowly. There is no hurry to arrive. / The place can be real or invented. Both are fine. |
| The place | You are there. Look around. / Notice the light. Notice the shapes, near and far. / Find a spot to rest in it, and rest. |
| The senses | Listen. What can be heard in this place? / Feel the air on the skin. Warm or cool. / Let the place become as clear as it wants to be. |
| Return | The place stays where it is. You can come back to it. / Walk the path back. Notice the room around you. |

**Box Breathing** (*Respiración cuadrada*)

| Part | Lines |
|---|---|
| Arrive | Sit upright and at ease. Breathe as you normally do. / Watch the square draw itself. The count comes next. |
| Four sides | Follow the light around the square. Each side is a count of four. / In through the nose. Out through the nose or the mouth. / If a hold is not comfortable, breathe normally and rejoin later. |
| The square holds | The holds are rests, not effort. Nothing is squeezed. / Keep the shoulders loose on every side. / Let each side be the same as the last. |
| Wide square | The count is a little slower now. The ease is the same. / Follow the light. It keeps the count for you. / Shorten the holds whenever you need to. |
| Return | Let the count go. The breath breathes itself. / Notice the room around you. Come back when you are ready. |

**Self-Compassion** (*Autocompasión*)

| Part | Lines |
|---|---|
| Arrive | Settle where you are. Let the breath be easy. / Rest a hand on the chest, if that is comfortable. |
| For yourself | Say inwardly: may I be at ease. / May I be kind to myself. / The words need not be felt. Offering them is enough. |
| For someone close | Think of someone it is easy to wish well. / Say inwardly: may you be at ease. / May you be treated with kindness. |
| For everyone | Let the wish widen: to those nearby, then further. / Say inwardly: may all be at ease. / No one needs to be left out, yourself included. |
| Return | Let the words rest. Stay with the warmth that is left. / Notice the room around you. Come back when you are ready. |

**Listening to the River** (*Escuchar el río*)

| Part | Lines |
|---|---|
| Arrive | Settle where you are. There is nothing to do yet. / Let the breath go at its own pace for the whole sitting. |
| Sounds | Listen to the nearest sound. Do not name it. / Listen to the farthest sound you can find. / Notice the silence between one sound and the next. |
| Leaves | When a thought comes, set it on the water like a leaf. / Watch it go downstream. There is no need to follow it. / Another will come. It is a leaf too. |
| The whole river | Sounds, breath and thoughts: one river, passing. / You are on the bank. Nothing needs to be held. / Wait. Waiting is the whole practice. |
| Return | The river keeps flowing without you watching it. / Keep the listening. Come back when you are ready. |

The breath cue above the line is one of five: Breathe in, Hold, Breathe out, Rest, or Breathe at your own pace, with the seconds left of a paced beat. It is rendered at three times its previous size.

## 6. Look (a deliberate exception to the game's HUD)

The app does not use the cellar slate. The exception is recorded in the art ledger ([DECISIONS.md](../../../art/DECISIONS.md)).

| The game's HUD | The Sanctuary |
|---|---|
| Chamfered corners, no radius | Circles and round corners everywhere |
| No gradients, no blur | Soft vertical gradients; glows drawn as gradients |
| Pixel art, hard edges | Smooth vector shapes on a 2D canvas |
| Bold display type | Light, wide-spaced type; the instruction in a serif italic |
| Ink, bone and the reserved colours | Its own palette (`med.*` tokens), one set per meditation |

What still holds, with no exception:

- Colours come only from palette tokens. No hex outside the palette.
- Nothing alternates faster than 3 Hz; nothing flashes; brightness changes are ramps of a second or more.
- Text is at least 14 px, at least 4.5:1 against what is behind it, never below 60% opacity.
- The red lines: no sacred names or symbols, no figures, no mental-health imagery, nothing copied from another game or app.
- Meaning never rests on colour alone: the breath cue is a word, a shape that grows and a sound.

## 7. Sound

All sound except the spoken guidance is made in the browser with Web Audio. The music and the cues have no audio files; the voice (§7a) is a set of committed clips.

- **Music** is generative: a drone, a pad chord that changes with each part, sparse bell notes drawn from the meditation's scale, and (where the meditation has one) a texture of filtered noise. It runs through a soft reverb and its own volume, apart from the game's.
- **The music breathes.** The pad opens a little on each in-breath and closes on each out-breath.
- **Cues** mark each breath (in, hold, out), each new guidance line (a very soft tick), each new part (the meditation's own chime), the beginning and the end. Every cue swells in; none clicks.
- **Level.** The whole mix sits low and has no sudden peaks. **Mute** silences everything, eased over half a second, and is remembered.

## 7a. Voice (optional spoken guidance)

Decided by the owner for issue #203 and remade for issue #381. The voice is generated **offline** and committed: nothing calls a model or the network during a sitting. Since #381 the voice is **Gemini's speech model** (`gemini-3.8-flash-tts`, through `scripts/meditation-voice/gemini.py`); before it, the clips were made locally with Chatterbox (`scripts/meditation-voice/generate.py`).

- **What is spoken:** the guidance lines only (`med.<meditation>.<part>.<n>`, the sampled line of each part, up to six seconds). The part names are not spoken. Breath cues (Breathe in, Hold, Breathe out, Rest, Breathe at your own pace) are **never spoken**: they keep their synthesized breath sound (`src/audio/meditation.ts`).
- **Languages:** English and Spanish, following the game's language (`src/i18n/`). Each language has its own clips.
- **On by default:** the voice is on until the player turns it off (owner, 2026-11-29). A choice saved on or off stays as it was left. The **Voice** switch is on the Home screen (with Sound and Calm visuals), on the session bar, and on the keyboard (V), the gamepad (LB) and touch (the Voice button). The choice is remembered.
- **Never overlaps.** A line due while another still plays waits for it to end. Only the newest waiting line is kept: an older one that was never heard is a line for a moment that has passed, so it is dropped. Muting, turning the voice off, pausing (the clip pauses with the clock) and leaving stop it or hold it.
- **A missing clip is silent.** The game plays nothing for a line whose clip is not there, and the sitting goes on.
- **Clips:** `public/audio/meditation/<lang>/<key>.mp3`, mono, 24 kHz, **32 kbit/s** (`MP3_BITRATE` in `gemini.py`), 78 lines per language. The file names did not change, so the loader (`clipUrl`) did not change either. Both languages together stay under 20 MB (the script reports the total).
- **Format, measured (issue #381).** Four real clips (two English, two Spanish), encoded from the same 24 kHz mono source, total size: MP3 at 24 kbit/s 54.5 KB, at 32 kbit/s 72.4 KB, at 48 kbit/s 108.1 KB; Opus in WebM at 24 kbit/s 58.9 KB, at 32 kbit/s 76.0 KB, at 48 kbit/s 113.7 KB. Opus is not smaller here (the container costs more on clips of 3 to 6 seconds), and the loader plays `.mp3` by name, so the format stays MP3. 32 kbit/s is the lowest rate chosen as the default for a clear voice; 24 kbit/s is the next step down if the owner's listening check accepts it. Peaks are at -0.2 to -1.9 dB, so no clip clips.
- **Voice and model (issue #381).** Gemini's speech model `gemini-3.8-flash-tts` (the newest in Google's speech generation docs, `https://aistudio.google.com/docs/speech-generation`; the page does not say whether it is GA or preview). The voice is `Gacrux` (listed as "Mature"), **provisional**: the docs do not map the prebuilt voices to a gender or a pitch, and the candidates `Vindemiatrix` ("Gentle") and `Sulafat` ("Warm") are the other deep-female options to compare with `--voice`. No listening test has run yet: the owner picks the voice by listening to a short sample (`gemini.py --voice <name> --out <scratch folder>`).
- **Making them:** `GEMINI_KEY=<key> python scripts/meditation-voice/gemini.py` (see its header). The key is read from the environment variable `GEMINI_KEY` only; it is never printed, logged or written. `--check` prints every line and the file it would write, with no API call. Each line is one request with the same delivery prompt (a slow, calm, deep, warm female voice); the delivery is in the prompt, not in code. Output is 24 kHz WAV from the API, turned into the MP3 by ffmpeg. Gemini's speech output is not seeded: a re-run gives different clips, so the committed files are the record. A clip that exists is kept unless `--force`.
- **Replaces Chatterbox.** `scripts/meditation-voice/generate.py` (Chatterbox, with the faster-whisper check) made the clips before issue #381. It stays in the repository for reference; its tests of the line reader are the ones `gemini.py` reuses.
- **Checked.** `gemini.py` does not transcribe its clips back. Its check is the owner's listening: each language's clips are played through the game's voice switch before they are committed. Tests: `python -m unittest discover -s scripts/meditation-voice -p "test_*.py"` (the line reader gives the same keys as `generate.py`; `--check` and the missing-key stop make no API call).
- **Clip state.** Until the clips are regenerated with Gemini, the committed clips in `public/audio/meditation/` are still the Chatterbox ones (3.63 MB in total, 156 files, at 56 kbit/s).
- **Code:** `src/audio/meditation-voice.ts` (the queue, DOM-free, and the HTML player), `src/game/meditation-view.ts` (the calls: a line due is said, the switch, the pause and the stop).

## 7b. The meditations in the ascent (issue #380)

Outside the app, the six meditations also play during the final ascent of Totality, in 40-second blocks after a starry one: each block shows the meditation's background as the sky and speaks one guidance line of each part from its clips (§7a), in order, never two at once, over the song of the climb. The app's Sound switch silences them; its Voice switch does not. Details: [ILLUMINATION.md §3a](../levels/totality/ILLUMINATION.md).

## 8. Settings inside the app

Three switches, on the Home screen and on the session bar, remembered between visits. Each says its state in words ("Voice: on") and with a small lamp before them, a filled dot when the thing named is on and an empty ring when it is off, so the state never rests on colour (docs/art/DECISIONS.md §10.8):

- **Sound** on or off.
- **Voice** on or off: the spoken guidance (§7a). On at first.
- **Calm visuals** (reduced motion). On: no particles, no drifting or zooming of the scene, no parallax; the background is a still gradient and the breath shape fades instead of moving. The timer, the part, the instruction and the breath cue stay exactly as they are. It starts on when the system asks for reduced motion.

## 9. Controls

One context, `meditation`. Every action on the three devices:

| Action | What it does | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|---|
| `navigate` | Moves the selection between the choices on screen | Arrow keys; the mouse hovers | D-pad | Tap the choice |
| `confirm` | Chooses: the reward, the meditation (this begins), Pause or Resume, Add time, Stay, Receive, Sit again, Choose another | Enter, or a click | A | Tap |
| `skip` | Next part, in a session | N | RB | The Next button on the bar |
| `mute` | Sound on or off | M | X | The Sound button |
| `calm` | Calm visuals on or off | C | Y | The Calm button |
| `voice` | Spoken guidance on or off (§7a) | V | LB | The Voice button |
| `back` | One screen back; on Home, not now; in a session, the leave sheet; on the leave sheet, stay | Esc | B | The ✕ or the Leave button |

- Pause is the selected choice of the session bar, so `confirm` pauses and resumes.
- No press does two things: the press that opens the app or closes it is swallowed until released.
- The bar hides after six seconds without input in a session; any input brings it back, and the first tap on a hidden bar only shows it.
- References: Minecraft (Esc or B closes a screen, the d-pad moves between slots), Noita (menus pause, A accepts), The Binding of Isaac (one button per thing, B goes back).

## 10. Performance

- Measured in the browser (2026-11-10, desktop, 1024 × 768): one frame of the app (clock, words and scene) takes 0.2 to 0.35 ms of script for every meditation. A phone was not measured.
- On a short screen (under 460 px high, a phone on its side) each scene draws its centre of attention smaller and higher, so the words never cover it.
- The scene is a 2D canvas drawn at no more than 1.5 device pixels per CSS pixel and no more than 1280 px wide.
- Particles are capped at 160, and at 70 on a small screen (shorter side under 500 px). Calm visuals draw none.
- While the app covers the screen, the world underneath is not drawn.
- The screen is asked to stay awake during a session where the browser allows it.

## 11. Safety

1. Optional from the first screen; the quick reward never requires the meditation.
2. Every posture has an alternative in the words themselves: sit or lie down, eyes closed or resting on the screen, a hand on the chest only if comfortable.
3. Breath holds appear in one meditation only (Box Breathing) and are short; its text says to breathe normally whenever a hold is not comfortable.
4. No judgement, no streaks, no scores, no reminder that the player left early.
5. No therapy claims; no word about the player's life, past or feelings. The gesture for the day (§3c) offers something to do and supposes nothing about the player.
6. Nothing is recorded but the two switches. No camera, no microphone.
7. This replaces safety rule 8 of [REQUESTS.md](../../not-built/presences/REQUESTS.md) ("no request asks for longer than the idle window") for the Boundary only, by the owner's decision.

## 12. Test plan

| Rule | Test |
|---|---|
| Each sitting uses a seeded, inclusive whole-second duration from 20 through 40, and the timer reads zero only at the end | `tests/meditation.test.ts`, `tests/meditation-app.test.ts` |
| One seeded guidance line appears per part for at most six seconds, followed by quiet | `tests/meditation.test.ts`, `tests/meditation-app.test.ts` |
| The parts fill the length exactly; shares add to 100%; a part holds a whole number of breaths | `tests/meditation.test.ts` |
| Next part never shortens the sitting, and cannot skip the last part | `tests/meditation.test.ts` |
| The secret sittings: closed with five of six meditation achievements or none, open with all six or the hour; nothing names them while closed; each fills its length; Mula bandha holds 20 to 30 s; the Sufi circle is 40 s, 20 s each way; the Breath of fire is 20 to 30 s of alternating in and out; no Add time, and Next part never lengthens a hold; their words in both languages, with the safety line; their own palette; the collective Kundalini Yoga award; the arrows reach every card around the six | `tests/secret-meditations.test.ts` |
| The clock stops while paused and on the leave sheet | `tests/meditation-app.test.ts` |
| A hidden tab does not count: the clock moves at most 250 ms per frame | `tests/meditation-clock.test.ts` |
| Leaving early gives the quick reward and never the better one; completing gives the better one | `tests/meditation-app.test.ts` |
| Not now gives nothing, keeps the chest locked and lets the Boundary ask again | `tests/meditation-app.test.ts` |
| The reward is granted once only | `tests/meditation-app.test.ts` |
| At least six meditations; each has a palette, five parts, a scene effect per part, a music entry and a sound entry, and no two share a scene or a palette | `tests/meditation.test.ts` |
| Every word of every meditation exists in English and Spanish | `tests/i18n.test.ts`, `tests/meditation.test.ts` |
| Every action of the context is mapped on keyboard, gamepad and touch, with no shared input | `tests/controls.test.ts` |
| Each input type drives the app end to end (start, next, pause, mute, leave, choose reward) | `tests/meditation-app.test.ts` |
| Calm visuals removes particles and scene motion and keeps the timer and the instruction | `tests/meditation-app.test.ts` |
| Particle caps hold | `tests/meditation-app.test.ts` |
| A finished sitting earns the better reward once, however many follow; leaving after it keeps it and gives no quick reward | `tests/meditation-sessions.test.ts` |
| Add time lengthens a sitting by 30 seconds, 1 minute, 5 minutes, then 10 minutes, stops at one hour exactly, keeps the part in course and the bounds ascending; a visit's finished sittings add up | `tests/meditation-sessions.test.ts` |
| Sit again starts a fresh sitting of the same meditation; Choose another keeps the visit; a reload begins a new one; pause keeps the clock and the added time | `tests/meditation-sessions.test.ts` |
| Each meditation has its gestures in both languages; one holds all day, the next day brings another, and so does sitting again; the end screen shows it | `tests/meditation-gesture.test.ts` |
| Narration never overlaps, plays in order, keeps only the newest waiting line, holds while paused, stops on stop, and skips a missing clip | `tests/meditation-voice.test.ts` |
| Every guidance line has its words in both languages and, once generated, a clip in each language; no breath clip | `tests/meditation-voice.test.ts` |
| In the browser: every meditation, every part, the Home, Library, Session, Leave and End screens, at desktop and phone widths, in both languages | by hand, recorded in the pull request and in [the art ledger](../../../art/DECISIONS.md) §10.8 |

## Not verified yet

- **The voice clips, by ear.** The 156 clips (78 lines in each language) were made on a GPU with Chatterbox and checked by machine only: a transcription round trip (mean word match 0.99, none over 6 seconds). Nobody has listened to them. The owner listens to both languages before they are final; a clip that sounds wrong is regenerated with `--force` or `--recheck` after a change to its line.
- **Add time, sit again and one reward per visit** are tested in the rules and reviewed in the browser by the clock, not yet by playing a whole visit in real time.

- **By ear.** The music and the cues were built to the rules of §7 and never heard by a person: the browser used for the review has no sound. The owner listens before this is final.
- **On a real phone and a real gamepad.** Touch was reviewed in emulation (667 × 375 and 812 × 375); the gamepad through the binding table in the tests.
- **A whole sitting in real time.** Sittings were reviewed with the clock moved by hand to each part; the full 20–40 second range should be played through in a browser.
- **The secret sittings (§3a).** Reviewed in the browser at 1400 × 800 (the triangle, the arrows) and at 812 × 375 (stacked, the library scrolls), with the clock moved by hand into Mula bandha's hold, the Sufi circle's second way and the Breath of fire. Not yet: the gallery gate (greyscale and colour-blind captures), a real phone, a whole sitting in real time, by ear, and their voice clips.
- **The art agent.** The art skill asks for a dedicated art agent for everything visible. This was drawn by the build agent and reviewed against the gate; a pass by the art agent is still owed.

## Open questions

- **The name.** "The Sanctuary" (*El Santuario*) is taken from the Boundary's ring. Owner to confirm.
- **"Tier 1 and 2 meditations."** Read here as: the meditations are the game's tier 1 and tier 2 practices. Owner to confirm.
- **"Almost impossible to leave."** Read here as: it is hard to want to leave, never hard to leave. Leaving takes two presses (Leave, then confirm), and Stay is selected first. Owner to confirm that no stronger friction is wanted.
- **Does length matter?** Every length earns the same band today.
- **Add time.** Read here as the steps of 30 seconds, 1 minute, 5 minutes and 10 minutes, up to one hour in one sitting (owner, 2026-11-19). The owner to confirm the steps once the sittings are played.
- **A reload.** Read here as ending the visit without a reward, since the app is not saved. Owner to confirm, or to ask for the earned reward to be kept across a reload.
- **More meditations.** Radical Acceptance and Sleep Hygiene are tier 2 practices that would fit.
