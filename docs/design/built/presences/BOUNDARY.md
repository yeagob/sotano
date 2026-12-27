[Presences](README.md)

# The Boundary

Built. One per vault of a dungeon floor from floor 1 on, and above the tutorial treasure chest. Code: `src/content/presences/boundary.ts`; vault and tutorial placement in `src/world/floor.ts` and `src/game/game.ts`.

The Boundary is a tall, calm column of limestone that keeps the vault it stands in. Its sanctuary is a ring of pedestal blocks two blocks around its centre. It never moves. Breaking the ring wakes it, and it throws cubes at the player while the player stays in its room. It cannot be hurt, only calmed.

- **Pattern:** boundaries.
- **Home outside the Roots (proposed):** [its history and its house](HOMES.md#the-boundary).
- **Health:** none that can be removed: it has 9999 and armour 1, so no intention takes any health from it.
- **Answers to:** negative intentions reach it and are absorbed. Positive intentions pass through.

## What the player meets

- **Calm.** While its ring stands whole, it is neutral: it does nothing, and nothing targets it.
- **Wake.** Breaking any block of its ring, while the player is inside its room, turns it hostile. About every 2.4 seconds it throws a cube at the player. It wakes with no change of size and no hop: its wind-up is its eye's light only (`swells: false`).
- **Speaks once per break.** The first time a broken ring is found with the player inside, a presence card under its name says that the ring is broken and something stirs in the vault (`presence.boundary.broken`). It says it again only after the ring is put back and broken anew.
- **Calm again.** Putting the ring back, or leaving its room, makes it neutral again. A room is never sealed by it, since a vault holds no roster.

- **Guard.** It keeps the vault chest: that chest opens through the Sanctuary, the meditation app the Boundary opens when the player walks up to it, not for keys. The player takes a quick reward at once or meditates for the better one; the ✕ on its first screen means not now (no reward, the chest stays locked, it opens again later). See [MEDITATION-APP.md](MEDITATION-APP.md).
- **Tutorial.** The same Boundary stands directly above the unlocked treasure chest in the Roots. It has no ring there; approaching the chest opens the Sanctuary, and the Boundary dissolves when the chest opens. It faces the start room, the way the player came in (its yaw is set on placement, `e.face` in `activate` in `src/game/game.ts`).

## Look

A limestone arch with two closed leaves and one eye in its keystone: a door that knows when to stay shut (`boundary-light.ts`). Limestone only, with the cold eye as its accent.

- **Calm.** The leaves are closed and a stone lid half covers the eye.
- **Positive intention.** The lid lifts, the eye smiles and the leaves come ajar. **Negative intention.** The lid covers the whole eye.
- **Awake.** The lid is up, the eye is fixed on the player and the leaves stand ajar. Before each cube the eye narrows and brightens and the leaves shut; the body never swells.
- **Farewell.** Both leaves open wide: the way is free.

## Open questions

- **Kind.** The design (approved 2026-10-29) calls the Boundary a creature that is provoked and not a projection: it does not release, it settles. The code makes it a projection with the armour that prevents any hurt, and the design's creature list does not include it. Which one? The design's wording is in [not-built/presences](../../not-built/presences/README.md) only as a note; the owner decides.
- **Holding a door.** A woken Boundary in a vault is hostile. Check in play whether it can hold a door or a room shut; the room is cleared from the start, so the seal does not run.
- **The ring.** Two blocks around the centre is a small sanctuary. The design asks for the ring to be the only thing the player must break, and to be put back. Check the feel of rebuilding it.

- **Body.** The Boundary has a body the player cannot walk through, like the presences. It answers no words, and it speaks only the one card of a broken ring: it is a guardian, not a presence that talks.
