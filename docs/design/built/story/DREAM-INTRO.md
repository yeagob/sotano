# The dream's opening cinematic

Up: [built story](README.md) · Issues [#1285](https://github.com/yeagob/sotano/issues/1285), [#1284](https://github.com/yeagob/sotano/issues/1284)

Built (#1285). The owner approved the storyboard, the timing, the mother's voice and the cut of the song on 2026-12-27, then ruled the same day that it plays on every page load, just before the menu, never on New Game, and that the answer is very soft, whispered and half asleep.

## 1. The brief

First person, lying in a bed, looking up. A maternal voice says "Good night". A child answers "Good night" in a very soft, half-asleep whisper. Two blinks, the eyes close, and the dream begins. The original song plays under it. It is short and intimate, has voices and subtitles in every shipped language, appears each time the page loads, just before the menu, and any key, controller button or touch skips it at once. It never interferes with Continue or the saves.

## 2. The storyboard

The picture lasts 16.67 s, ten bars of "Requiem CADE" (144 BPM, 1.667 s a bar). The song's cut ends at 20 s, already under the menu.

| Time (s) | Picture | Voice and subtitle |
|---|---|---|
| 0.15 to 1.67 | The eyes open on a dark wooden ceiling. A window with stars on the left, a night light on a shelf on the right, a door ajar at the foot of the bed with warm light behind it | |
| 1.67 to 3.33 | Stillness. The view rises and falls with the breath | |
| 3.33 | The same view | Mother: "Buenas noches." / "Good night." |
| 5.00 to 6.67 | The door closes slowly. The room is left with the night light alone | |
| 7.05 | The same view | Child: "Buenas noches." / "Good night." |
| 7.60 to 9.60 | The head sinks towards the night light | |
| 8.50 to 9.45 | First blink, quick | |
| 10.00 to 11.55 | Second blink, slower. The eyes open only half way | |
| 11.67 to 12.60 | The eyes close. The flame stays in the dark | |
| 12.60 to 13.33 | Only the flame, drifting to its place in the dream | |
| 13.33 | The song's hit. The flame flares | |
| 13.33 to 16.00 | The start room, the menu's backdrop, appears round the flame | |
| 16.67 | The menu appears | |

The flame fades out between 15.90 and 16.67 s. The guide of #1286, which it would become, is not in the game.

No mother, child or other body is shown.

## 3. The song

The breakdown and the hit of "Requiem CADE" (#1288): it starts almost silent, so the voices are clear, and its strongest hit falls at 13.33 s, when the dream begins. The song dips under each voice. At the end of the picture its last 3.3 s play on under the menu.

## 4. When it plays

Every time the page loads, before the menu. Never on New Game, Continue, a new run, a pause or a change of place.

Browsers may block sound until the player presses something. The game tries first:

- If the browser allows sound, the eyes open by themselves.
- If not, the screen stays dark, as with closed eyes, with one line: "Press any key or button" ("Tap to begin" on touch). That press opens the eyes, with sound. The next one skips.
- If the sound does not come within 2 s of the press, the picture plays without it.

The sandbox, a sky debug start and the Ego scratch have none. An automated browser (`navigator.webdriver`) has none either, so captures reach the menu; `?dream` turns it on there. A release's news opens after it.

## 5. Skipping and safety

- Any key, mouse button, controller button or touch ends it in the same frame. The press that skips does nothing else, even if it is held: the menu does not take it.
- A small line says how to skip, in the words of the device in use, for the first 3 s.
- The cinematic reads the game and writes nothing. The saved run, Continue and the run behind the menu are as they were.
- If a voice or the song is not loaded, the picture plays without it. If the world is not built when the eyes close, the dark holds for up to 6 s.
- The voices follow the effects volume and mute, and the song follows the music's. The subtitles always show.
- With reduced motion there is no breathing, head movement or flare. The blinks become two slow fades.

## 6. The voices

Made offline with Gemini, as the Sanctuary's are, one clip per line and language. The mother is Sulafat. The child's whisper is Laomedeia in Spanish and Zephyr in English, raised in pitch by 15 % and about 6 to 8 dB under the mother.

## 7. Code

`src/content/dream-intro.ts` (the timing), `src/game/dream-intro.ts` (the overlay and its subtitles), `src/render/dream-bedroom.ts` (the bedroom, the eyelids and the flame), `src/audio/dream-audio.ts` (the song and the voices), `Game.dreamFrame` (when it plays and ends). Files: `public/audio/intro/`. Tests: `tests/dream-intro.test.ts`.
