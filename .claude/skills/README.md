# The Roots skill index

Choose the rows whose triggers match the task. Open only those `SKILL.md` files and the relevant references they point to. Use the [shared workflow](../../docs/process/AGENT-WORKFLOW.md) for rules that apply across tasks.

| When the task touches… | Read |
| --- | --- |
| Any feature, fix, or documentation change | [Docs](sotano-docs/SKILL.md): update the matching source of truth in the same change. |
| Design text, or moving a decision into verified behavior | [Design](sotano-design/SKILL.md): `built` versus `not-built`. |
| Anything the player experiences | [Feature quality](sotano-feature/SKILL.md): production quality and owner's feedback log. |
| Git, branches, pull requests, releases and CI | [GitHub](sotano-github/SKILL.md). |
| GitHub issue triage, delivery or orchestration | [Issues](sotano-issues/SKILL.md). |
| PRs, releases or hotfix notes | [Changelog](changelog/SKILL.md): one fragment, deployment notes, never edit the release changelog from a feature branch. |
| A news item or announcement inside the game, or a release that carries one | [News](sotano-news/SKILL.md): both languages, preview, the owner's yes, then the version switch. |
| Item effects, practice stats, events or synergies | [Items](sotano-items/SKILL.md). |
| Chest types, locks, contents, placement or saved state | [Chests](sotano-chests/SKILL.md). |
| Recipes, potions, timed effects, flask HUD or either recipe book | [Potions](sotano-potions/SKILL.md): two recipes per potion (vegan and beings), two books, the build register. |
| Enemies, patterns, projections and their mechanics | [Projections](sotano-projections/SKILL.md). |
| Exterior fauna, habitats, hostility, shared bars, taming or persistence | [Exterior creatures](sotano-exterior-creatures/SKILL.md). |
| Floors, room templates, vertical layout or zones | [Levels](sotano-levels/SKILL.md). |
| Realms, dimensions, loading or realm lifecycle | [Realms](sotano-realms/SKILL.md): run the round-trip disposal check. |
| The same seed builds a different world, or a release raises `GEN_VERSION` | [Generation](sotano-generation/SKILL.md): reserve the number, and older runs wake at the foot of the giant tree. |
| Save, Continue, export/import, versions or migrations | [Persistence](sotano-persistence/SKILL.md). |
| Achievement criteria, persistence or mastery | [Achievements](sotano-achievements/SKILL.md): use the catalogue and register, not guessed criteria. |
| Naming, metaphors, owner references or story | [Lore](sotano-lore/SKILL.md). |
| Tutorial, hidden book, wall panels or their images | [Book](sotano-book/SKILL.md): keep the change spoiler-free in public notes. |
| Anything visible: art, textures, icons, HUD or particles | [Art](sotano-art/SKILL.md): art guide and decision ledger. |
| Lighting, shadows, emission, glow or performance budget | [Lighting](sotano-lighting/SKILL.md): update [the lighting ledger](../../docs/art/LIGHTING.md) in the same change. |
| Text the player can read | [Localization](sotano-i18n/SKILL.md): English and Spanish. |
| Stat glyphs, units, deltas and numeric combat readouts | [Stats](sotano-stats/SKILL.md). |
| Overlay, popup, toast, banner, card or dialog | [Popups](sotano-popups/SKILL.md): reuse the shared presentation patterns. |
| Input verbs, bindings, touch, mouse or gamepad | [Controls](sotano-controls/SKILL.md). |
| Minimap, full maps, and mapping a new or changed location | [Maps](sotano-map/SKILL.md). |
| Audio effects or an audible new or changed feature | [Sound](sotano-sound/SKILL.md). |
| Scores, cues, music files or zone music | [Music](sotano-music/SKILL.md). |
| Playwright or native browser recording of the game | [Recordings](sotano-recordings/SKILL.md). |
| Captures, trailers and other promotional assets | [Promo](sotano-promo/SKILL.md): prepare assets; publishing has a separate approval boundary. |

When adding, removing or renaming a skill, add, remove or update its row in the same pull request. Keep this table to one short trigger per skill; put procedures and examples in the skill itself.
