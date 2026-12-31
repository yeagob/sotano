# The dream's opening cinematic

Up: [built story](README.md) · Issues [#1285](https://github.com/yeagob/sotano/issues/1285), [#1284](https://github.com/yeagob/sotano/issues/1284)

Built (#1285). The owner approved the storyboard, the timing, the mother's voice and the cut of the song on 2026-12-27, then ruled that it plays on every page load, just before the menu, never on New Game; that there is no second voice; that the light on the wall becomes a being of the imagination that leads a first walk through the home; and that it ends exactly in the menu, with a question.

## 1. The brief

First person, lying in a bed, looking up. A maternal voice says "Good night". Two blinks, the eyes close, and the dream begins. The night light wakes as [Morpheus](../presences/VIGIL.md) and shows the home, up to the way down. The menu then asks where to continue the dream. The original song plays under it. It has voices and subtitles in every shipped language, appears each time the page loads, just before the menu, and any key, controller button or touch skips it once the bedroom door has closed. It never interferes with Continue or the saves.

## 2. The storyboard

The picture lasts about 64 s: 16.7 s in the bed and the crossing, and a walk of 45.6 s that starts at 18.3 s. The song's cut lasts 66 s and ends under the menu.

| Time (s) | Picture | Voice and subtitle |
|---|---|---|
| 0.15 to 1.67 | The eyes open on a dark wooden ceiling. A window with stars on the left, a night light on a shelf on the right, a door ajar at the foot of the bed with warm light behind it | |
| 1.67 to 3.33 | Stillness. The view rises and falls with the breath | |
| 3.33 | The same view | Mother: "Buenas noches." / "Good night." |
| 5.00 to 6.67 | The door closes slowly. The room is left with the night light alone | |
| 7.60 to 9.60 | The head sinks towards the night light | |
| 8.50 to 9.45 | First blink, quick | |
| 10.00 to 11.55 | Second blink, slower. The eyes open only half way | |
| 11.67 to 12.60 | The eyes close. The flame stays in the dark | |
| 12.60 to 13.33 | Only the flame, drifting to its place in the dream | |
| 13.33 | The song's hit. The flame flares | |
| 13.33 to 16.00 | The start room, the menu's backdrop, appears round the flame | |
| 14.90 to 18.10 | Morpheus lands on its stump and wakes, face to face | |
| 18.30 | The guided walk starts: the living room, the meditation room, the ring, the way down | Eight lines of the guide, with at least 0.7 s of silence between them ([texts](DREAM-OF-AWAKENING.md)) |
| 55.30 to 56.80 | The guide fades at the threshold; on an older open threshold it goes down the hole. The view turns back alone | |
| About 64 | The view is back at the start position. The menu appears. The guide comes back once, only after the profile’s first successful toll payment | "¿Y ahora por dónde quieres continuar este sueño?" / "And now, where do you want to continue this dream?" |

The night light of the bedroom is already Morpheus, small on a shelf. The doors are out of the way during the walk, and closed again in play. The question also stays under the menu's title whenever the menu opens. New Game and Continue start without the cinematic. The whole walk shows the home of the first lap, with its chalk and little decoration, whatever the run (owner, 2026-12-28; `Game.dressHome('first')`). The menu gives the home back to the level of the run.

No mother or other body is shown.

## 3. The song

The breakdown and the hit of "Requiem CADE" (#1288): it starts almost silent, so the voice is clear, and its strongest hit falls at 13.33 s, when the dream begins. The song dips under each voice. Under the walk it plays at half its level. Its last seconds play on under the menu.

## 4. When it plays

Every time the page loads, before the menu. Never on New Game, Continue, a new run, a pause or a change of place.

Browsers may block sound until the player presses something. The game tries first:

- If the browser allows sound, the eyes open by themselves.
- If not, the screen stays dark, as with closed eyes, with a button framed by roots, "Comenzar" / "Start" (owner, 2026-12-28), and a speaker under it. The speaker turns the music and the effects on and off, the same two switches as the menu. It is the only other place to press: anywhere else, any key or any controller button opens the eyes, with sound. Presses before the bedroom door closes are ignored for skipping.
- If the sound does not come within 2 s of the press, the picture plays without it.

The sandbox, a sky debug start and the Ego scratch have none. An automated browser (`navigator.webdriver`) has none either, so captures reach the menu; `?dream` turns it on there. A release's news opens after it.

### Once the Ego is transcended (owner, 2026-12-30, #1382)

A player who has finished the game through the Ego starts in the crown ([CROWN-START](../levels/giant-tree/CROWN-START.md)), and the opening changes with it. The bedroom, the mother and the crossing are the same. The dream then opens in the crown of the giant tree: Morpheus lands four blocks ahead, the view swings gently round them, and at the end they rise through the leaves and are gone. There is no walk through the home.

| When | Español | English |
|---|---|---|
| First time | Has despertado. Ya habitas el mundo real. | You have awakened. Now you live in the real world. |
| Every later time | Te doy la bienvenida a la copa. | Welcome to the crown. |
| Always | Has trascendido el Ego, y ahora estás por encima de las raíces. | You have transcended the Ego, and now you stand above the roots. |
| Always | Estás comenzando a ser un árbol. | You are beginning to be a tree. |
| First time | A partir de hoy, tu camino empieza aquí, en la copa. | From today, your way begins here, in the crown. |
| In the menu, always | ¿Y ahora por dónde quieres continuar? | And now, where do you want to continue? |

The first version lasts 24 s after the crossing and the later one 16.8 s. The first one counts as heard only when it reaches its end: a skipped one plays again on the next load (`crownWelcomed`, [SAVE](../progression/SAVE.md)). The song fades out within 7 s of the menu, since this opening ends long before it does. With reduced motion the view holds still. Code: `src/game/crown-welcome.ts`; tests: `tests/crown-welcome.test.ts`.

## 5. Skipping and safety

- From the closed-door frame (6.67 s), any key, mouse button, controller button or touch ends it in the same frame. Earlier presses cannot skip. The press that skips does nothing else, even if it is held: the menu does not take it.
- A small line says how to skip, in the words of the device in use, only once the door is shut, until the cinematic ends.
- The screen does not dim or lock while it is open (`src/game/screen-awake.ts`, the browser's Screen Wake Lock). A browser without it, or a phone in battery saver that refuses it, dims as usual.
- The cinematic reads the game and writes nothing. The saved run, Continue and the run behind the menu are as they were.
- If a voice or the song is not loaded, the picture plays without it. If the world is not built when the eyes close, the dark holds for up to 6 s.
- The voices follow the effects volume and mute, and the song follows the music's. The subtitles always show.
- With reduced motion there is no breathing, head movement or flare. The blinks become two slow fades, and the walk is eight still views.

## 6. The voices

Made offline with Gemini, as the Sanctuary's are, one clip per line and language. The mother is Sulafat. Morpheus is Achernar, nine lines.

## 7. Code

`src/content/dream-intro.ts` (the timing), `src/game/dream-intro.ts` (the overlay and its subtitles), `src/game/dream-gate.ts` and `src/render/root-frame.ts` (the start button and its frame), `src/render/dream-bedroom.ts` (the bedroom, the eyelids and the flame), `src/audio/dream-audio.ts` (the song and the voices), `src/game/vigil-lap.ts` (`HOME_WALK`, the walk), `Game.dreamFrame` (when it plays and ends). Files: `public/audio/intro/`. Tests: `tests/dream-intro.test.ts`.
