# The editor (book and practices)

A desktop app for editing the game's words and numbers, in two modes (the "Book | Practices" switch at the top left, or `Ctrl+1` / `Ctrl+2`):

- **Book**: the Roots' book, the two files `src/content/book/book.en.json` and `book.es.json` (the data is described in [BOOK-DATA](../../docs/design/built/levels/roots/BOOK-DATA.md), the rules in the [`sotano-book`](../../.claude/skills/sotano-book/SKILL.md) skill).
- **Practices**: every practice of the catalogue, its words in English and Spanish and the numbers of its stat modifiers, with its card and its pause-menu detail drawn as the game draws them (the rules in the [`sotano-items`](../../.claude/skills/sotano-items/SKILL.md) skill).

It is a tool for the people who write and balance the game. It is not part of the game and is never shipped. Both modes save, translate and publish the same way.

## Start it

```
npm run book:editor
```

The first run installs Electron into `tools/book-editor/node_modules` (about 100 MB, once). The app starts the project's own Vite server on `127.0.0.1` (port 5190 or the next free one) and opens the editor in a window of its own.

Without Electron, `npm run book:editor:web` starts the same server and prints an address to open in a browser.

## The book mode

- **Every page, whole.** The left column lists every page: the prologue (tutorial pages), the book, and the remembered panels of the easy layout. The middle shows the page's 22 slots, a row per room with its north and south walls, each carved by the game's own renderer (`carvePanel`, `src/render/tablets.ts`), in English, Spanish or both, for keyboard, gamepad or touch. A slot the page leaves out shows, faded, what the game shows there instead: page 1's panel, the remembered panel or an empty slab. Literary pages are the compact spreads themselves, not a second preview. Their rows are in the physical reading order and each north or south wall is edited in place. The normal page list and Previous/Next use those authored spreads. Add `?page=9&lang=es` to the editor address to open the first regular literary spread directly.
- **Practice, potion and achievement guides.** After the tutorial come the practices, the two potion spreads, the five achievement spreads, then the book title. The guides use the same page list, navigation and grid. Click a wall panel to see both languages. These cards are read-only here: the catalogues and recipe data are the source. They are never written into the authored book files or counted in the old page numbers.

- **Edit a panel.** Click a slot. The inspector on the right gives its layout (lesson, plate, prose, quote, image, title, or empty), its facts once for both files (image, key cap, author, work, publisher, year, original language), and its words in two columns, English and Spanish, each with its budget counted the way the validator counts it (a `{placeholder}` at its longest label). Under them, both languages are carved large, and anything that does not fit is named.
- **Both files change together.** Every change is made to both files, so they keep the same pages, slots, layouts and facts. Panel ids are always their position (`3-pit-s`): moving, adding or deleting a page renumbers them.
- **Pages.** "+ Page" adds a tutorial page or a book page, before or after the page shown. A tutorial page stays inside the prologue (after page 1, before the first book page) and, from page 3 on, starts with a pending prose panel in each of its 22 slots (tutorial pages from 3 on fill every slot); it moves every book page one on, so the code must follow (FIRST_BOOK_PAGE, the first-page achievement, the tests, TUTORIAL-PAGES: `sotano-book` §10), which the dialog says. A book page may be blank. Duplicate, move up or down, delete; change a page's id, kind and blank flag. Structural literary changes should also update the legacy save and Elder-coordinate metadata, explained in BOOK-DATA. Drag a panel onto another slot to swap them; copy a panel and paste it on any page.
- **Translate.** The arrows between the two columns translate one field; "Translate panel" does a whole panel; "Translate page…" does a page or the whole book, only the fields not translated yet or every field. Translation is a draft: read it. It uses Gemini through the local server, never from the page.
- **Checks.** The validator (`validateBook`) runs on every change; the problem count in the top bar opens the list, and a click goes to the slot. "Check whole book" carves every panel in both languages and on every device it depends on, and lists what overflows or has no image. "Gallery ↗" opens the game's own `?gallery=book` for the page (it reads the saved files).
- **Save.** `Ctrl+S` writes both files in their own layout (a panel per line), so a save changes only the lines of the panels that changed. It asks before saving a book that does not validate (the game refuses to start with one). If the files change on disk (a pull), the editor reloads them, or asks when there are unsaved changes. Closing with unsaved changes asks too.
- **Publish.** "Publish ⇪" (`Ctrl+Shift+P`) sends the saved book to `develop` the GitFlow way, without committing anything in the checkout the editor runs in: it takes the two book files' changes against the checkout's last commit, applies them on a new `feature/book-edit-<time>` branch from the latest `origin/develop` (in a temporary worktree), adds the changelog line the book rule allows (only "The tutorial was changed.", "The book was changed." or "The book was extended."), runs the book tests, pushes, and opens a pull request into `develop` whose body lists the panel ids. The same dialog shows the pull request's CI and merges it into `develop` ("Merge into develop" once CI passes, or "Merge when CI passes"). It needs `git` and the GitHub CLI (`gh`, signed in). Changes to code (a new tutorial page's FIRST_BOOK_PAGE, achievements) are not the editor's: they go in a branch of their own.
- **Undo.** `Ctrl+Alt+Z` / `Ctrl+Alt+Y` (or the arrows in the top bar) undo and redo every change, translations included, until the window closes. Inside a text field `Ctrl+Z` is the field's own undo.
- **Keys.** `Alt+←` / `Alt+→` (or `PageUp` / `PageDown`) turn the page. Double-click a panel to start typing.

