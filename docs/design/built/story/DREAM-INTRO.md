# The dream's opening cinematic

Up: [built story](README.md) · Issues [#1285](https://github.com/yeagob/sotano/issues/1285), [#1284](https://github.com/yeagob/sotano/issues/1284)

Built (#1285). The owner approved the storyboard, the timing, the voices, the entry points and the cut of the song on 2026-12-27.

## 1. The brief

First person, lying in a bed, looking up. A maternal voice says "Good night". A child's voice of no discernible gender answers "Good night". Two blinks, the eyes close, and the dream begins. The original song plays under it. It is short and intimate, has voices and subtitles in every shipped language, appears on entering the game and on starting a run, and any key, controller button or touch skips it at once. It never interferes with Continue or the saves.

## 2. The storyboard

The picture lasts 16.67 s, ten bars of "Requiem CADE" (144 BPM, 1.667 s a bar). The song's cut ends at 20 s, already under play.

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
| 13.33 to 16.00 | The start room appears round the flame | |
| 16.67 | The player has control | |

The flame fades out between 15.90 and 16.67 s. The guide of #1286, which it would become, is not in the game.

No mother, child or other body is shown.

## 3. The song

The breakdown and the hit of "Requiem CADE" (#1288): it starts almost silent, so the voices are clear, and its strongest hit falls at 13.33 s, when the dream begins. The song dips under each voice. At the end of the picture its last 3.3 s play on under the first steps, and the zone's music follows.

## 4. When it plays

| Moment | What plays |
|---|---|
| New Game, from the title | The whole cinematic |
| Continue, the first time after loading the page | The whole cinematic, then the saved place in place of the start room |
| New run after a death, or from the menu | The whole cinematic: falling asleep again. With the mouse, the pointer is free after a death, so it starts when the player presses play |
| New run of a Rebirth Draught | Never |
| Resuming from pause, changing floor or realm, waking at a checkpoint | Never |

It starts with the press on New Game or Continue, not before the title. Browsers block sound until the player presses something, so a cinematic before the title would be silent. The sandbox has no cinematic.

## 5. Skipping and safety

- Any key, mouse button, controller button or touch ends it in the same frame. The press that skips does nothing else in the game. Esc also skips, and because the browser frees the pointer with it, the pause menu opens.
- A small line says how to skip, in the words of the device in use, for the first 3 s.
- The run is built, or the saved run restored, before the picture starts. The cinematic reads the game and writes nothing. The run's clock does not advance and nothing can hurt the player.
- If a voice or the song is not loaded, the picture plays without it. If the world is not built when the eyes close, the dark holds for up to 6 s.
- The voices follow the effects volume and mute, and the song follows the music's. The subtitles always show.
- With reduced motion there is no breathing, head movement or flare. The blinks become two slow fades.

## 6. The voices

Made offline with Gemini, as the Sanctuary's are, one clip per line and language. The child's Spanish clip is raised in pitch by 15 % to sound younger.

The mother is Sulafat and the child is Zephyr, in both languages.

## 7. Code

`src/content/dream-intro.ts` (the timing), `src/game/dream-intro.ts` (the overlay and its subtitles), `src/render/dream-bedroom.ts` (the bedroom, the eyelids and the flame), `src/audio/dream-audio.ts` (the song and the voices), `Game.dreamFrame` (when it plays and ends). Files: `public/audio/intro/`. Tests: `tests/dream-intro.test.ts`.
