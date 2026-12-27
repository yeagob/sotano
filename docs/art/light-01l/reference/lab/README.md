# The Roots · Prism lab

Isolated art study against yeagob/sotano develop at 3d49443f6273f22276c9f73b35bc83f906d8ab19, package 0.6.1-dev. The published 0.6.0 build was never edited or profiled. This folder adds no imports to the game. It is an experiment, outside the shipping art ledger. No merge or deployment is needed.

## Run

Copy only lab/ next to package.json in a separate checkout at that revision. Run npm ci and npm run dev. Open /lab/ on the printed local URL. Drag to turn, choose the subject and surface and toggle pause and action. The default language is Spanish. Use /lab/?lang=en for English. The supplied offline viewer is also usable as-is with WebGL 2.

## Capture and verify

Use a fresh scratch checkout. Commands below write sibling folders ../out, ../shots and ../frames and may replace files with matching names. Install the project's Playwright browser and ffmpeg via npx playwright install chromium ffmpeg or set CHROME to a compatible executable. Run from the repository root.

~~~sh
node lab/offline.mjs
node lab/check-viewer.mjs
node lab/capture.mjs full
node lab/capture.mjs room
node lab/capture.mjs review
node lab/capture.mjs movie
ffmpeg -framerate 30 -i ../frames/f%04d.jpg -c:v libx264 -preset fast -crf 15 -pix_fmt yuv420p -movflags +faststart ../out/04-Movimiento.mp4
~~~

Each capture opens its own local Vite server and uses scripts/recording.mjs. The review run needs the room captures. It inserts the room strips under the game's own gallery filters, then exercises the controls. The movie uses fixed steps and browser-composited headings. The last ffmpeg command requires system ffmpeg with x264. The optional sibling panels.cjs uses Sharp and fonts Inter and Space Grotesk. Copy it to the parent of the checkout and run it there after full and room, with the out directory present.

## What was measured

- actor.js builds the default black tier with the same rigid batching switches as Enemies.buildView. Each experimental actor uses one opaque merged box mesh with six joint matrices, and one instanced pass of additive camera-facing quads for both lamps and motes. No scene lights are added. The opaque shader approximates crystal through UV-based stair steps, internal facets, reflection bands and a view-dependent highlight. It uses no scene colour sampling or transmission. Light mode removes boxed details and shades at vertices. Its selection is manual.
- room.js starts from /?sandbox=blank&lang=es. The room is floor 1, seed 42. Stage uses game.drawBackdrop at 75 degrees, eye height 1.62, fog 6–34. The statues are 2.95, 5.25 and 2.70 blocks along the view axis. The far camera is 15 blocks back with actors spread horizontally. Staged views exclude AI and the friendly light candidate. Live views use S.sb.spawn, eight fixed steps, a same-tick visual swap, then 240 steps sampled every six ticks. The swap is for a still. It does not install a permanent animation handler, and reloading resets the lab.
- shots/bench.json is the near run. extra/bench-far.json records the same protocol after stage(4,true) instead of stage(0). Stats arrays use study order 00, 01, 02, 03, 01L, then actor order Distraction, Resistance, Chirper. Timing arrays use 00, 01, 01L. Labeled current, Prism, Light from top to bottom in check-*.png. All times are elapsed milliseconds per frame, sequential batches with order rotated, one pixel readback per batch, three warm-ups then nine samples per variant. Timed frames include posing, render submission, the shared scene traversal and GPU synchronization on software WebGL. Excluded simulation, HUD, hands, capture encoding and initial shader compilation. This is not a mobile GPU result. In live.json each sample lists id, tier, state, pulse, x, y, z.
- The near room shot pairs are live0/live1. Separately, room0–4 are staged with common camera and yaw, including Light as room4. Shots in the supplementary plates use directed poses, not AI. No real-time performance claim follows from the 30 fps movie.
- No production signoff. Experimental violet overlaps Mind path colours, several bevels are subtexel, shader colour ramps go beyond the current husk values, and the silhouette may extend beyond the collision body. Test tiers, ally inversion, frost, hits, aggression cues, combat crowds and sustained thermal load before integration. A mobile LOD threshold, shared global mote cap, shared atlas and cross-actor instancing are proposals only. No new gameplay or persistence.

