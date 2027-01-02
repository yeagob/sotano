# The Roots documentation

Everything about the game, organised in sections. Each section has its own README with an index of what it contains.

| Section | What's in it |
|---|---|
| [Creator's note · Reflexión del creador](CREATOR-NOTE.md) | Santiago's bilingual reflection on intention, friendship, Undertale and meditation |
| [design/](design/README.md) | The game design document, a folder tree in two branches: [built/](design/built/README.md) (what exists) and [not-built/](design/not-built/README.md) (decided or proposed). Pillars, mechanics, story, metaphor, enemies, bosses, levels and practices (items) from the player's side |
| [recipe book](design/built/practices/RECIPE-BOOK.md) | The Recipe Book the Book of Secrets opens: every potion and meal recipe and what each presence takes, read from the game's data |
| [bestiary](design/built/bestiary/README.md) | The illustrated catalogue: a screenshot of every creature, projection, boss, presence and voice, with its kind, where it appears and a link to the document that holds its detail |
| [architecture/](architecture/README.md) | How the code works today: overview, items and synergies, rooms and floors, entities |
| [research/](research/README.md) | Research into how Isaac and Noita are built, the target technical architecture, budgets, IP notes and the roadmap |
| [art/](art/README.md) | Art direction "Vessel Light": the art guide (every visual element, its colours, proportions and rules), the binding decision ledger from the debate, and the presentation |
| [lore/](lore/README.md) | References and lore: the source library (books, traditions, techniques, therapies, games) with naming status, the concept glossary, and the cosmology (as above, so below) |
| [reviews/](reviews/README.md) | Architecture reviews (engineer, architect, mediator): critiques, rulings and what changed |
| [press/](press/README.md) | Spoiler-free press kit: reusable English and Spanish text, factsheets, key art and media |
| [promo/](promo/README.md) | Promotional videos for social networks: one folder and script per feature |
| [Agent skill index](../.claude/skills/README.md) | Choose only the project skills relevant to the task |
| [process/](process/README.md) | How the project is built and released: GitFlow branches, versions, issues, releases and hotfixes |
| [changelog.d/](changelog.d/README.md) | Changelog fragments: one file per pull request, named after its issue, merged into `CHANGELOG.md` at each release |
| [testing/](testing/TEST-BENCH.md) | The test bench of the game ([TEST-BENCH.md](testing/TEST-BENCH.md)) |
| [editor](../tools/book-editor/README.md) | The desktop app for the game's words and numbers (`npm run book:editor`): the Roots' book, every page whole, and the practices, their texts in both languages, their stats and their cards as the player sees them; Gemini translation and publishing to develop |

## Rules for these docs

- **English only**, docs and code comments alike, except for localized public-facing copy in the press kit.
- Every change that adds or changes behaviour updates the matching doc **in the same commit**.
- Every new document is listed in its section README, and every new section in this file and in the root [README](../README.md).
- How to do all of this is written down as project skills: [`sotano-docs`](../.claude/skills/sotano-docs/SKILL.md) (documentation), [`sotano-feature`](../.claude/skills/sotano-feature/SKILL.md) (production quality bar, self-improving feedback log), [`sotano-items`](../.claude/skills/sotano-items/SKILL.md) (safe, compatible items), [`sotano-lore`](../.claude/skills/sotano-lore/SKILL.md) (references, concepts, cosmology), [`sotano-i18n`](../.claude/skills/sotano-i18n/SKILL.md) (localization: every player-facing text in every language), [`sotano-art`](../.claude/skills/sotano-art/SKILL.md) (the art bar: every visual proposal passes the guide and its gate), [`sotano-lighting`](../.claude/skills/sotano-lighting/SKILL.md) (light, fire, glow and holograms; keeps [art/LIGHTING.md](art/LIGHTING.md) current), [`sotano-controls`](../.claude/skills/sotano-controls/SKILL.md) (every action mapped on keyboard and mouse, gamepad and touch), [`sotano-achievements`](../.claude/skills/sotano-achievements/SKILL.md) (achievements and the Roots' mastery level), [`sotano-book`](../.claude/skills/sotano-book/SKILL.md) (the Roots' wall panels: tutorial pages, the hidden book, their images), [`sotano-potions`](../.claude/skills/sotano-potions/SKILL.md) (potions, their two recipes and the two recipe books).
