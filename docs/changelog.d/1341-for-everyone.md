### #1341 — Adaptive quality for everyone

- **Adaptive quality (src/render/quality-policy.ts)**: when play slows down, the game lowers one thing at a time, keeps it only if it helps, and gives it back once play is smooth. It is on by default on desktop and touch, and a device that already runs well sees no change.
- **Fewer decorations when it helps (src/render/adornments.ts)**: room plants, rubble and stonework, the giant tree's details and the castles' furnishings are now part of what can be reduced.
- **Options, Graphics (src/game/hud.ts)**: a switch for adaptive quality and four quality levels, in English and Spanish.

Issue: https://github.com/yeagob/sotano/issues/1341

#### Deployment notes

- No environment, save-format or world-generation change. The graphics record `the-roots.settings` may gain the optional fields `adaptiveQuality` and `graphicsProfile`, which older builds ignore.
- **How to verify**: Options, Graphics shows Adaptive quality set to On.
- **Rollback**: a player can turn it off in Options, or open the game with `?quality=off`. For everyone, set `qualityOn` to `false` in `src/render/quality-flags.ts` and redeploy.
