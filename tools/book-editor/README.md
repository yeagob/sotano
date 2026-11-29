# The book editor

A desktop app for editing the Roots' book: the two files `src/content/book/book.en.json` and `book.es.json` (the data is described in [BOOK-DATA](../../docs/design/built/levels/roots/BOOK-DATA.md), the rules in the [`sotano-book`](../../.claude/skills/sotano-book/SKILL.md) skill). It is a tool for the people who write the book. It is not part of the game and is never shipped.

## Start it

```
npm run book:editor
```

The first run installs Electron into `tools/book-editor/node_modules` (about 100 MB, once). The app starts the project's own Vite server on `127.0.0.1` (port 5190 or the next free one) and opens the editor in a window of its own.

Without Electron, `npm run book:editor:web` starts the same server and prints an address to open in a browser.

## What it does

- **Every page, whole.** The left column lists every page: the prologue (tutorial pages), the book, and the remembered panels of the easy layout. The middle shows the page's 22 slots, a row per room with its north and south walls, each carved by the game's own renderer (`carvePanel`, `src/render/tablets.ts`), in English, Spanish or both, for keyboard, gamepad or touch. A slot the page leaves out shows, faded, what the game shows there instead: page 1's panel, the remembered panel or an empty slab. On a book page the room the slot is shown in is named ("on the wall of Gift", `BOOK_SLOT_MAP`).
- **Edit a panel.** Click a slot. The inspector on the right gives its layout (lesson, plate, prose, quote, image, title, or empty), its facts once for both files (image, key cap, author, work, publisher, year, original language), and its words in two columns, English and Spanish, each with its budget counted the way the validator counts it (a `{placeholder}` at its longest label). Under them, both languages are carved large, and anything that does not fit is named.
- **Both files change together.** Every change is made to both files, so they keep the same pages, slots, layouts and facts. Panel ids are always their position (`3-pit-s`): moving, adding or deleting a page renumbers them.
- **Pages.** "+ Page" adds a tutorial page or a book page, before or after the page shown. A tutorial page stays inside the prologue (after page 1, before the first book page) and, from page 3 on, starts with a pending prose panel in each of its 22 slots (tutorial pages from 3 on fill every slot); it moves every book page one on, so the code must follow (FIRST_BOOK_PAGE, the first-page achievement, the tests, TUTORIAL-PAGES: `sotano-book` §10), which the dialog says. A book page may be blank. Duplicate, move up or down, delete; change a page's id, kind and blank flag. Drag a panel onto another slot to swap them; copy a panel and paste it on any page.
- **Translate.** The arrows between the two columns translate one field; "Translate panel" does a whole panel; "Translate page…" does a page or the whole book, only the fields not translated yet or every field. Translation is a draft: read it. It uses Gemini through the local server, never from the page.
- **Checks.** The validator (`validateBook`) runs on every change; the problem count in the top bar opens the list, and a click goes to the slot. "Check whole book" carves every panel in both languages and on every device it depends on, and lists what overflows or has no image. "Gallery ↗" opens the game's own `?gallery=book` for the page (it reads the saved files).
- **Save.** `Ctrl+S` writes both files in their own layout (a panel per line), so a save changes only the lines of the panels that changed. It asks before saving a book that does not validate (the game refuses to start with one). If the files change on disk (a pull), the editor reloads them, or asks when there are unsaved changes. Closing with unsaved changes asks too.
- **Publish.** "Publish ⇪" (`Ctrl+Shift+P`) sends the saved book to `develop` the GitFlow way, without committing anything in the checkout the editor runs in: it takes the two book files' changes against the checkout's last commit, applies them on a new `feature/book-edit-<time>` branch from the latest `origin/develop` (in a temporary worktree), adds the changelog line the book rule allows (only "The tutorial was changed.", "The book was changed." or "The book was extended."), runs the book tests, pushes, and opens a pull request into `develop` whose body lists the panel ids. The same dialog shows the pull request's CI and merges it into `develop` ("Merge into develop" once CI passes, or "Merge when CI passes"). It needs `git` and the GitHub CLI (`gh`, signed in). Changes to code (a new tutorial page's FIRST_BOOK_PAGE, achievements) are not the editor's: they go in a branch of their own.
- **Undo.** `Ctrl+Alt+Z` / `Ctrl+Alt+Y` (or the arrows in the top bar) undo and redo every change, translations included, until the window closes. Inside a text field `Ctrl+Z` is the field's own undo.
- **Keys.** `Alt+←` / `Alt+→` (or `PageUp` / `PageDown`) turn the page. Double-click a panel to start typing.

## The Gemini key

The ⚙ button opens the settings: the Gemini API key and the model (default `gemini-3.5-flash-lite`; any Gemini model id works). The key is kept on this computer only, in `%APPDATA%\roots-book-editor\settings.json`, never in the repository, and the page never sees it. A `GEMINI_API_KEY` environment variable works too. The translation prompt carries the owner's writing rules: native Spanish, the same facts and numbers, `{placeholders}` kept, good and bad, a bomb is a bomb, within the budget.

## What it does not do

It does not check facts against the code, capture images or record quotation sources: those steps of `sotano-book` stay with the writer. The changelog rule still holds: a change to the book is listed only as "The book was changed" or "extended".

## Files

| File | What |
|---|---|
| `main.cjs` | The Electron window, its menu and the close guard |
| `server.mjs` | The project's Vite server plus the `/__book/` API: read and write the files, settings, translation, publishing |
| `publish.mjs` | Publishing: the branch, the changelog line, the book tests, the push, the pull request and the merge (tested in `tests/book-editor-publish.test.ts`) |
| `index.html`, `src/editor.ts`, `src/editor.css` | The editor page |
| `src/model.ts` | Every change to the two files, pure (tested in `tests/book-editor-model.test.ts`) |
| `src/format.ts` | The files' own layout (tested in `tests/book-editor-format.test.ts`: the shipped files come back byte for byte) |
