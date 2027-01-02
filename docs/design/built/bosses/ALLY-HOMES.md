[Bosses](README.md) · [Fight flow](FIGHT-FLOW.md)

# The home of an allied boss (#1381)

Built. Owner, 2026-12-30: each time a boss is overcome by making it an ally, its place becomes our home, and each time you enter a room whose boss is on your side, it transforms before your eyes.

## What the player sees

- **The boss turns.** From where it stands, a home spreads over the room in about 2.6 seconds: plaster over the walls, floorboards, wood over the pillars and ledges, beams, a hearth, lanterns and the furniture of its room. The wall torches give way to the hearth and the lanterns.
- **Lava turns into water (#1469, owner, 2027-01-01).** Each lava pool of the room turns into water when the spreading home first touches it, the whole pool at once, with steam. It no longer burns. It stays water when the home folds or the boss turns hostile.
- **Leaving.** The home folds away in under a second.
- **Coming back.** While the boss is on the player's side, the home spreads again on every entry, from where the boss is. It includes a Tree boss allied in an earlier run ([FIGHT-FLOW §7.1](FIGHT-FLOW.md#71-allied-bosses-across-runs-built-issue-537)) and a restored run.
- **The boss turns hostile.** The home folds away and the arena is bare again. On floors 6 to 9 a boss turns hostile when the player leaves, so its home lasts for that visit.
- **The last room (#1405).** When the Shadow turns and all nine bosses are allies, its home stands for six seconds (`LAST_HOME_SECONDS`) and folds; then the room falls apart toward floor 10. The way down stays closed meanwhile. The wait never passes 14 seconds.
- A boss that is destroyed, or ends in stillness, leaves no home.
- With reduced motion, the home stands or goes at once.

## A home for each boss

Every home has a hearth, and rooms chosen for what the boss was missing. Larger rooms take more of the list.

| Boss | Its rooms, in order |
|---|---|
| Inertia | Bed, books, cushions under a window |
| Insatiable | Laid table, larder, cushions |
| Hoard | Larder, workshop, table |
| Overwhelm | Washroom, bed, books |
| Downpour | Washroom, cushions, bed |
| Threshold Guardian | Coats, a pack and a star map, table, cushions |
| Verdict | Books, cushions, table |
| Grudge | Cushions, table, books |
| Old Rule | Books, toys, table |
| Furnace | Workshop, table, cushions |
| Resistance | Workshop, cushions, larder |
| Impostor | Toys, bed, table |
| Many Faces | Toys, cushions, bed |
| Shadow | Bed, books, toys, table |

## Rules it keeps

- **Visual, except for the lava.** No block, collision, seed or save changes. Liquids are never saved, so after Continue the pools turn again when the home unfolds. Whether a home stands is read from the living boss, never stored.
- **It reads the room as it is.** Furniture looks for free wall with walkable floor in front, away from doors, the way down and other pieces, so a new boss room needs no list of positions. Lava, water, crates, ores, the pedestal and the way down stay in sight.
- **The fight's marks are covered; new ones show.** A piece goes when its block breaks or takes new damage.
- The temple of floor 5 keeps its seal, its ceiling and its own light.
- Floor 0 is not touched. The home reuses its pieces (`home-props.ts`, `home-kit.ts`).

## Cost

One home exists at a time. Its shape is built in slices of about 2 ms a frame, its shader compiles before it shows, and the spread is one number read by the shader. It is two meshes of 18,000 to 34,000 triangles, plus the hearth's flame. It is drawn before the blocks it covers, so they are not shaded twice. In software rendering the finished home took no longer a frame than the bare arena from the same point (floor 1: 164 ms before, 144 ms after). Not measured on a real phone.

Sound: one existing `sfx.mend` as the home starts to spread. Folding is silent.

Source: `src/render/ally-home.ts`, `src/render/ally-home-rooms.ts`, `Game.updateAllyHome`. Tests: `tests/ally-home.test.ts`, `tests/boss-alliances-game.test.ts`.
