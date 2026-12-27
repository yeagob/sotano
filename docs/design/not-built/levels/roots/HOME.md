# The dream's home (#1287)

Up: [planned Roots work](README.md). Status: three proposals playable in development, waiting for the owner's choice. Nothing shows in a normal game.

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

## The three proposals

| `?home=` | Name | Signature |
|---|---|---|
| `burrow` | Madriguera | Dark timber, panelled walls, ceiling beams, round doors |
| `blanket` | Fuerte de mantas | Cloth ceilings, patchwork, string lights and paper stars |
| `living` | Casa viva | Roots, leaves, mushrooms and lit doors of tiny neighbours |

The parameter is read only in development builds.

## Rules it keeps

- It is visual only: no block, seed, save or generation change, and no collision.
- A piece disappears when the block that holds it breaks, or when a block fills its place.
- No piece covers a panel, the photo board, the page stone or the chakra wall.
- The hall's north wall stays free from column 4 to 6 for the entrance of issue #1261.
- A stump beside the hall's south door is free for the guide of #1286.
- Floor 0 takes the proposal's own light: ambient 0.15, 0.18 or 0.13 in place of 0.098. Hearths, stoves and hanging lanterns are sources of the room light, at most four a room.

## Open

- The owner's choice, or a mix.
- Whether the large furniture should block the way.
- Performance on a real phone. In software rendering frames took about a third longer.

Source: `src/render/home-dressing.ts`, `home-rooms.ts`, `home-props.ts`, `home-kit.ts`. Test: `tests/home-dressing.test.ts`.
