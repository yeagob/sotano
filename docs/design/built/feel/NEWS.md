# The news panel

Up: [Feel](README.md) · Status: built (issue #1188), switched off for every version. How to write and publish an item: the [`sotano-news` skill](../../../../.claude/skills/sotano-news/SKILL.md).

A window over the menu that announces a release: a banner, a title, a subtitle, a date and a text that scrolls. It announces the big news grouped by theme; the detail stays in the [changelog](../../../../CHANGELOG.md).

## 1. When it shows

- **A switch per version.** `NEWS_FOR` in `src/content/news/index.ts` maps a release number to the id of the item it shows. A version that is not there shows nothing, and nothing is read or stored.
- **On reaching the menu**, once for each time the game is loaded. Never in the sandbox, the lab, the gallery or a `?sky` start.
- **Don't show this again.** Ticked, and then closed by any of its ways out, the item's id is kept in the browser and the item never opens again there. Without the tick it opens at the next load. Another item has another id, so it opens.
- **Preview.** On a development build or a Vercel preview, `?news=<id>` opens an item with the switch off. It ignores and writes no memory.

## 2. Closing and moving

| Device | Close | Scroll | The box |
|---|---|---|---|
| Keyboard and mouse | Esc, Close, or a click outside | wheel, arrows, W and S | click, or Tab (or left and right) and Space |
| Gamepad | B, or A on Close | left stick, d-pad up and down | d-pad left and right, then A |
| Touch | Close, or a tap outside | drag | tap |

The window has one close button, Close in the footer, and a click or tap outside it.

A press that begins inside the card and ends outside does not close it. Closing never starts play: the focus goes back to the menu's first action.

## 3. The text

One Markdown file for each language, read by `src/game/news-markdown.ts`: headings, paragraphs, nested lists, quotes, rules, bold, italics, strikethrough, code, links, images and coloured text. Raw HTML shows as text. The panel's background is always `ink.panel`; a file colours only what lies on it. An image is a file of the game under `public/news/`.

The banner is shown whole, never cropped. If its file is missing, a preview shows a marked frame and a player sees no banner; the tests refuse to switch on an item whose images are missing.

## 4. Code

| File | Role |
|---|---|
| `src/content/news/index.ts` | The switch, the files and their fields |
| `src/content/news/<id>.<lang>.md` | An item in a language |
| `src/game/news-markdown.ts` | Markdown to safe HTML |
| `src/game/news-panel.ts`, `news-panel.css` | Whether it opens, the memory (`the-roots.news`), the window |
| `Hud.openNews`, `Hud.newsOpen` | The one way to open it; the `news` input context |
| `scripts/news-capture.mjs` | The pictures for the owner's preview |

Tests: `tests/news.test.ts`.
