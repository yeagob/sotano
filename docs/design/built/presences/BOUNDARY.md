[Presences](README.md)

# The Boundary

Built. One per vault of a dungeon floor from floor 1 on, and above the tutorial treasure chest. Code: `src/content/presences/boundary.ts`; vault and tutorial placement in `src/world/floor.ts` and `src/game/game.ts`.

The Boundary is a calm, living doorway of limestone that keeps the vault it stands in. Its sanctuary is a ring of pedestal blocks two blocks around its centre. It never moves. Breaking the ring wakes it, and it throws cubes at the player while the player stays in its room. It cannot be hurt, only calmed.

- **Pattern:** boundaries.
- **Home outside the Roots (proposed):** [its history and its house](HOMES.md#the-boundary).
- **Health:** none that can be removed: it has 9999 and armour 1, so no intention takes any health from it.
- **Answers to:** negative intentions reach it and are absorbed. Positive intentions pass through.

## What the player meets

- **Calm.** While its ring stands whole, it is neutral: it does nothing, and nothing targets it.
- **Wake.** Breaking any block of its ring, while the player is inside its room, turns it hostile. About every 2.4 seconds it throws a cube at the player. It wakes with no change of size and no hop: its wind-up is its eye's light only (`swells: false`).
- **Speaks once per break.** The first time a broken ring is found with the player inside, a presence card under its name says that the ring is broken and something stirs in the vault (`presence.boundary.broken`). It says it again only after the ring is put back and broken anew.
- **Calm again.** Putting the ring back, or leaving its room, makes it neutral again. A room is never sealed by it, since a vault holds no roster.

- **Guard.** It keeps the vault chest: that chest opens through the Sanctuary, the meditation app the Boundary opens when the player walks up to it, not for keys. The player takes a quick reward at once or meditates for the better one; the ✕ on its first screen means not now (no reward, the chest stays locked, it opens again later, or at once when a positive intention reaches the Boundary). See [MEDITATION-APP.md](MEDITATION-APP.md).
- **Tutorial.** The same Boundary stands directly above the unlocked treasure chest in the Roots. It has no ring there; approaching the chest opens the Sanctuary, and the Boundary dissolves when the chest opens. It faces the start room, the way the player came in (its yaw is set on placement, `e.face` in `activate` in `src/game/game.ts`).

## Look

Second version, approved by the owner on 27 December 2026. The doorway is the being: jambs, a lintel with a cornice, a threshold step and two panelled leaves with handles that open on a real way through (`boundary-light.ts`). A small cold eye sits in the keystone. Its leaves are night blue in pale limestone, so it is the living sibling of the carved wooden door of its home and is not taken for it. A no can hold a yes: this is what its light tells.

- **Calm.** The leaves stand ajar with a little warm light between them, and a stone lid half covers the eye.
- **Positive intention.** The leaves open, one can see through, and the light lies on the step. The eye opens. **Negative intention or silence.** The leaves shut, the light goes and the lid covers the whole eye.
- **Awake.** The warm light is out, the leaves are shut and two iron bars cross them; the eye is bare and fixed on the player. Before each cube the leaves strain against the bars, a cold seam of light opens between them and the eye narrows; the body never swells.
- **Farewell.** The leaves open wide, light fills the doorway and the frame goes through it: the way is free.

[Pictures, numbers and limits](../../../art/light-01l/presences/boundary/README.md).

## Open questions

- **Kind.** The design (approved 2026-10-29) calls the Boundary a creature that is provoked and not a projection: it does not release, it settles. The code makes it a projection with the armour that prevents any hurt, and the design's creature list does not include it. Which one? The design's wording is in [not-built/presences](../../not-built/presences/README.md) only as a note; the owner decides.
- **Holding a door.** A woken Boundary in a vault is hostile. Check in play whether it can hold a door or a room shut; the room is cleared from the start, so the seal does not run.
- **The ring.** Two blocks around the centre is a small sanctuary. The design asks for the ring to be the only thing the player must break, and to be put back. Check the feel of rebuilding it.

- **Body.** The Boundary has a body the player cannot walk through, like the presences. It answers no words, and it speaks only the one card of a broken ring: it is a guardian, not a presence that talks.