## The practices mode

- **Every practice.** The left column lists the practices of the catalogue (`ITEMS`), with their Spanish name under the English one, filtered by path (the seven chakras, by glyph) or by any word. A file that is not in the catalogue is named at the foot and not shown. `↑` / `↓` go to the previous or next practice.
- **Its words, in both languages.** Name, meaning (`description`), effect, optional credit (`inspiredBy`), the teaching's phrase and how to live it (`teach.<id>.quote`, `teach.<id>.lesson`), and the messages it shows while held, side by side, English and Spanish, each with an arrow to translate it (or the whole practice). English lives in the practice's own file and in `en.ts`, Spanish in `es.ts`; a field that changed is outlined in gold, a missing required one in red; credit is optional.
- **Its two places, as the player sees them.** On the right, the card that opens when the practice is taken (the item banner) and its detail in the inventory of the pause menu, in English, Spanish or both, for keyboard, gamepad or touch. They are the game's own markup (`src/game/practice-card.ts`, which the HUD uses too) inside the game's own stylesheet (read from `index.html`) and palette, so what they show is what the game shows, edited numbers included (the card lists every stat the practice moves from the base sheet).
- **Its numbers.** The stat modifiers (`stats`), the ones of each copy (`copyStats`) and of each stack (`stack`), when they are written as plain literals: stat, layer (add, multiply, set) and value, with the stat's base and what it becomes, flagged when the limits clamp it. Modifiers can be added and removed. When a value moves, the page says where the old number is still written: in the effect or meaning texts of either language ("Replace it" rewrites it, with the Spanish decimal comma), or in the code (a hook or its message, by line), which the page cannot change.
- **The balance table.** Every practice in one table: path, quality, modifiers, hooks and pools, sortable; "Compare one stat" keeps the practices that move that stat and shows what each makes of it.
- **The path.** Every practice is on exactly one of the seven paths, the chakras from the Root to the Crown (`src/content/chakras.ts`). The Path menu moves it to another; a save rewrites only its chakra tag, wherever it is in its `tags` (#362). **Body** checkboxes assign physical, mental, emotional, or will bodies independently; select several or none. Other tags are preserved, and classification changes appear in the publish summary.
- **Read only here**: the quality and the pools (they decide what every seed puts on its pedestals, `sotano-items` rule 19), and the hooks (the behaviour in the code, listed by event and id).
- **Checks.** The game's own validator (`validateItem`) and the editor's checks (every word in both languages, the teaching, the messages) run on every change; the count in the top bar opens the list.
- **Save.** `Ctrl+S` writes only the literals that changed, in the practice's file, `en.ts` and `es.ts` (the parser gives each literal's place, `practices-data.mjs`), so a diff shows exactly the words and numbers that moved and never touches the code around them. A file that would no longer parse is never written.
- **Publish.** Like the book's: a new `feature/practice-edit-<time>` branch from the latest `origin/develop`, with a changelog line the page proposes and the owner may rewrite ("Practices rebalanced: …" or "Practice texts improved: …"), then the typecheck and every test (some tests pin a practice's numbers: a few minutes), then the push, the pull request (its body lists every practice and what moved) and, from the same dialog, the merge into `develop`.

## The Gemini key

The ⚙ button opens the settings: the Gemini API key and the model (default `gemini-3.5-flash-lite`; any Gemini model id works). The key is kept on this computer only, in `%APPDATA%\roots-book-editor\settings.json`, never in the repository, and the page never sees it. A `GEMINI_API_KEY` environment variable works too. The translation prompt carries the owner's writing rules: native Spanish, the same facts and numbers, `{placeholders}` kept, good and bad, a bomb is a bomb, within the budget.

## What it does not do

It does not check facts against the code, capture images or record quotation sources: those steps of `sotano-book` stay with the writer. The changelog rule still holds: a change to the book is listed only as "The book was changed" or "extended".

## Files

| File | What |
|---|---|
| `main.cjs` | The Electron window, its menu and the close guard |
| `server.mjs` | The project's Vite server plus the `/__book/` and `/__practices/` API: read and write the files, settings, translation, publishing |
| `publish.mjs` | Publishing, for both modes: the branch, the changelog line, the checks, the push, the pull request and the merge (tested in `tests/book-editor-publish.test.ts` and `tests/practices-editor.test.ts`) |
| `practices-data.mjs` | The practices read from their files and catalogs, and written back literal by literal (tested in `tests/practices-editor.test.ts`) |
| `index.html`, `src/editor.ts`, `src/editor.css` | The book page |
| `practices.html`, `src/practices.ts`, `src/practices.css` | The practices page |
| `src/model.ts` | Every change to the two files, pure (tested in `tests/book-editor-model.test.ts`) |
| `src/format.ts` | The files' own layout (tested in `tests/book-editor-format.test.ts`: the shipped files come back byte for byte) |
