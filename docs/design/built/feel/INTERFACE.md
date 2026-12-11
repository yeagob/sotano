# Game interface

Up: [Feel](README.md). The title and pause share the navigation in `src/game/landing-menu.ts`. The screens and overlays use `src/game/hud.ts`, `index.html` and `src/game/interface.css`.

| Where | What the player can do | Presentation |
|---|---|---|
| First entry | Play the generated run or open Options. The globe opens Language and the speaker opens Sound. Secondary YouTube and X/Twitter links below the main actions open the game’s community channels in a separate tab. | The live room fills the frame from the player’s original starting viewpoint and uses the same torch light as play. The passage is open and its pedestal’s practice is already visible. The wordmark, short line, two actions and build number sit at the right edge. A valid saved run supplies its own still, lit backdrop for Continue; while the preview is unavailable the live opening room remains. Neither backdrop starts or rewrites a run. |
| Pause | Continue the current run or start a new one. A click or tap on the backdrop outside the card continues the run, as Continue does (#533). New run asks whether to keep this run or end it. | A small pause heading and the same controls, plus tabs for reference during play. |
| Options | Open Graphics, Controls, Sound, Language, Run journal or Credits. The journal holds the seed, completion, met presences, book download and available camera actions. | A short list of destinations. Back restores the section and focus of the button that opened the page. A click outside the open section's card does the same (#521). |
| Practices | Select a carried object or practice and read its teaching, effect and changes to stats. Check bomb and key counts beside the character's stats. | Labelled tiles, a separate reading area and folding Chakras and State panels. |
| Star map, Recipes and Photos | Read the map, consult available recipes, or browse and enlarge a photograph. Recipes require the Book of Secrets. Photos require a picture. | Shared navigation, headings, close controls and separate surfaces for the map, pages or photographic prints. |
| Descent | Select the required number of belongings, review which will stay, then give them and descend or choose Stay. Giving a base heart spends its current health like damage while keeping its container; a bonus heart is removed whole without reducing base health. The preview shows the before and after health and refuses a lethal payment. | Current floor and invitation above the belongings and offering tray. A tick records each choice. The tray carries the full names and explicit health consequence. |
| During play | Read hearts, breath, resources, polarity and practice states, the hand, minimap, exterior compass when Prescience is held, boss health and camera viewfinder. | The HUD leaves the centre open. A bent fuse, round shell and split seam identify the bomb in both polarities at 24 px. |
| Encounters and feedback | Read or answer the banner, practice, presence, offer or choice. Toasts and achievements arrive without taking focus. | Compact slates share a readable line length. Buttons and focus outlines distinguish choices. |
| Death and transitions | Read the cause, floor, practices and completion, then start again. Rotate a phone when prompted. | The death recap and action use the slate. Realm loading uses the existing single spinner. |
| Sanctuary | Pick a sitting, adjust the session and follow the guide. | The Sanctuary keeps its breathing rhythm and soft palette, with large controls and a visible focus edge. |
| Secret dimension | Read the entrance hint, post-it, inventory, item ribbons and achievements. Use the realm's own flight, touch and aiming controls. | Its own colours and paper keep their meaning. Text wraps and announcement motion follows the reduced-motion preference. |

The primary action uses a paper field on ink. Inert surfaces have a quiet bevel, hover and focus gain a second edge, and an active tab also gains an underline. Practice glyphs, polarity and resource colours keep the meanings in the [art ledger](../../../art/DECISIONS.md). English and Spanish share the same flexible layouts.

Continue resumes the run on this open page. The persistent record stores progress between runs. The [save record](../progression/SAVE.md) describes the versioning and merge rules.

The file import and cross-session resume flows depend on the [run persistence lifecycle](../../not-built/progression/RUN-SAVE.md) tracked in issue #186. The menu presents actions available on the current page.
