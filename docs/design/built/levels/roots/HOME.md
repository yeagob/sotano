# The dream's home (#1287)

Up: [the Roots](README.md). Chosen and approved by the owner on 2026-12-27.

Floor 0 is the dreamer's home inside the dream. Every room keeps its plan, blocks, doors, panels and lesson, and gains a domestic purpose.

| Room | At home it is | What tells the story |
|---|---|---|
| `roots-hall` | Living room | A stove, an armchair, books, a coat and small shoes |
| `roots-step` | Library | The two-high walls are bookcases |
| `roots-dig` | Kitchen | Stove, pots, bread and preserves |
| `roots-mend` | Workshop | Pots mended with gold beside a kiln |
| `roots-pit` | Cellar | Barrels, sacks and jars |
| `roots-bridge` | Playroom | Toy boats, a kite and a drawing |
| `roots-seal` | Bedroom | The dreamer's bed, and three tiny beds for the Beings of Imagination |
| `roots-crates` | Storeroom | Shelves of jars and books, and barrels |
| `roots-spring` | Washroom | A basin, washing on a line and a plant |
| `roots-gift` | Quiet room | A hearth and cushions |
| `roots-door` | Threshold | One pack, bread, a lantern and the last window |

## The look

The whole house is the Living House, kept clean on the owner's word (2026-12-28: overloaded and dirty). Its relief comes from the building, the same at both levels (`home-architecture.ts`): plaster over the mixed blocks, floorboards, a skirting, a rail, two corner posts, ceiling beams and their brackets. Each room has one focal point and few pieces around it. Lit doors of tiny neighbours stay in three rooms. The round doorways carry no garland and no leaves lie on the floor: the owner read them as dirt (2026-12-28). The storeroom keeps the same walls and takes a ceiling of blankets, string lights and paper stars, so the player stops there to break crates. Two other proposals (Burrow and Blanket Fort) were shown and dropped.

Roots grow in five rooms only (hall, quiet room, threshold, cellar, bedroom), at the `full` level. Each one starts thick at the ceiling, follows a corner or the rail, thins, and ends at the floor or at a piece. No root crosses the middle of a wall or carries leaves.

## Two levels of decoration

The owner found the first sight of the house overloaded (2026-12-28), so each room has two levels (`HomeLevel`):

- **`first`**, the first lap: the round doorways, the lamps and fires, one or two pieces that say what the room is, the storeroom's ceiling, and the chalk.
- **`full`**, from the second lap: every piece, and no chalk but the golden arrows of the hall.

Those three arrows stay in every run and lap (`lasting` in `chalk-lessons.ts`; owner, 2026-12-28): one on each side of the arch to the quiet room and one on the floor before it, on the player's right when the run starts. The footprints and the words go with the lesson.

A room's lesson is over (`RootsBook.lessonDone`) once the player has entered it and nine of the ten rooms of the ring, whichever way they walk, or once the walls show page 2. It then changes when nobody can see it (`RootsBook.unseen`): never the room the player stands in. So the house is dressed when the lap ends. Every run of the easy layout is `full`.

`Game.dressHome('first' | 'full')` holds the whole house at one level, for a cinematic, and `Game.dressHome()` gives it back to the run. It changes no block and no save.

## Rules it keeps

- The furniture is visual only: no block, seed or collision.
- A piece disappears when the block that holds it breaks, or when a block fills its place. Plaster and boards also leave a damaged block bare, so its cracks show.
- No piece covers a panel, the photo board, the page stone or the chakra wall.
- The hall's north wall stays free from column 4 to 6 for the entrance of issue #1261.
- A stump beside the hall's south door is free for the guide of #1286.
- Floor 0 takes its own light: ambient 0.13 in place of 0.098. Hearths, stoves and hanging lanterns are sources of the room light, at most four a room.

## The chalk lessons

On the first lap of the first run (the teaching layout) the house teaches the basics on its own surfaces. The drawings are the dreamer's, left on another night.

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
- **The bedroom door.** The earth plug of the inner side is a locked door. A key opens it and any bomb breaks it, whatever its intention: that lesson comes later. No other door opens to a good bomb.

## The paintings

In the first run the panels are not tutorials. Page 1 of the book holds 22 paintings: north the room, south a place below, as a metaphor. They hang as real paintings, opaque in a wooden frame, with no projector (`hangPainting` in `src/render/panel-holo.ts`). The old pages follow one page later ([TUTORIAL-PAGES](TUTORIAL-PAGES.md)).

## Saves

A new run carries `rootsHome` in its inputs. A run saved before it regenerates without the door, shows no chalk but the arrows, and keeps the page it was reading. The door draws nothing from the seed and no generation version changes.

## Open

- Whether the large furniture should block the way.
- Performance on a real phone. In software rendering frames took about a third longer.

Source: `src/render/home-dressing.ts`, `home-rooms.ts`, `home-architecture.ts`, `home-props.ts`, `home-kit.ts`, `chalk.ts`, `chalk-lessons.ts`, `chalk-sketch.ts`, `Game.guideLap`. Tests: `tests/home-dressing.test.ts`, `tests/chalk.test.ts`, `tests/roots-book-game.test.ts`.
