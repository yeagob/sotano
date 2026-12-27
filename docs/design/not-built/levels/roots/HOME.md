# The dream's home (#1287)

Up: [planned Roots work](README.md). Status: chosen by the owner on 2026-12-27 and playable on its branch; waiting for the owner's word to integrate.

Floor 0 is the dreamer's home inside the dream. Every room keeps its plan, blocks, doors, panels and lesson, and gains a domestic purpose.

| Room | At home it is | What tells the story |
|---|---|---|
| `roots-hall` | Living room | Two armchairs, tea, a stove, a coat and small shoes |
| `roots-step` | Library | The two-high walls are bookcases |
| `roots-dig` | Kitchen | Stove, pots, bread and preserves |
| `roots-mend` | Workshop | Pots mended with gold beside a kiln |
| `roots-pit` | Cellar | Barrels, sacks and jars |
| `roots-bridge` | Playroom | Toy boats, a kite and drawings |
| `roots-seal` | Bedroom | The dreamer's bed, and three tiny beds for the Beings of Imagination |
| `roots-crates` | Storeroom | Shelves and a hung coat |
| `roots-spring` | Washroom | A basin, washing on a line and plants |
| `roots-gift` | Quiet room | A hearth and cushions |
| `roots-door` | Threshold | Two packs, bread, a lantern and the last window |

## The look

The whole house is the Living House: roots, leaves, mushrooms and lit doors of tiny neighbours. The storeroom keeps the same walls and takes a ceiling of blankets, string lights and paper stars, so the player stops there to break crates. Two other proposals (Burrow and Blanket Fort) were shown and dropped.

## Rules it keeps

- The furniture is visual only: no block, seed or collision.
- A piece disappears when the block that holds it breaks, or when a block fills its place.
- No piece covers a panel, the photo board, the page stone or the chakra wall.
- The hall's north wall stays free from column 4 to 6 for the entrance of issue #1261.
- A stump beside the hall's south door is free for the guide of #1286.
- Floor 0 takes its own light: ambient 0.13 in place of 0.098. Hearths, stoves and hanging lanterns are sources of the room light, at most four a room.

## The chalk lessons

On the first run (the teaching layout) the house teaches the basics on its own surfaces. The drawings are the dreamer's, left on another night.

The way is west, the way that turns the pages. White footprints and yellow arrows, on the floor and on the walls, lead from the living room to the first meditation. The first step stays the player's: the hole is in front of them. After the meditation only footprints go on.

| Room | Lesson | On the surface |
|---|---|---|
| `roots-hall` | Move and look | Controls on the floor, footprints and yellow arrows to the quiet room |
| `roots-gift` | The first meditation | Footprints and one yellow arrow to the glass |
| `roots-seal` | Bomb or key | "Open me" over a locked door, a bomb on one side and a key on the other |
| `roots-bridge` | Place and jump | Two squares under each bridge to build, then a jump |
| `roots-pit` | Place | A dashed square at the foot of the trench, and "Jump" on its wall |
| `roots-mend` | Intention | A block that breaks with a bad one and mends with a good one |
| `roots-dig` | Shoot | "Break me. Shoot negative intentions" on the earth plug |
| `roots-step` | Shoot and jump | Only "Break me" on the top row; once it is broken, the ledge says "Jump" |

- A player who walks east instead finds each room's marks turned to face them, and the full text of "Break me" in the library, the first of the two on that way.
- Marks read the control of the active device, and follow the intention and the hand. A mark goes when its block breaks, when its square is filled, or when a chest or pedestal takes its cell. Marks take no room light.
- **The waiting blocks.** Where a block has to be placed, loose ones wait on the floor, one for each empty square the hand cannot fill. They fade like any loose cube and are laid again when the player comes near.
- **The bedroom door.** The earth plug of the inner side is a locked door. A key opens it and a bomb with a bad intention breaks it.

## The paintings

In the first run the panels are not tutorials. Page 1 of the book holds 22 paintings: north the room, south a place below, as a metaphor. They hang as real paintings, opaque in a wooden frame, with no projector (`hangPainting` in `src/render/panel-holo.ts`). The old pages follow one page later ([TUTORIAL-PAGES](../../../built/levels/roots/TUTORIAL-PAGES.md)).

## Saves

A new run carries `rootsHome` in its inputs. A run saved before it regenerates without the door, shows no chalk and keeps the page it was reading. The door draws nothing from the seed and no generation version changes.

## Open

- The owner's word on the paintings and their captions.
- Whether the large furniture should block the way.
- Performance on a real phone. In software rendering frames took about a third longer.

Source: `src/render/home-dressing.ts`, `home-rooms.ts`, `home-props.ts`, `home-kit.ts`, `chalk.ts`, `chalk-lessons.ts`, `chalk-sketch.ts`, `Game.guideLap`. Tests: `tests/home-dressing.test.ts`, `tests/chalk.test.ts`, `tests/roots-book-game.test.ts`.
