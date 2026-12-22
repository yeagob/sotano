---
name: sotano-news
description: The news panel of The Roots - how a news item is written, stored, previewed and switched on for a release. Use it EVERY time the owner asks to publish, write, change or remove a news item or announcement inside the game, every time a release or deployment should (or should not) carry one, and every time the panel, its Markdown or its switch changes. Also use changelog (what is in the release), sotano-i18n (both languages), sotano-art (banner and images), sotano-github (the release) and sotano-docs.
---

# The Roots news skill

A **news item** is a short announcement that opens over the menu of one release. It tells the big news grouped by theme; it is never a detailed changelog. The panel's design is [NEWS.md](../../../docs/design/built/feel/NEWS.md).

**The rule above all: no item is switched on without the owner's yes on its preview.** Write it, leave the switch off, show it, wait.

## 1. Where it lives

| What | Where |
|---|---|
| The text, one file per language | `src/content/news/<id>.en.md`, `src/content/news/<id>.es.md` |
| The switch | `NEWS_FOR` in `src/content/news/index.ts` |
| The banner and images | `public/news/<version>/`, read as `/news/<version>/<file>` |
| What a player dismissed | `the-roots.news` in the browser (`sotano-persistence` §2) |

A new file is found by itself: there is no list to update.

## 2. Write an item

```markdown
---
id: 0.6.0-practices-update
version: 0.6.0
title: The Practices Update
subtitle: Version 0.6.0 · What you practise changes how you play
date: 2026-12-22
banner: /news/0.6.0/banner.webp
bannerAlt: The Roots 0.6.0, the Practices Update
---

The text, in Markdown.
```

- **`id`** is the file name without its language: `<version>-<slug>`. The player's "do not show again" is kept under it, so **never reuse or rename the id of an item that was published**. A new id shows to everyone again.
- **`version`** names the release the item speaks about. It does not switch anything on.
- **`date`** is the day of the release, `YYYY-MM-DD`, the same in both files. Set it when the release date is known.
- **`banner`** and `bannerAlt` are optional. Every other field is required.

**Find the news.** Read the fragments in `docs/changelog.d/` and the changelog sections since the last version players have. A tag may be missing: check `git show origin/main:package.json`. Then:

1. Group by what the player feels (practices, movement, company, progress), three to five groups, one line each. Leave out small fixes.
2. Check every name and claim against the game as it is now (`src/content/items/`, `src/i18n/locales/es.ts`): a fragment may be older than the last rename.
3. Do not spoil: nothing of what the tutorial or the book say, no secret rooms, sittings or practices.
4. Say *good* and *bad* intentions, never positive and negative (STORY).
5. Say plainly what a player can lose, such as a saved run that cannot be continued.
6. Write both languages as originals. Practice names are the ones the game shows in each.

## 3. What the Markdown can do

| Write | Get |
|---|---|
| `## Title`, `### Smaller` | Headings (the panel's own title is above them) |
| `- item`, `1. item`, two more spaces to nest | Lists |
| `**bold**`, `*italics*`, `~~struck~~`, `` `code` `` | Marks |
| `> text`, `---` | A quote, a rule |
| `[text](https://…)` | A link, in a new tab (`https:` and `mailto:` only) |
| `![alt](/news/0.6.0/a.webp "caption")` alone on its line | An image, with an optional caption |
| `[text]{light.gold}` or `[text]{#F2C14E}` | Coloured text |
| two spaces at the end of a line | A line break |

Tables and raw HTML are not supported; HTML shows as text. **The background never changes**: it is `ink.panel`. For colour, prefer a palette token (`src/content/palette.ts`), keep it readable on that dark ground, and remember the reserved ones (`sotano-art` §1: gold is the light, red is life).

## 4. The banner and the images

- The owner gives the banner. Do not draw or invent one. Until it arrives, write the path it will have: a preview shows a marked frame.
- **Ship a WebP, not the original PNG**: at most about 1700 px wide (the panel is 760 px, twice that on a dense screen) and about 200 KB. Keep the original out of the repository.
- The banner is shown whole. About 16:9 or wider fits best; on a phone in landscape a tall one pushes the text down.
- Words inside the picture are not translated. If it has any, tell the owner; each language's file can name its own banner.

## 5. When a deployment carries a news item

1. **Draft** on a `feature/*` branch, both languages, switch off. `npx vitest run tests/news.test.ts`.
2. **Preview.** `npx vite --port 5188 --strictPort`, then `node scripts/news-capture.mjs <id>`: pictures in both languages, desktop and phone. The owner can also open `?news=<id>` on the Vercel preview of the pull request. A preview ignores the switch and stores nothing; it does not work in production.
3. **The owner's yes**, on the pictures, the text, the date and the version number. Ask; a yes to the pull request is not a yes to the news.
4. **Switch it on**, on the `release/<version>` branch (GITFLOW, Releases), beside the version bump:

   ```ts
   export const NEWS_FOR = { '0.6.0': '0.6.0-practices-update' };
   ```

   The key is the number `package.json` will have, without its label. `'0.6.0'` covers `0.6.0`, `0.6.0-beta` and the hotfix `0.6.0-f1`, not `0.6.1`; `'0.6'` covers every `0.6.x`. **If the numbers differ, the panel stays shut and nothing warns you.** Replace the previous entry: one version, one item.
5. **Changelog.** The deployment notes of the release say that it carries news, and which. The item itself needs no fragment of its own when the feature that wrote it has one.
6. **Check the deployed game** in a private window: it opens over the menu; ticked and closed, it stays closed after a reload.
7. **A release with no news** needs nothing: its number is not in `NEWS_FOR`.

To take an item back, empty its entry and deploy. Keep the files: the id stays used.

While an item is on, a Playwright script that plays that version must close the panel first, or write `{"v":1,"dismissed":["<id>"]}` to `the-roots.news` before the page loads.

## 6. Changing the panel

It is one window type (`sotano-popups` §2), opened only by `Hud.openNews`. Its verbs are the `news` context of the action table (`sotano-controls`). `tests/news.test.ts` holds the switch, the memory, the ways out, the Markdown and every file; keep it green and add to it. Update NEWS.md and this skill in the same change.
