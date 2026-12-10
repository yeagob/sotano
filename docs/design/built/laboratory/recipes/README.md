# Recipes

Up: [laboratory](../README.md) · built: nine named recipes, the Stride Tonic and Folding Tincture and the Plain Tonic, the potion types and their variants, the Echo, the matching of the bulb, ice and the durations. Not built: the Warm Cordial and the Open-Hand Elixir (they need a warmth field on the damage and spawn events, step P3), the Distillate (P3) and the run-long duration ([potions](../../../not-built/practices/potions/README.md)).

What the bulb makes when a positive intention brews it, and how long the flask's effect lasts once it is drunk.

## Documents

| Document | Contents |
|---|---|
| [TYPES-AND-VARIANTS](TYPES-AND-VARIANTS.md) | How a bulb resolves in four steps, the tonic type and the four path types with their variants |
| [ECHO-DRAUGHT](ECHO-DRAUGHT.md) | The Echo: a mixed bulb carries the effect of a practice for two sealed rooms |
| One document per named recipe | The table below |

## The named recipes

| Potion | Path | Bulb | Effect | Duration | Document |
|---|---|---|---|---|---|
| Plain Tonic | body | unrecognised blocks or ice | half a heart | instant | [PLAIN-TONIC](PLAIN-TONIC.md) |
| Restoring Draught | body | two flesh | one heart | instant | [RESTORING-DRAUGHT](RESTORING-DRAUGHT.md) |
| Footing Tincture | body | a body flesh and deepstone or obsidian | kick ×1.5 | 3 sealed rooms | [FOOTING-TINCTURE](FOOTING-TINCTURE.md) |
| Spring Tonic | body | a body heart | jump ×1.4 | the floor | [SPRING-TONIC](SPRING-TONIC.md) |
| Clear Infusion | mind | two minds of two mind patterns | range ×1.3, shot speed ×1.2 | 3 sealed rooms | [CLEAR-INFUSION](CLEAR-INFUSION.md) |
| Questioning Tincture | mind | a mind of the Doubt lineage and an ore (any zone's) | the next lock asks one key less | one lock, or the floor | [QUESTIONING-TINCTURE](QUESTIONING-TINCTURE.md) |
| Ember Tonic | will | a will heart | fire rate ×1.3 | 3 sealed rooms | [EMBER-TONIC](EMBER-TONIC.md) |
| Patient Draught | will | a heart and a mind of one will pattern | mining ×1.6 | the floor | [PATIENT-DRAUGHT](PATIENT-DRAUGHT.md) |
| Berserker Draught | will | two will hearts and obsidian | the berserker state | 2 sealed rooms | [BERSERKER-DRAUGHT](BERSERKER-DRAUGHT.md) |
| Rebirth Draught | mind | a will heart, a mind of mind and a flesh of body | starts the run again, keeping every practice held (asks first) | at once | [IN-HAND-AND-REBIRTH](../../practices/potions/IN-HAND-AND-REBIRTH.md) |
| Stride Tonic | body | a mind of a body pattern | run (Fartlek's switch: hold the run control to move 45 % faster) | 3 sealed rooms | [STRIDE-TONIC](STRIDE-TONIC.md) |
| Folding Tincture | body | a mind of a body pattern and dirt | crouch (Child's Pose's switch: hold the crouch control) | 3 sealed rooms | [FOLDING-TINCTURE](FOLDING-TINCTURE.md) |

A bulb no named recipe matches brews a variant of its type (flesh alone: a tonic by the number of flesh; one path: that path's Tincture, Cordial or Elixir) or, when it mixes paths, an Echo ([TYPES-AND-VARIANTS](TYPES-AND-VARIANTS.md), [ECHO-DRAUGHT](ECHO-DRAUGHT.md)).

## How the bulb is read

- **The whole bulb counts**, up to three things, in any order. Parts match by kind (flesh, heart, mind, essence) and by their pattern at one of four levels: the exact pattern, its lineage, its path, or any. Blocks match by their material.
- **Every thing in the bulb must be accounted for by a named recipe.** A recipe for one heart does not match a heart and a stone; that bulb brews the heart's type instead.
- **The most specific recipe wins**: exact pattern or material, then lineage, then path, then any; among equals, more inputs win. A test walks every bulb of one to three things (every part, the recipe materials, ice and one other block) and finds no two recipes tied.
- **No named recipe: a type, then an Echo.** A bulb no named recipe matches brews its type's variant, or an Echo when its parts mix paths. An unrecognised bulb with no part makes a Plain Tonic; the explicit plant and mineral recipes below are exceptions. A brew is never nothing.
- **No roll.** The same bulb makes the same potion in every run and every order. Recipes are content, not seed.

## Paths and lineages

Each pattern that leaves parts has a path, and the patterns that grow with depth have a lineage, as in the bestiary's cards:

| Path | Patterns |
|---|---|
| Body | Craving, Impulse, Reactivity, Spark, Perfectionism, Not Yet |
| Mind | Doubt, Second-Guessing, Paralysis, the Lectern, the Margin, the Tribunal, Distraction, Noise, Cynicism, Dogma, Rumination, the Shoulds, What If |
| Emotion | Comparison, the Hall of Mirrors, Avoidance, Gloom, Isolation, Numbness, Pretence, Resentment, Sulk, Undertow |
| Will | Panic, Alarm, Dread, Procrastination, Backlog, Autopilot, Burnout, Scarcity, Shortcut |

The lineages are Doubt (Doubt, Second-Guessing, Paralysis), the Lectern (the Lectern, the Margin, the Tribunal), Panic (Panic, Alarm, Dread), Procrastination (Procrastination, Backlog), Comparison (Comparison, the Hall of Mirrors), Distraction (Distraction, Noise) and Perfectionism (Perfectionism, Not Yet).

## Ice

Ice takes a slot and keeps the brew cold. A potion counted in rooms then lasts one sealed room more; on an instant or floor-long potion ice does nothing. Ice is not an ingredient: a bulb of only ice makes a Plain Tonic, and ice never changes a type, a variant or an Echo.

## Durations

Durations never show a clock. A drunk potion's effect stays while practices are gained and lost.

| Duration | Ends |
|---|---|
| Instant | at once |
| *N* sealed rooms | after *N* sealed rooms are cleared; a floor entry does not end it. A sealed room is a fight whose doors shut: walking through an open room (no projections) never counts, and a fight whose doorways were all blown open by bombs does not shut, so it does not count either (#616). A challenge room's waves do not count |
| The floor | on the next floor entry, going down. Climbing back up does not end it, and does not give it back |
| One lock | when it opens a lock, or on the next floor entry |

Drinking a potion that is already active refreshes it to its full duration; it never stacks. A second Echo replaces the first. When an effect ends, a short notice names the potion.

Code: `src/content/recipes.ts` (the resolver, the types and the Echo), `src/content/echo.ts` (which practices an Echo can carry), `src/content/patterns.ts` (paths and lineages), `src/content/potions.ts` (the potions), `src/game/potion-effects.ts` (the durations), `src/game/game.ts` (`updateCombat`: which fights count). Tests: `tests/recipes.test.ts`, `tests/potion-variants.test.ts`, `tests/potion-effects.test.ts`, `tests/potion-room-doors.test.ts`.

## Plant and mineral routes

Each drinkable potion has a two-block route requiring no creature parts. Both ingredients are consumed. Ingredients can be fed in either order; ice can occupy the third slot as the existing duration modifier. Recipes are explicit: other all-block mixtures still make Plain Tonic. This intentionally changes those 26 formerly-fallback mixtures and does not change any creature-part recipe or world-generation seed. The Echo selects a valid temporary practice deterministically from the four paths. The in-game bilingual Recipe Book draws these routes from the same data. The selection and progression balance await playtesting.

| Potion ID | Blocks |
|---|---|
| `plain-tonic` | grass + leaves |
| `restoring-draught` | leaves + root |
| `footing-tincture` | grass + stone |
| `spring-tonic` | grass + log |
| `clear-infusion` | leaves + ore |
| `questioning-tincture` | leaves + quicksilverore |
| `ember-tonic` | grass + copperore |
| `patient-draught` | log + ore |
| `berserker-draught` | log + obsidian |
| `rebirth-draught` | leaves + diamond |
| `mending-tonic` | grass + cavemoss |
| `full-restoring-draught` | root + diamond |
| `nimble-tincture` | grass + sand |
| `nimble-cordial` | leaves + sand |
| `nimble-elixir` | bough + diamond |
| `lucid-tincture` | log + stone |
| `lucid-cordial` | log + quicksilverore |
| `lucid-elixir` | skywood + diamond |
| `tender-tincture` | leaves + cavemoss |
| `tender-cordial` | leaves + tinore |
| `tender-elixir` | skyleaf + diamond |
| `steadfast-tincture` | rootbark + stone |
| `steadfast-cordial` | rootbark + leadore |
| `steadfast-elixir` | rootbark + diamond |
| `echo-draught` | leaves + cloud |
| `stride-tonic` | bough + sand |
| `folding-tincture` | bough + dirt |
