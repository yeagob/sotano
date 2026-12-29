# Flight, fall and contact

How an intention moves through the world, what it hits, and how it looks.

Part of [intentions](README.md).

## What the player sees and feels

- An intention flies straight for its flight time, then drops under gravity. A shot aimed at a high ceiling is therefore a dig into the ceiling; a shot lobbed over a wall reaches the enemy behind it.
- It ends on contact. Against a block, it breaks the block if it can, and then it is gone (unless an item says otherwise, see [SHOT-CHANGES.md](SHOT-CHANGES.md)). Against a loose cube, a negative one shatters the cube; a positive one pushes it, or places it back into its cell when a solid block touches that cell (see [CUBES.md](../blocks/CUBES.md)). A bomb is the exception under either polarity: it is only pushed. Against a projection, it hits and is gone.
- An intention that is still flying six seconds after it left is removed.
- Water drags it: it keeps going, but slower. Lava puts it out.
- Presences in the world hear it: a positive one lifts them and a negative one silences them. The presences are part of the bestiary, not of this document.
- **Self-Distancing grows the shot as it flies.** While the practice is held, an intention is drawn at half its normal size as it leaves your hand and grows in a straight line to three times its normal size at the end of its straight flight (×1.75 at half of it), so it reads as growing although it flies away from you (owner, 2026-12-29: at twice the size the growth could not be seen, and five times was too much). Its force keeps its own curve (×0.5 at launch, ×1 at half, ×2 at the end). The shell, core, halo and trail follow the size. A grown intention is drawn at most 0.84 blocks across its shell (twice the 0.42 bead cap that normal intentions keep). The halo grows more slowly than the shell, so it does not hide the target, and the burst of a hit is as big as the force the distance gave. Only the drawing grows: what it hits is its own radius, and its force is the one the practice gives ([not-built/practices/SELF-DISTANCING.md](../../not-built/practices/SELF-DISTANCING.md)).
- A positive intention has a round, white-hot core and a gold shell. A negative one has the same shape with a dimmer core and an ash shell, so the polarity reads in the air.
- **It does not hide the view (owner, 2026-12-25, #1268).** An intention starts at 20 % of its opacity by the camera and gains the rest smoothly until the fourth block of distance, where it is full (about 87 % at the third). The strands of Helix of Life and the beam follow the same ramp. Its size, collision, force and light do not change.
- **Power shows.** The more force an intention carries, the bigger it is, the wider and brighter its halo, and the longer the trail of fading copies behind it. Each doubling of force over the base is one clear step: about 18 % bigger, a wider halo, one more copy in the trail. Every effect it carries (pierce, phase, bounce, homing, a volley, an item's mark) widens the halo and adds one more copy to the trail. A positive trail is ember and a negative one is ash, so polarity and power read apart. Size and trail length carry the power, not colour alone, so it reads for colour-blind players. On a phone, the fire button's ring thickens and glows with the same steps (issue #111).

## The rule behind it

An intention falls under gravity and breaks on contact, so that it is a physical object in the same world as the blocks. An intention is a small orb of will that flies, drops and hits. The visual language is still open; the art decisions that exist are in the art ledger, and the open question is in [not-built/intentions/README.md](../../not-built/intentions/README.md).

Code: `src/combat/intents.ts` (the update of the flight, the fall, the contact with projections, cubes and blocks; the drawing at the end of the file; `intentLook` gives the size, halo, glow and trail from force and effects; `visualScale` is the flight's growth; `intentPowerLevel` gives the fire button's power), `src/content/palette.ts` (the gold and ash tokens).
