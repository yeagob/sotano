# Prisma model polish · #1375

The patch adjusts the five model families. The simulation, animation clocks, collision bounds,
seed, Prisma palette and reflections stay unchanged. The bright white stars in #1376 belong
to allies, including injured allies. The body keeps its colour throughout the transition.

## How to read the measurements

For each ID, render the full black-tier model with the friendly face, seed 73 and the Prisma
finish in isolation. Read WebGLRenderer draw calls and triangles for the body alone, excluding
the halo and particle pass. The first count uses core `925e26e`, the second includes these
changes with the #1376 QA branch. Both runs used Chromium with SwiftShader.

The sum over 54 separate renders stays at 314 draw calls. Triangles go from 17,214 to 17,198.
Some individual counts increase when a previously hidden face becomes visible. These figures
do not estimate frame rate. The pose review sampled the front and wind-up views. It cannot
exclude an intersection at every intermediate angle.

The static `shimmers` check compares each Prisma model with its original light model.
Additional face pairs below its 0.1 texel threshold fell from 130 to zero. The wider
0.2 texel inspection still flags 23 pairs, including the layered door panels on Resistance.
The disconnected pieces reported by the contact check belong to three moving joints
(`shards` on Distraction, `tear` on Downpour and `smile` on Impostor). Keep their travel.

## Projections 1

| ID | Calls | Triangles before → after | Adjustment |
| --- | ---: | ---: | --- |
| `distraction` | 4 | 360 → 362 | Set the smile chips against the face at distinct depths. Narrow the top plate and expose the shard facet. |
| `autopilot` | 6 | 304 → 312 | Expose the two bevels on the glass cap. |
| `avoidance` | 4 | 232 → 236 | Stagger the two sill strokes to prevent a shared face. |
| `craving` | 8 | 328 → 318 | Seat the drop on the moving left hand and remove a duplicate rim highlight. |
| `critic` | 7 | 322 → 322 | Lift the brows clear of the forehead edge and expose the quill tip. |
| `doubt` | 6 | 288 → 288 | Move the hook facet toward its outer edge. |
| `impulse` | 7 | 258 → 258 | Bring the bolt glint through the front face. |
| `panic` | 8 | 308 → 308 | Seat the copper stem deeper in the lantern. |
| `procrastination` | 5 | 212 → 214 | Place the ribbon above the cord on the pile and remove a hidden pillow stripe. |
| `procrastination-b` | 4 | 164 → 164 | Thin and raise the lid over the left eye. Attach the violet seam to the pile. |
| `procrastination-c` | 6 | 168 → 166 | Attach the notch to the tilted seal pile and expose the rear copper cut. |
| `alarm` | 6 | 266 → 266 | Separate the hammer's frost sliver from the housing. |
| `comparison` | 7 | 328 → 328 | Inset the diamond into its frame. |
| `gloom` | 3 | 252 → 252 | Expose the glint on the raindrop. |

## Projections 2

| ID | Calls | Triangles before → after | Adjustment |
| --- | ---: | ---: | --- |
| `margin` | 3 | 294 → 294 | Anchor the lower inner paper edge more firmly. |
| `perfectionism` | 12 | 328 → 328 | Offset the rear diagonal from the face behind it. |
| `resentment` | 4 | 260 → 260 | Bring the seam to the front surface. |
| `rumination` | 3 | 260 → 260 | Shift the lower outer coil strip toward the rear edge. |
| `scarcity` | 5 | 258 → 258 | Lower the pale central stone to leave the eyes clear. |
| `second-guessing` | 6 | 308 → 312 | Lift the central diamond above the wood. |
| `undertow` | 5 | 296 → 296 | Bring the middle of the spill outward. |
| `noise` | 5 | 240 → 242 | Seat the violet tip deeper on the aerial. |
| `backlog` | 5 | 290 → 290 | Raise the blue slab at the top of the stack. |
| `dogma` | 3 | 306 → 306 | Move the upper cap stone toward the outer pillar. |
| `reactivity` | 5 | 292 → 292 | Bring the leaf surface forward. |
| `shoulds` | 3 | 266 → 266 | Recess both brace highlights toward the back. |
| `sulk` | 4 | 266 → 266 | Lift the cheek corners and bring them forward over the lower edge. |

