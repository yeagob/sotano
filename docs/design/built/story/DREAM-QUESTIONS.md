# The question at the end of each dream

Up: [built story](README.md) · Issue [#1494](https://github.com/yeagob/sotano/issues/1494)

When a dream ends, the game asks one personal question before the next dream can begin (owner, 2027-01-02). The answer has no right or wrong, gives no advantage and is never commented on. It is kept for the Ego's ending, which is not built yet ([#1495](https://github.com/yeagob/sotano/issues/1495)).

## What the player meets

- The death screen shows who ended the dream, one line of what was lived (minutes, floor, rooms, allies) and the question. The rest of the card, with the button to dream again, comes after the answer or the skip.
- The question comes from the projection or boss that ended the dream: 38 projections and 14 floor bosses have one each. Any other cause, such as lava, asks one of ten general questions.
- A question already asked, answered or not, gives way to a general one. When all have been asked, the one asked longest ago returns.
- At first the answer is written, up to 140 characters, and may be skipped. After three skips in a row, every later question offers four answers and no skip, so the ending always has something to remember.
- A gamepad always gets the four answers, since it has no keyboard. It keeps the skip until the three skips have happened.
- Dying in the Ego's cave asks too. A restart in the middle of a run does not, nor do the sandbox, debug runs or the endings.

## Input

| Device | Write | Choose | Send | Skip |
|---|---|---|---|---|
| Keyboard and mouse | The field takes the focus 1.2 s after the death, once no key is held | Tab and Enter, or a click | Enter or the button | The button |
| Touch | A tap on the field | A tap | The button or the keyboard's done key | The button |
| Gamepad | Not offered | D-pad and A | A | D-pad to the button, and A |

Keys typed in the field never reach the game: holding R writes an r. The press that answers never starts the next dream.

## What is kept

The browser key `the-roots.dream-answers` holds `{ v: 1, choice, entries }`, the newest 80 entries. An entry is the question's id with `text`, with `pick` (0 to 3), or alone when it was skipped. A picked answer is shown in the current language. There is no date, name or run in it.

The answers never leave the device: no AI, no analytics, no request, and they are not part of the exported save. **Clear local history** in Options deletes them.

Rules: [questions](../../../../src/content/dream-questions.ts), [answers](../../../../src/game/dream-answers.ts), [words](../../../../src/i18n/locales/dream-questions.es.ts), [tests](../../../../tests/dream-answers.test.ts), [browser check](../../../../scripts/dream-question-check.mjs).
