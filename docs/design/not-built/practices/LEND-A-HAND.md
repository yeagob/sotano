# Tender la mano (Lend a Hand)

Up: [practices (not built)](README.md)

Status: built in code, waits for the owner's acceptance (issue #1076). The hook's sprite, the rope and the touch glyphs are PROVISIONAL art until the gallery gate.

A Body practice (root chakra, tags `root`, `body`, `movement`), quality 3, not stackable, id `lend-a-hand`. Its message is the owner's line: helping others is helping yourself. The hand you reach out is the one that pulls you up, so the practice is a hand that reaches: a grappling hook on the right button.

## Where it is

Only in the ball of leaves at the end of the giant tree's first branch (branch 0, east, angle 0, the sideways movers), where it took Fartlek's place (owner, 2026-12-19). It is handed out by id only (`pools: { unlock: 1 }`), so no room, chest or potion draws it, and no seed moves. Fartlek stays in the treasure pool as it was. The duplicate rule of the branches never swaps it in. See [BRANCHES.md](../../built/levels/giant-tree/BRANCHES.md#the-six-practices-owners-decision-on-891).

## The verb (owner's decisions, 2026-12-19)

| The player | The hook |
|---|---|
| presses the right button with no rope out (and is not placing) | a hook flies in a straight line along the aim and bites the first solid block within 14 blocks. A miss visibly flies 14 blocks and retracts without applying forces |
| keeps holding | reels in: the body is pulled toward the anchor at a steady 9 blocks/s, down to 1.5 blocks |
| lets go | swings: the rope stays on, the body hangs as a pendulum, with a small steer in the air |
| holds again, lets go again | reels in more, swings again, as often as wanted |
| taps (press and release within 0.2 s) with a rope out | cuts the rope: the body is free. The press that fired a hook never counts as a tap |
| presses jump while attached | lets go and makes one normal-strength jump, reeling or swinging, carrying the current swing momentum; it neither spends nor restores any air jumps |
| starts a dash while attached | lets go before moving along the normal dash path; a refused dash leaves the rope attached |

**An attached rope wins.** A tap cuts it without touching carried items; a hold still reels. Otherwise placement wins. With a block (or anything placeable) in hand and the aim on a block within the placing reach (the placement zone), the right button places exactly as without the practice, and the hook never fires. Anywhere else the button is the hook. Without the practice nothing changes (with nothing in reach the block is still thrown). The one rule is `rightButtonVerb` (`src/input/context-button.ts`); the input side is [input README §3.1](../../../architecture/input/README.md).

**The rope ends by itself** when its anchor block is broken or replaced by another material, when a block comes between the hand and the anchor (a distinct short snap sounds once; there is no wrap round edges yet), on death, a respawn, a floor change, travel or a world swap, when the practice is lost, and on a carry, flight or a phase. No rope is saved: a load starts with none.

**Climbing.** With the practice held and no rope, the cling (Yielding to the Wall) and Wall Jump work as before. A swing into a wall clings, but a fresh jump from a live rope is the normal-strength rope launch. Reeling in pulls the body off a wall or a ledge, and nothing catches it while the rope pulls; let go and the wall or the ledge can catch it again.

## The numbers (src/physics/grapple.ts)

| Name | Value | Why |
|---|---|---|
| `HOOK_RANGE` | 14 blocks | the middle of the 12 to 16 suggested: a branch's moving gap and a room's ceiling are in reach, a whole course is not |
| `REEL_SPEED` | 9 blocks/s | about twice the walk (4.6), under the dash; fast enough to feel like a rubber band, slow enough to let go in time |
| `ROPE_MIN` | 1.5 blocks | the body hangs under the anchor, never on it, and the head stays clear of the anchor's block |
| `TAP_S` | 0.2 s | the owner's figure; a deliberate hold is longer, a click is shorter |
| `TIE_Y` | 1.3 blocks over the feet | the right hand at chest height |
| `SWING_PUSH` | 6 blocks/s² | the air steer while hanging: a quarter of the walk's air force (22.5), so the swing is the rope's, not the stick's |
| `ROPE_SNAP` | 18 blocks | a rope longer than this (a teleport) ends |

**The physics.** One frame of the rope works on the body's velocity, after gravity and before the voxel move (`ropeStep`, called from `Player.walk`): the hand takes in slack (the free length never exceeds the distance to the anchor), reeling shortens it, and the body's next position is kept inside the rope's sphere by setting its velocity to reach the projected point. That is a position-based pendulum: its period matches 2π√(L/g) (g = 28 blocks/s²) within 3 % (`tests/lend-a-hand.test.ts`), and the swing loses about 2 % of its reach a period to the integration (it reads as air). In the air the walk's pull (which would brake the swing) is replaced by `SWING_PUSH`. The body is always moved through the collision (`moveBody`), so the rope never puts it inside a block. The line from the hand to the anchor is checked with the same voxel walk as the hook (`ropeClear`) before and after the move; a block on it snaps the rope.

## The positive outcome (sotano-items rule 15)

The practice only adds a way to move: it reaches ledges, crosses gaps, slows a fall (a hook into a wall above stops it at the rope's length) and climbs. It never costs health or blocks. A wrong press does nothing worse than a miss or a cut rope.

## Controls on every device

- **Keyboard and mouse:** right click (the `place` action).
- **Gamepad:** LT, the same button as place, by the same rule.
- **Touch:** placement stays the tap on the world. The hook takes the use button's place (above the bead), never a new one: it shows the hook glyph while the hand is empty or the hook can bite (a block in range on the aim, no flask on top, and the rule would hook), and the cut glyph while a rope is out. Press fires, hold reels, release swings, tap cuts. See [TOUCH.md §1.1](../../../architecture/input/TOUCH.md).

## Art and sound (provisional)

The rope is a thin copper strand (`copper.base`) from the right hand to the anchor; the hook a small bone-grey shape (`bone.dim`) on the bitten face; both unlit (`src/render/grapple-rope.ts`). When fully reeled in and the body is already near the anchor, the visible strand blends down to a tiny stub at the hook (#1105). The change is visual only: if the body is still far away or the rope is still long, the full strand is visible; cutting hides both meshes. The icon is an open hand under a hook on its rope (`bone.paper`, `copper.base`, `bone.dim`, the grass outline). The touch glyphs are `touchHook` and `touchHookCut` (`src/content/hud-icons.ts`). All of it waits for the gallery gate (sotano-art). Sound uses the place knock when the hook bites, a swish on misses, a select click on intentional taps, and one distinct short ropeSnap cue when an obstruction or anchor loss breaks it. Missing (sotano-sound): a rope creak while swinging, a reel ratchet.

## Code and tests

- `src/content/items/lend-a-hand.ts` (the item, the `grapple` stat), `src/physics/grapple.ts` (cast, state machine, rope step), `src/entities/player.ts` (the walk on the rope), `src/game/game.ts` (`rightButton`, `fireHook`, `checkRope`), `src/input/context-button.ts` (`rightButtonVerb`, `useButtonHooks`), `src/input/input.ts` (`hookHit`, `hookHeld`, `hookTouch`), `src/input/touch.ts` (the use button's hook state), `src/render/grapple-rope.ts` (the rope), `src/world/branches.ts` (`BRANCH_PRACTICES`).
- `tests/lend-a-hand.test.ts`: the pendulum's period, the steady reel, swing after a release, the tap's cut, the hook and the rope never through a block on the giant tree's first branch and in an indoor room, the cut when the anchor goes, no body left in a block, placement still winning, branch 0's ball and Fartlek's pool, the cling and the wall jump with the hook.

- `scripts/lend-a-hand-clips.mjs`: recorded Playwright runs of the real game (sotano-recordings), one per behaviour (fire-and-stick, reel-and-swing, tap-cut, indoor-anchor, place-still-wins, branch-0-course), the world stepped 1/60 s per frame, each with its `metadata.json`, a 60 fps `video.mp4` and a copy for marketing in `.local/marketing/gameplay/`.

## Open

- A wrap of the rope round edges (now it snaps).
- The art gate and the missing sounds above.
- Not verified in the browser: the feel on a phone and on a pad.