## Projections 3

| ID | Calls | Triangles before → after | Adjustment |
| --- | ---: | ---: | --- |
| `dread` | 3 | 296 → 296 | Move the spine tip farther back. |
| `not-yet` | 3 | 304 → 306 | Bring the thin diamond to the front of the trowel. |
| `paralysis` | 4 | 312 → 312 | Expose the knot at the surface. |
| `tribunal` | 4 | 346 → 336 | Use one rear rail for the overlapping strips. Retain the eye and nose arrangement. |
| `burnout` | 11 | 288 → 288 | Attach the rear wax strip to the moving left arm. |
| `hall-of-mirrors` | 3 | 302 → 302 | Seat the long right edge closer to the frame. |
| `pretence` | 6 | 290 → 296 | Extend the cheek cuts to the outer mask surface. |
| `shortcut` | 6 | 238 → 236 | Narrow the hinge trim and seat it toward the post to clear the door leaf. |
| `spark` | 4 | 300 → 302 | Raise the buried chip on the left ear. |
| `cynicism` | 4 | 276 → 278 | Expose the right shoulder edge. |
| `isolation` | 3 | 320 → 324 | Reveal the ice bank and brow chips on both sides. |
| `numbness` | 3 | 300 → 308 | Bring the side rails forward and expose the rear crack. |
| `what-if` | 3 | 304 → 306 | Move the near paper edge outward. |

## Bosses 1

| ID | Calls | Triangles before → after | Adjustment |
| --- | ---: | ---: | --- |
| `resistance` | 18 | 512 → 512 | Separate lintel, lock, jamb panels and shoe faces. Seat joyful eyes inside the sockets and keep the lock intact. |
| `inertia` | 7 | 366 → 354 | Seat the eyes and grin on the face. Remove a buried cap accent. |
| `insatiable` | 8 | 452 → 454 | Clear the inhaling jaw with both eye layers. Raise the grin above the sill and adjust the tooth row. |
| `overwhelm` | 8 | 388 → 388 | Step the centre of the smile above the luminous core. |
| `hoard` | 7 | 434 → 434 | Fit eyes and smile to the mask above the clasp. |
| `downpour` | 12 | 418 → 408 | Back the grin with the bridge, keep corners forward and remove a buried crown chip. |
| `threshold-guardian` | 5 | 450 → 448 | Seat the smile below the nose and align the top lintel. |

## Bosses 2

| ID | Calls | Triangles before → after | Adjustment |
| --- | ---: | ---: | --- |
| `verdict` | 5 | 400 → 398 | Seat the grin clear of the lettering on the sheet. |
| `grudge` | 6 | 406 → 402 | Fit the sword jewel to its support and seat the smile. |
| `old-rule` | 5 | 366 → 358 | Remove a buried edge and separate the ruler trims. |
| `furnace` | 10 | 400 → 398 | Lift the grin clear of the firebox top. |
| `impostor` | 4 | 370 → 370 | Seat both cheeks in the mirror and retain all eight moving smile pieces. |
| `many-faces` | 4 | 578 → 576 | Offset the smile along each local face normal on all six rotating masks. |
| `shadow` | 14 | 344 → 344 | Separate chest facets from the attack cue and keep the smile on the hood joint. |

## Integration checks · #1376

With the shared pool on the QA branch, sample one actor at a time at half conversion
(hostile), full conversion (ally), 30% (injured ally) and zero (relapse). At full quality
the projections produce 17 tinted motes, 34 white stars, 11 white stars and zero respectively.
The bosses produce 26, 52, 16 and zero. Check the moving stars independently of body colour.

In a seeded room entered through Play with `?test&quality=qa`, stage eight projections.
At full conversion check 272 stars, then 56 at minimum quality and 272 on restoration.
At 30% check 88 stars, then zero on relapse. This is a staged rendering check in software.
Physical device performance and final art approval remain separate checks.
