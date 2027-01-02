# Laboratory

Up: [Built](../README.md) · the alembic as the game has it today. The brewing rules are approved; the flask, the drink, named recipes including Folding Tincture, the potion types with their variants and the Echo are built ([recipes](recipes/README.md)). The Warm Cordial, the Open-Hand Elixir, the Distillate and the codex are not built yet ([potions](../../not-built/practices/potions/README.md)).

## Documents

| Document | Contents |
|---|---|
| [SIPS-AND-ASCENT](SIPS-AND-ASCENT.md) | Bottles with several sips, a potion that becomes the next one, the phrase of each drink |
| [recipes](recipes/README.md) | The named recipes, the potion types and variants, the Echo, how the bulb is read, ice and durations |

## Where it is

Four laboratories, on floors 2, 4, 6 and 8 (`LABORATORY_FLOORS` in `src/world/floor.ts`). A complete laboratory occupies two adjacent cells along X in one normal room. On the left, a glass bulb with three brass hoops stands on the stone hearth; its copper beak crosses the seam and winds down the condenser to the flask stand on the right. Either half takes ingredients and answers intentions. They share a single bulb, cooldown and allowance of three brews, saved once at the hearth. The floor's station fork chooses a pair of safe clear tiles, away from door approaches, spawn points, roots and loot; if the chosen room cannot fit the pair, another eligible normal room is used. The laboratory is not on floor 9, which holds the last zone's Compost; the zone's laboratory there is still open ([open questions](../../not-built/practices/potions/OPEN-QUESTIONS.md)). Floor 0, the tutorial, has none. From generation 61 (`EXTRA_STATIONS_GENERATION`, issue #853), see [extra stations](#extra-stations).

**The giant tree (generation 55 and later):** three alembics with no brew limit: one in the first trunk hall, one in the Leaves room and, since issue #379, one on the top pad of the stars, beside the pad's centre. No kitchen is placed in the tree ([LEAVES](../levels/giant-tree/LEAVES.md), [STARS](../levels/giant-tree/STARS.md)).

**Existing runs:** a run saved by an older generation is rebuilt in the current world ([RUN-SAVE §9.4](../../not-built/progression/RUN-SAVE.md)), so its laboratories and kitchens are the current ones, whole again. Every shared seed opens with the current generator.

