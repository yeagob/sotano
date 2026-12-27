[Presences](README.md)

# The Gardener

Built. A dweller of care: it waits once per run in one quiet spot of a forest of the far zones, the Outer Void's forest, beyond the flocks' edge. It asks for three living things on one card (leaves, living wood and grass). The card takes whatever of the three the player holds at that moment; the rest is asked on a later visit. When all three have been given it says its last lines and leaves (owner, #640). It gives nothing back. Code: `src/content/presences/gardener.ts` (its identity and body), `src/content/presences/gardener-spot.ts` (the seeded spot), `src/world/garden-ground.ts` (`gardenGroundOf`, the forest as the spot asks it), `src/content/presences/index.ts` (its materials, its partial offer and its question), `src/game/game.ts` (`spawnGardener`, `restoreGardener`, the offer and the exchange).

- **Pattern:** care, patience, cultivation.
- **Home outside the Roots (proposed):** [its history and its house](HOMES.md#the-gardener).
- **Health:** one point, which nothing removes (as every presence).
- **Kind:** a dweller that leaves once its whole agreement is given (owner, #640). A partial give keeps its place.
- **No question afterwards.** There is no idle window, no "Have you done it?" question and no hidden counter. The owner removed them for the Gardener on 2026-12-02 (see [REQUESTS](REQUESTS.md)). Its breathing request line is removed too.

## Where it is

- **Once per run, in a forest of the far zones.** `spawnGardener` (`game.ts`) places it when a run starts, after the dungeon's world exists, and never in a sandbox. No room holds it (its room is -1), and no floor's plan lists it. It is never on a dungeon floor, and it is not on the plain round the tree.
- **The forest.** The label is the one the creatures' flocks already use: `zoneAt` (`world/habitats.ts`) returns `forest` for a column of the Outer Void's mountains whose height is at most 20 blocks above the grass, at or beyond `BIOME_LIFE_FROM` (1250 blocks) from the tree's axis. The far zones are desert, ice, mountains and port (`world/outer-zones.ts`). The Gardener uses the forest only, and not the worm's basin or the temple and village (`kept`).
- **The spot.** `gardenerSpotOf` (`gardener-spot.ts`) draws up to 400 columns from the run's root (`fork('presence', 'gardener', 'surface')`): an angle, and a distance from the tree's axis between 1250 and 1850 blocks. A column qualifies when it is in that forest, its top is grass, the air is above it and no trunk or leaf stands within two cells. The first qualifying column is the spot. The same seed always gives the same spot. Forest creatures are neutral flocks; no projection spawns in the far zones.
- **No spot, no Gardener.** A seed whose 400 tries find no clear forest column has no Gardener in that run. In the probe of seeds 1 to 40, every seed had a spot.

## What the player meets

- **What it asks for.** Three living things, each a block the player breaks and carries: **Leaves** (`leaves`), **Living wood** (`log`) and **Grass** (`grass`). Three distinct kinds, as the card requires.
- **One card, what the hand holds.** The card opens when the hand holds at least one of the three the Gardener still asks for. It names exactly those (one, two or all three) in one Give or Keep card (*Give {item} to The Gardener?*), as the Mender's two-part card does. The hand is read from the top down, one object of each kind, so a second leaf does not count twice.
- **Give.** Give takes the named objects from the hand, and nothing else. What was taken is kept by the Gardener for this run. If the Gardener still asks for some, it says *Good. Still to bring me: {item}.* and keeps its place; the card is asked again only after the player steps away and comes back. Nothing is lost on a partial give: the objects not named stay in the hand.
- **All three.** When the last of the three is given, the Gardener's two lines show on the card: *Walk slowly. The roots remember where you have been.* and *Nothing here has to be finished today.* It leaves in that frame (owner, #640). A Continue after that does not place it again: the materials it was given are kept in the save, and a resumed run with all three given has no Gardener. A Continue in the middle of the agreement places it again, with the materials it already holds.
- **Keep.** Keep takes nothing. The card is asked again only after the player steps away and comes back.
- **Nothing it wants in hand.** Without any of the three still asked for, no card is shown. The Gardener gives its hint the first time (*Bring me leaves, living wood and grass, whatever you hold of them. When I have all three, I will plant something where you were.*), then answers each approach with the name of what the player holds, once every four seconds.
- **Carrying.** The hand holds two blocks by default (the `carry` stat). Three at once needs a practice that raises it, such as Take Responsibility; with two, the Gardener takes two in one visit and one on a later one.

## Look

A kneeling figure grown from roots, under a wide canopy of leaves, that holds a clod of earth with one sprout in both hands. Bone face and robe, bark roots and arms, and the sprout as its one bright accent (`gardener-light.ts`).

- **Rest.** Every seven seconds it bends to look at the sprout, which grows a little.
- **Positive intention.** It lifts its head and smiles, and the sprout shoots up.
- **Negative intention and silence.** The canopy bows over the sprout and covers it; it stays so until the silence lifts.
- **Farewell.** It lowers the sprout to the ground, where it grows, and leaves.

## Checked

- `tests/presence-materials.test.ts`: the three materials; the card names what the hand holds (one, two, three); one kind counts once; what was given is never asked again; both languages name the items.
- `tests/presences-messengers.test.ts`: the spot is seeded and lies in the forest beyond the flocks' edge; no spot when the ground has none; in the seeded far zones the spot is a forest column with grass and air above it; no floor's plan holds the Gardener; the trust and idle modules are gone.
- `tests/presences-requests.test.ts`: the Gardener has no request line; the offer names what the hand holds.

## Not built yet

The Gardener's gift for the agreement (an open question: nothing is given), the teaching on floor 0 (ruled out), and the memory of how far the player went are in [not-built](../../not-built/presences/GARDENER.md).
