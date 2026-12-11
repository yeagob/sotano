# The Roots: loading and CrazyGames resubmission gate

Up: [Testing](README.md) · [Realms](../architecture/REALMS.md)

## Candidate scope

1. Measure the cold start. Ship real boot progress and a baked atlas with matching pixels and a procedural fallback.
2. Profile Continue separately. Replace the nested 3D resume preview with a static view or the title backdrop, preserving saves and Continue itself. Compare peak native process memory and context losses, not just JavaScript heap.
3. Start with a conservative backing resolution on constrained devices, then adapt visual resolution and the mesh budget based on frame measurements. Keep HUD resolution, physics, RNG, collision, saves and puzzle visibility unchanged.
4. Prime the required nearby meshes first. Move nonessential images and exterior setup out of the critical path. For stairs, the tree and distant zones, preload before the boundary; only show the loading overlay if critical collision/visual data is not ready. Preserve the deterministic order of reservations and save replay. Avoid sparse voxel storage unless native-memory evidence justifies it.

## Test matrix for the same candidate SHA

| Group | Required checks |
|---|---|
| Automated | Build, typecheck, unit suite, atlas pixel parity, stage ordering, missing module and atlas, WebGL unavailable, reduced motion, retry, no instrumentation in shipped bundle. |
| First visit | No account, cold caches, at least five trials/device and network condition. Record bytes, median/p90 navigation-to-menu, click-to-first movement/cast, first reward, and first minute long frames. Repeat warm; report failures separately. |
| Devices | Chrome and Edge, a 4 GB Chromebook, modest physical Android Chrome, physical iPhone Safari and tablet. Test platform iframe and fullscreen, touch and keyboard as appropriate. For mobile landscape, test starting in portrait then rotating, safe areas, interruption/resume and audio recovery. |
| Continue and transitions | Fresh run and a saved run from earlier generation; reload, continue, and re-enter across the Roots, lower stairs, tree/exterior, Heaven, dimension and Ego. Check physics and collision before exposing inputs, no progress bar left visible at 100%, no save loss, no growing renderer/DOM/worker counts across ten trips. |
| Platform checks | Run the exact ZIP in the Developer Portal QA preview on real devices via its QR/link; browser emulation is supplementary. Check platform iframe sizes, English UI, landscape-only declaration until portrait gameplay works, no custom fullscreen or external ads/login in the portal build, allowed secondary community links, relative package paths. |

Initial engineering goal (not CrazyGames' pass mark): materially improve cold first input vs. the prior build on the same hardware; no freezes, launch failures or busted saves on enabled devices. Keep the whole portal package within the mobile 20 MB target where feasible (without the SDK, total bundle size is counted; Basic limit is 50 MB). Keep unused marketing exports and music masters out of the portal ZIP, not the repository.

## Resubmission

- Treat the previous Basic Launch as closed. The FAQ limits a restart to the first seven days. It does allow a **new submission** after genuine improvements. Do not remove the previous record or submit a clone to reset scoring.
- CrazyGames' main site is 13+ and its FAQ flags content aimed at kids during initial QA; it also lists a separate kids site without monetization. Be accurate about The Roots' intended audience and confirm the eligible destination with CrazyGames before submission, once the owner approves contact. Do not reclassify the audience to get through QA.
- Confirm the package/hash, test evidence, covers, supported devices, age fit and release authorization before submission. No platform logos in announcements until the build is actually available there.
- Monitor the next Basic Launch funnel and scores by desktop/mobile: starts, first minute, average playtime, D1 and CTR. Compare against the original 8/20 desktop and 6/20 mobile, not just faster boot. Private QA cannot prove real-player retention.

Primary sources: [Technical](https://docs.crazygames.com/requirements/technical/), [Gameplay](https://docs.crazygames.com/requirements/gameplay/), [Basic Launch](https://docs.crazygames.com/resources/basic-launch-metrics/), [FAQ](https://docs.crazygames.com/faq/).
