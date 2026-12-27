# Sky art: The panda's floor and beings

Up: [Sky art rulings](README.md)

Captures: `?gallery=sky-panda`.

## The floor (F1, the Bamboo Seat)

The floor is shapes only. The beings (the panda, its minions and their models) are B1 and are not ruled here yet. Design: [PANDA.md](../../design/not-built/sky/guardians/PANDA.md) B6. Plan: [SKY.md §7](../../architecture/SKY.md).

**Meaning (proposal, owner to confirm).** A grove of bamboo that bends and keeps rising, a seat in its middle where the guardian rests, and one straight line of ledges the player climbs one block at a time. The meaning is patience: the route that rewards a slow climb.

**Side.** World and vessel. The floor carries no `light.*` and no `cold.*` token, and no projection.

**Materials.** The seat, the gentle path and the ledge strip are bamboo (`mat.bamboo`, the panda's floor in [blocks.md](blocks.md)). The building path, which the player extends with placed cubes, is skywood (`mat.skywood`). Nests and the two bamboo clumps are places, not blocks, so they carry no material yet.

**Reads without text.** From above, the seat is the tallest round mass in the grove, the gentle path is a line of steps that rises as it winds inward, and the building path is a zigzag of two-block steps on the east side. From the ground, the ledge strip is the one straight line of notches up the seat's west face.

**Value and colour.** Bamboo's chroma is a named exception in [blocks.md](blocks.md) (0.087, under the sky's 0.10 ceiling for named exceptions). Every sky token stays inside the enforced checks of `tests/sky-materials.test.ts`. The floor adds no colour of its own.

**The gate, honestly.** `?gallery=sky-panda` shows three pictures: the plan from above (nests and spawns as pale marks), the section along x through the seat, and the silhouette from the ground along z. The pictures are shape-only drawings, with no fog and no beings. **The captures in colour, greyscale, the three colour-blindness filters and at distance (20 blocks in fog) have not been taken in a browser yet; the gate is open for this floor until they are.**

**Gold.** No gold on this floor. Gold marks (ruling 4) are the player's positive hits on the panda, which are B1.

**Red lines.** No sacred names or symbols, no copied textures, no mental-health imagery. The floor is bamboo, skywood and air.

## The beings (B1, the giant panda and the little pandas)

**Ledger entry: pending owner review.** The gate is not passed: the owner signs it off. Built in `src/sky/creatures/deities/panda.ts` and `src/sky/creatures/minions/panda.ts`; tokens in the palette part `sky-panda`; design: [PANDA.md](../../design/not-built/sky/guardians/PANDA.md) B1–B5.

**Meaning (proposal, owner to confirm).** A guardian of rest: a big, sleepy, soft head that chews and asks the player to slow down (`concept:` patience, the mirror of rushing in PANDA.md §1). It is not a projection and not a threat; its look says *this moves you*, never *this hurts you*.

**Side.** Sky creature: plush, never cold (sky ruling 2). No `cold.*`, no family eye, no captive light, no red, no warning yellow, no gold of its own. The gold on it is only the player's marks (ruling 4).

**Tokens (`plush.panda.*`).** Two felts with a dark, base and hi each: an off-white (`#BDB8AD`, `#DEDAD0`, `#EAE7DF`) and a warm charcoal (`#211D1E`, `#322D2D`, `#4A4442`); the eye `#151214`; a felt glint `#BDB6A8` (not emissive: nothing in the sky glows that the player did not light); the inside of the mouth, a muted brown-grey `#5E504B`, never red. The stalk in its paw is the floor's own `mat.bamboo.base` and `mat.skyleaf.base`. *Enforced* in `tests/sky-panda.test.ts`: every plush token is ΔE ≥ 20 from `life.heart`, `attack.red.*` and `attack.warn.base`, ≥ 20 from `light.gold`, ≥ 15 from the four cold tokens and ≥ 8 from `cold.white` and `light.core`; every model part's colour is a palette colour.

**Proposed redesign, waiting for the owner's review (issue #1283).** Pictures: [light-01l/deities/panda](../light-01l/deities/panda/README.md). The four paragraphs below describe it. The little panda is not changed.

**Shape and size.** The deity is still 3 blocks tall with a 36-texel head over a 16-texel body (2.25 times), and its touch box is still 1.1 half-wide and 3 high. It now sits, soles forward, with a round belly, a black shoulder band, a neck and a short tail. Every large box is faceted (`src/sky/render/plush.ts`): cut corners, one light baked from above and a darker underside. The face has tilted eye patches, brown eyes with two glints, a pale muzzle, a nose, and pads on hands and feet. New tokens: `plush.panda.iris`, `.pad` and `.cheek`, under the same colour checks. Up to 1,400 triangles and 14 draws in any pose, one material; *enforced* in `tests/sky-deity-models.test.ts`.

**Telegraphs (DECISIONS §8.5).** Each warning is a whole-body pose, held until the attack leaves: the bamboo back over the shoulder (toss), both arms high (press), a lean on one side with a foot up (sit-down), arms wide and mouth open (yawn), the left paw drawn back with the body turned (shove), the bamboo upright on the floor, tapping (thicket), the bamboo across the mouth in both paws (slow chew), both paws over the eyes (peekaboo), tucked with the head down (tumble), arms open (cradle), leaning back with the arms swept down (dive), eyes closed (fade). Then a short release and the return. Poses move at the frame rate, eased; nothing toggles faster than 2 Hz except a blink. The marks on the world are the hindrances' own, never red.

**Faces.** The smile answers a counted positive: eyes closed in two arches, open smile, cheeks, paws to the face; in the middle of a warning only the face smiles, so the warning still reads. At the shield it only turns its head, calm. The heavy lids still open as the gold marks gather, droop while the player stands still, and close in the nap.

**Captures.** `node tools/creature-viewer/qa/deities.mjs panda viewer` and `... panda game` draw every sheet again. The model it replaces is frozen in `tools/creature-viewer/deities-before/panda.ts`, for the viewer only. **Not taken: the three colour-blindness filters and the view in fog.**

**Red lines.** No sacred names or symbols, no mental-health imagery, no copied model: the panda is built from the floor's own grammar of boxes.
