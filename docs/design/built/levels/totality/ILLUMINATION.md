# Unity: the ending of illumination

Up: [Totality](README.md) · how a run ends in the Sun, with the friends the player made rising alongside (issue #351).

The ending of the Sun is Unity (owner, 2026-11-30). Issues #95 and #116 are closed and nothing else is needed for it. The rest of this document is the ending as built.

When the player has won the five guardians of the sky and climbed the whole of Totality, the last checkpoint rises and carries them into the Sun. The friends of the run rise with them. The screen fills with light, four lines are drawn over it to an original celestial bell score, the achievement "Turned to Light" is granted, and the player returns to the Roots.

## 1. The trigger

- **The five animals** are the five guardians of the sky, the deities of its five floors: the panda, the koala, the elephant, the lion and the horse. A guardian counts as passed once it is won (it has turned to the player's side). The code counts exactly these five, one per floor.
- **The whole ascent** is made when the player leaps from the last checkpoint into the Sun, the last of the 108 platforms of Totality, the one before the Sun.
- The rise begins with the leap of faith: the jump from the last checkpoint into the Sun, taken with the five guardians won. Standing on the last checkpoint does not start it. Without the five, the Sun refuses the leap (THRESHOLD.md). The rise begins once per run.
- Without all five guardians, the last checkpoint stays where it is, and a jump into the Sun is refused: the player is set down on the deck, the base of the sky ([THRESHOLD.md](THRESHOLD.md)). Nothing rises.

## 2. The sequence

| Moment | Seconds from the start of the rise | What the player sees and hears |
|---|---|---|
| The rise | 0 to 8 | The last checkpoint, the same solar glass the player stood on, leaves its place and glides up and in. It carries the player: walking and jumping wait, looking and casting do not. It rises 12 blocks above the Sun's centre and ends inside the Sun, 12 blocks from its centre toward where it started (four tenths of its radius). |
| The light | 0 to 8 | The screen whitens in six even steps, one every 1.33 seconds, each easing in over 0.8 seconds, in the light's core colour, until everything is light. The HUD goes under it. |
| Full light | 8 to 9.5 | All light, held for a second and a half. |
| The score rises | 2.5 to 9.5 | A low resonance and an ascending bell motif accompany the actual platform ride, not a cutscene copy of the leap. |
| The epilogue | 9.5, 12.7, 16, 19.1 | One line is drawn in at each moment. The soft celesta/bell melody changes with the words, resolving in a wider final chord. |
| The achievement | 9.5 | "Turned to Light" is granted. Its notice waits for the next run. |
| Return | From 24.0 | The final words stay visible; the player confirms when ready. |

The timings are written once, in `ASCENSION` (`src/sky/totality/ascension.ts`): the rise (8 s, 12 blocks, 0.4 of the radius), the steps (6, each easing in over 0.8 s), and the hold (1.5 s). The text markers live in the separate finale timeline. The sequence runs on its own clock from the moment the rise begins: it never reads the seed, so every run and every seed gives the same timings. After the rise the player stays held inside the Sun; no fall is caught while the ending runs.

## 3. The friends who rise alongside

- **What counts as a friend.** Every being the player turned to their side in this run, by kind: the projections turned by good intentions, the allies the Mender brought back, the creatures, the bosses befriended, and the deities won. A friend that later relapses still counted as made. The count is for the run only, and it is never saved.
- **When they come.** From the first checkpoint of Totality (the sixth platform) on, the friends appear round the player and rise with them.
  - The won deities come first, all at once.
  - Then the first friend of each other kind, one kind every 1.5 seconds: a projection, a mended ally, a creature, a boss.
  - Then more and more as the player climbs, until the space is full: 40 at most, every friend shown once the player is 85 % of the way from the first checkpoint to the last. A fall takes no friend away.
- **How they move.** Each friend has its own place on four rings round the player, from 5 to 10 blocks away, a little above or below. They follow the player smoothly: across at one rate, and up and down each at its own slower rate, so none stays at the player's exact height and they lag behind a jump and catch up after. Each newcomer starts three blocks below its place and rises into it. They face the player and sway slowly. They are seen and never touched: no body, no collision, nothing to hit.
- **How they look.** The deities wear the same model, colours and poses as on their own floors, a fifth brighter and with no inner glow (owner, 2026-12-28, #1318). Beings of Imagination retain their own white, lit from inside. Projections, mended projections and bosses instead display their full crystalline Prisma appearance, joyful face, original motion and motes (owner, 2026-12-30, #1375); the existing roster and schedule do not change. A boss is drawn at half size and a deity at six tenths, so the rings hold them.
- **How they sound.** When the first friend of a kind appears, one of the meditations the player has heard plays its chime: the bells that open each of its parts. A meditation is heard once it has been sat to the end in this run, or its achievement is earned. They play in turn, one per kind. When the player has heard none yet, a soft Sanctuary bell plays instead.

## 3a. The meditations of the ascent (issue #380)

From the same moment the friends begin (the first checkpoint), the sky and the sound run one cycle of 40-second blocks: the starry sky, then the six meditations in the Sanctuary's order (Grounding, Gratitude, Visualization, Box Breathing, Self-Compassion, Listening to the River), and again. The cycle runs on the ascent's own clock (it holds while the game is paused or the player is out of Totality) and never reads the seed, so every run gives the same cycle.

- **The sky.** A meditation's block shows its background as the sky: its three stops (`med.<id>.high` at the zenith, `mid` on the horizon, `deep` below) on a low dome round the eye, drawn behind everything; the fog melts into its horizon and the stars dim to 40 %. The starry block is the strata's own sky. Each block cross-fades from the one before over its first 4 seconds.
- **The sound (#1288).** Requiem CADE plays under the voices in place of the meditation's synthesised music, one block of the song per checkpoint ([music rules](../../feel/music/RULES.md#requiem-cade-1288)). A block's reflections are spoken as game audio, no text: one guidance line of each part, in the parts' order (the first loop the first lines, the next loop the next ones), the first due 5 s into the block and each next one 6 s later, never sooner than 1.5 s after the one before ended, none begun after 31 s. The music is lowered while a line is spoken.
- **The friends' chimes** (§3) still play as friends appear, a quieter layer on top (0.45 of the app's level, against 0.85 of the music bus for the song and 0.6 while a line is spoken).
- **Muted.** With the Sanctuary's sound off, the blocks and the friends' chimes are silent; the sky still turns. The Sanctuary's voice switch does not apply here: the ascent speaks.
- **The end.** When the rise into the Sun begins, no new block or line begins, the backgrounds clear over 4 s. The song and companion chimes quiet down; the song has a 1.9 s release. The current reflection can finish naturally in the first 1.65 s; any remaining voice fades over 0.5 s. The first new bell enters at 2.5 s, after this sound handoff.

Code: `src/game/ascent-blocks.ts` (the cycle, timings in `ASCENT_BLOCKS`), `src/sky/render/meditation-sky.ts` (the dome), wired in `src/game/game.ts` (`beginAscentBlocks`, `ascentAtmosphere`). Tests: `tests/ascent-blocks.test.ts`. Not yet heard or seen on a device.

## 4. The epilogue

The words are written directly on the final light, without the reusable Presence card or a
backing panel. The small engraved diamond opens, then one flowing serif line is inked in at a
time. The earlier lines remain, allowing the player to read them in their own time. Reduced
motion shows the words on the same marks without the reveal movement.

| Spanish | English |
| --- | --- |
| Llegamos junt@s hasta aquí. | We made it here together. |
| Gracias por recorrer este camino. | Thank you for walking this path. |
| La luz no se queda aquí. | The light doesn’t stay here. |
| Llévala contigo. Compártela y se multiplicará. | Carry it with you. Share it, and it will grow. |

The score at the ascent and the four turns of the epilogue is synthesised by the existing
browser audio context. It plays on the normal music bus, so the existing general/music
levels and mute still apply. Score onsets follow the actual finale clock, even when a slow frame delays the physical lift or text. The browser handles the short decay of each bell; it never schedules the entire progression ahead of the scene or dumps missed notes on resume.
The score and the scene are disposable view/audio state; neither is saved. There is no replay
action and no early skip that can bypass the text or re-award the achievement.

The return button appears after the final line has had time to be read. Keyboard and gamepad
confirm it; mouse and touch have their own 44-pixel button. The translated lines are announced
as they appear. Narrow and landscape devices use the same content, with line wrapping.

On the first authentic awakening, the epilogue leads to a dedicated reward page before waking: the earned achievement and a localized message that the light will accompany the player forever, whatever they do. The ending does not unlock or grant Lucid Dream (#1502). The specific notice is acknowledged there, not replayed in the next run; the other pending notices are unchanged. The Sun and Ego routes still share the ending. A repeat awakening does not show the reward page.

Confirming “Open your eyes” clears the page and writes “Congratulations, you have awakened.” (“Felicidades, has despertado.”) on the light (owner, 2026-12-28).
After 3 seconds, or on another confirm, the run ends and the waking begins.

### The waking (owner, 2026-12-28)

20.4 seconds, on every arrival in the Sun, Platinum included. Any key, button or touch skips it to the menu.

| Seconds | What the player sees |
|---|---|
| 0.5 to 2.6 | The eyes open from the light: the bedroom of the opening, by day, with the shelf where Morpheus was empty |
| 3.5 to 7 | One blink, and a look at the window, with the morning in it |
| 6.4 to 14.8 | The bedroom comes apart block by block, from the ceiling down, and behind it is the cosmos |
| 8.6 to 18.4 | The view rises through the stars toward a light above, until everything is light |
| 18.8 to 20.4 | The light clears into the menu |

With reduced motion the room and the cosmos change places under the light, with no rise.

## 5. The end of the run

Issue #117's provisional ending (the run ends when the player enters the Sun) was never built. This ending replaces it. Once the player acknowledges the epilogue, the run ends: the next run is built behind the waking, and the menu opens over it as on a page load. Nothing starts until the player chooses. The Roots' book page advances at the start of the next run, as it does after any run. On an ordinary completion nothing follows the epilogue inside the Sun.

**The menu, for ever.** Once "Turned to Light" is earned, a light comes in from above on the title: a shaft in the start room, with motes in it, and a glow at the top edge of the title and the pause card. It reads the achievement, so it is there after a reload, in every later run, and for saves that ended the game before it was built. It fades out when play begins.

Code: `src/content/morning.ts` (timing), `src/game/morning.ts` (the scene over the game), `src/render/dream-bedroom.ts` (its day), `src/render/crumble.ts`, `src/render/cosmos.ts`, `src/render/menu-light.ts`, `Game.wakeInBed`, `Game.lightMenu`. Tests: `tests/morning.test.ts`.

## 6. The achievement

"Turned to Light" ("Convertido en luz"), id `sun.illumination`, on the event `illumination`, emitted once per run when the epilogue begins. It is one mastery level. It is never granted in the sandbox or the lab, and nothing in the ending, the friend count or the companions reads or writes the save. Row: [ACHIEVEMENTS](../../progression/ACHIEVEMENTS.md) §1.

**Platinum (#881).** The same true Sun arrival is used whether the player climbed Totality or came through the Ego's ending. Just before the `illumination` event, a genuine run checks that all 99 other active achievement IDs were already earned. Retired entries and the numeric mastery level cannot substitute for them; achievements earned during this arrival only count toward the next arrival. Platinum is granted once, and only then does the player see its extra ending.

Code: the trigger, the ride and the timings in `src/sky/totality/ascension.ts`, wired in `src/sky/sky-realm.ts`, with the rising box in `src/sky/render/rising-platform.ts`. The friend count is `AllyTally` in `src/game/ally-tally.ts`; the Shadow reads the same tally to call the player's friends against them ([Its summons](../../bosses/SHADOW.md#its-summons)). The companions are in `src/game/ascent-companions.ts` and drawn by `src/render/companion-view.ts`. The light is the Fade's light tone (`Hud.lightLevel`). The original score is in src/audio/illumination-score.ts; the timing and typography are in src/sky/totality/finale-timing.ts and src/game/illumination-finale.ts. The run end is still handled in Game. Tests: tests/illumination.test.ts.

### The Platinum coda: Afterlight

The ending view accepts a single optional flag from the award site. The normal ending is unchanged.
With the flag set, the last Unity button reads “Turn the page” instead of returning immediately.
Its second page (#939) is one ink drawing with seven cues. Roots, trunk, branches and
crown grow with four verses at 0, 3.2, 6.4 and 9.6 seconds. The sun appears above
the whole tree at 12.8; light becomes fruit at 16; the last rays and final line
arrive at 20.8. Each line replaces the last; the drawing accumulates. Reduced
motion shows the same stages without tracing. At 26 seconds the reader may return.
The reader can wait as long as they like on either page.

The page turn starts a new presentation clock shared by the verses and the original
D-major bell and air score. The Unity voice fades out, the new cue uses the same
music bus and volume, and no new music assets load. It plays once, never on a
normal completion. The score cursor skips missed notes instead of catching up in
a burst. The eligibility check and the restart remain with the game. Both locales,
keyboard, gamepad, mouse and touch use the same timeline.
