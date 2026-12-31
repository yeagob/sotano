# Movement

How the player walks and jumps, and how forgiving the jump is.

Part of [the player](README.md).

## What the player sees and feels

- You walk at a steady pace on any ground. The pace is the same in every direction; diagonals are not faster.
- You jump about a block and a quarter high. The jump is not a precision tool: it still works for a tenth of a second after you walk off a ledge, and a press made a little before you land is remembered for about a tenth of a second more, so a jump pressed early still happens on landing.
- **Auto-jump** (#1391): walking straight into a block one block high jumps on its own, if there is room above to stand on it. It is a switch in Options, Controls: on by default on a touch device, off by default elsewhere, and the player's choice is kept on that device. It is the same jump as the button's. It does not act on a wall of two blocks, under a ceiling that leaves no room, while sliding along a wall, crouched, in a fluid, on the rope, or when the jump is too weak to climb a block. It never climbs a chest, the alembic or the kitchen, nor a block with fire or lava on it, and it leaves alone the blocks that a practice or the star wears down by walking into them.
- In the air you steer, but with much less control than on the ground. You cannot change direction in mid-air the way you do on foot.
- On ice you keep sliding: starting, turning and stopping take far longer than on stone.
- Water slows you while you wade through it. Swimming is described in [SWIMMING.md](SWIMMING.md).
- Air jumps come only from practices: the Triple Jump's two extra jumps ([TRIPLE-JUMP.md](TRIPLE-JUMP.md)) and the [Double Lift](../practices/body/DOUBLE-JUMP.md)'s one. There is no sprint, no lone second jump and no flight action. Those are planned, not built: see [not-built/player/MOVEMENT-ABILITIES.md](../../not-built/player/MOVEMENT-ABILITIES.md).

## The rule behind it

The movement is kept simple on purpose: the challenge of the dungeon is in the blocks, the enemies and the choices, not in acrobatics. The forgiving jump exists so that a jump that the player meant is not lost to a frame of timing. There is no sprint yet; the planned movement is in [not-built/player/MOVEMENT-ABILITIES.md](../../not-built/player/MOVEMENT-ABILITIES.md).

## Numbers

- Walking pace: about 4.6 blocks a second at the base move-speed stat of 1.
- Jump: the jump starts at a speed of 8.4 under a gravity of 28, which is a height of about 1.26 blocks. The jump stat scales the starting speed with its square root, so the height grows with the stat.
- Coyote time: 0.1 s after leaving the ground.
- Jump buffer: 0.12 s before landing.
- Auto-jump: the walk points within 45 degrees of the block's face, and the body touches it (0.05 blocks).
- Air control: about a third of the control you have on the ground.
- Above the crown of the tree the wind pushes you in the air with 1.1 times your own air control, so there you can slow your drift but never stop it ([WIND](../levels/giant-tree/WIND.md)).
- Ice: the grip on a slippery floor is about an eighth of the normal grip.
- Wading: you move at 60 percent of your pace in water and 40 percent in lava; a jump out of a fluid is weaker than a jump on land.

Code: `src/entities/player.ts` (`stepAhead`: the auto-jump; the update of the body, lines 88-140; the constants at lines 14-18), `src/core/stats.ts` (the move-speed and jump stats, lines 27-49).

## Open questions

None recorded. The jump height is the one in the numbers above (`src/core/stats.ts` gives the jump's relative height, and `src/entities/player.ts` the speed and gravity that make 1.26 blocks).