**Outer landmarks (G54, #699):** the Diamond Castle, Ice Temple and Mountain Temple each also have one working laboratory and one kitchen. In the harbour they are in separate north homes: the laboratory in the boatwright's house, the cookfire in the potter's. They use the same art, interactions and per-run limits as the underground stations and save their own charges/ingredients independently. G50–53 runs keep their original terrain, ongoing state and pose.

## The kitchen

One tile in one normal room on the odd floors 1, 3, 5 and 7 (`KITCHEN_FLOORS`), alternating with the alembic; none on floor 9. Generation 68 also places one working cooking range at home on floor 0, in the existing kitchen room, with one Hearty Meal on a clear floor tile beside it. From generation 61 the kitchen may also be an extra, see [extra stations](#extra-stations). A kitchen needs only one free tile. Its iron cooking range has a recessed wood firebox, an open copper stewpot and a wooden ladle. Chopped roots and herbs are visible inside the rim. It never uses the laboratory's glass or pipes. It is unbreakable.

- **Cook.** Right-click the kitchen with a part on top of the hand: the part is consumed and a meal goes to the hand. A flesh part makes a Small Meal (half a heart); a heart, mind or essence part makes a Hearty Meal (one heart). A Small Meal cooked again becomes a Hearty Meal ([ascent](SIPS-AND-ASCENT.md#ascent)). Blocks and other flasks are refused. The meal is held up in both hands, as a dropped part is when taken (issue #290), and the toast names it: "Cooked: Small Meal. 1 of 3 cooks used · Drink it with G" (English and Spanish, the `kitchen.cooked` message).
- **Meal icons.** Each cookable meal has its own icon and in-hand card (issue #291), so it reads as food at a glance: a chicken drumstick for the Small Meal, a bowl of broth for the Hearty Meal. Every other flask keeps the potion bottle. The icons are in `src/content/potions.ts` (`MEAL_ICONS`), tested in `tests/meal-icons.test.ts`.
- **The Wanderer's campfire** (generation 66, [#1283](https://github.com/yeagob/sotano/issues/1283)) is one more kitchen, on the road between the giant tree and a castle, drawn as a fire with a pot. See [HOMES](../presences/HOMES.md).
- **Three cooks per run** per kitchen, then it is out of fire (`src/game/kitchen.ts`, tested in `tests/kitchen.test.ts`).
- **Eat.** Meals are instant flasks of the potion system (`meal-small`, `meal-hearty`): the same drink key (G, X, the use button on touch, which drinks while a flask or meal is on top of the hand).
- Cooking has no polarity and no effect on projections. The kitchen will later give other heart kinds; the owner will decide them (not designed yet). See [stations](../../not-built/stations/README.md).
- **Drink hint.** A brew, a cook and picking up a flask or meal show a toast naming the drink key for the active device ('Drink it with G').

## Laboratory welcome gift

The first underground laboratory room entered in a run has one prepared potion waiting beside its alembic; every later alembic, including the optional extra stations, has an independent 10% chance. When two stations share a room, the closest to the player counts first. The gift uses the ordinary tier-one and tier-two crate potion pool (not a meal, rebirth or an Echo without a practice). It rests on dry supported space in the room, using the normal alembic output rule; if the immediate sides are blocked it uses the nearest safe room tile instead. Gift placement does not spend a brew or ingredient. The saved visited-room set and ordinary ground pickups prevent rerolls on re-entry, Continue or file import. Rooms visited before this update do not acquire a gift retroactively; an earlier visited laboratory also counts as the first. Tree and exterior alembics are unchanged. No seed or generation migration is required.

## What it does

- **Feed it.** Aim at the alembic and right-click: the top of your hand goes into the bulb. The bulb holds one, two or three things, parts or blocks. The feedback shows the current count and explicitly labels the maximum (`2 / max. 3` / `2 / máx. 3`); three is a capacity, not a required recipe length. An exact recipe still matters, and ice remains its existing optional modifier. A fourth is refused.
- **Imagination gifts.** Parts gifted by peaceful beings in the Roots and Tree work as ordinary ingredients. Body parts use the existing healing family; mind, heart and essence use their species affinity. Vegan formulas remain available independently.
- **Polarity follows the ingredients.** A negative intention brews a mixture containing any part of a being; a positive intention brews a mixture made solely from plant and mineral blocks. One of the alembic's three brews is spent, and what was fed is gone for good. The brew ejects one flask with a short hop into the nearest dry, supported and clear side cell; it can be collected by walking beside the station. Both station cells share the same output. If every side is obstructed, the alembic refuses the brew without spending ingredients or a use, so the player can make room. On success a notice names the potion made in the player's language ("The mixture settles into Plain Tonic: …"). The new flask is held up in both hands, as a dropped part is when taken (issue #290). Walk near it to take it into your hand, if the hand has room.
- **What the bulb makes.** The whole bulb is read against the named recipes; the most specific one wins. A bulb no named recipe matches brews a variant of its type, or an Echo of a practice when its parts mix paths; unrecognised bulbs with no part make a Plain Tonic, but combinations in the plant and mineral catalogue make their own potions ([recipes](recipes/README.md)). Ice in the bulb makes every timed potion last 60 seconds longer. A flask never mixes with anything, but one alone in the bulb [ascends](SIPS-AND-ASCENT.md#ascent) with a positive intention.
- **Drink hint.** A brew, and picking up a flask, show the drink key for the active device in the toast.
- **Drink.** G on a keyboard, X on a pad, or the use button on a touch screen (it drinks while a flask is on top of the hand). One [sip](SIPS-AND-ASCENT.md#sips) of the top of the hand is drunk at once and a notice names the potion, its effect and the sips left. Every potion and meal is drunk, at any health: a healing one at full health heals nothing, but its other effects and the items that gain from drinking still apply (#309). The others change stats for active gameplay seconds, and the Questioning Tincture takes one key off the next lock. A flask can also be placed (right click) or thrown (Q) like a part.
- **Stat readouts.** Numerical potion effects retain their localized explanation alongside the existing stat glyphs, values and active duration in drink notices and the in-hand card. Compact recipe entries retain the stat summary; expanded recipe details can show the full effect alongside it. Effects without numeric stat modifiers keep their text-only presentation (#1057).
- **The wrong intention preserves the mixture.** Nothing is consumed and a notice asks for the needed polarity.
- **One hit counts once.** Only the first intention hit in each 0.6 seconds counts, so a swing or a beam tick cannot brew twice.
- **The beam and the great cut brew too.** Remember Breathing's beam and One Clear Cut reach the alembic and answer it as a shot does: the first tick brews or reports the required polarity, and the rest of the beam falls in the hit gap. A held blade does not brew.
- **Three brews per run.** After the third brew the alembic is cold: it takes nothing and says so.
- **Unbreakable.** The alembic cannot be dug, burned or blasted.

## Extra stations

From generation 61 (`EXTRA_STATIONS_GENERATION`; the current generation, `GEN_VERSION`, is 64) each floor from 1 to 8 rolls a 20 % chance (`EXTRA_STATION_CHANCE`, `src/world/floor.ts`) of one extra station, from `fork('floor', k, 'extra')`. The roll comes after every guaranteed station and the roots, so the guaranteed alembics and kitchens stay where they were. A coin toss picks the kind, an alembic or a kitchen: on a laboratory floor (2, 4, 6, 8) an extra alembic is a second one and an extra kitchen is the floor's first; on a kitchen floor (1, 3, 5, 7) it is the other way round. The extra takes a free tile of a normal room that is not a key, bomb, chest or spawn tile; an alembic also needs the tile beside it. Floor 0 (the Roots) and floor 9 hold no random extra stations; the fixed home range is separate. Generations 60 and older build none. Tests: `tests/extra-stations.test.ts`.

## Placeholders

Every flask except the two meals still uses a shared bottle icon with a liquid colour per potion (the meals have their own food icons, issue #291). The touch drink glyph (`touchDrink` in `src/content/hud-icons.ts`) is a placeholder too. The six-second fill of a brew (BREWING-RULES §2.5 and §4.5) is not built: a brew leaves its flask at once.

The rules are in `src/game/alembic.ts` and tested in `tests/alembic.test.ts`, with the brew event. The placement is tested in `tests/laboratory.test.ts`. Brewing and drinking emit the `brew` and `drink` events for practices to react to ([ITEMS](../../../architecture/ITEMS.md)).
