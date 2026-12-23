# The Roots: loading and CrazyGames resubmission gate

Up: [Testing](README.md) · [Realms](../architecture/REALMS.md)

## Candidate scope

1. Measure the cold start. Ship real boot progress and a baked atlas with matching pixels and a procedural fallback.
2. Profile Continue separately. The nested 3D resume preview was replaced by the title backdrop (#839), preserving saves and Continue itself. Compare peak native process memory and context losses, not just JavaScript heap.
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

## Dedicated 0.6.0 distribution

The owner requested a separate upload branch, `release/crazygames-0.6.0`, based on stable Main tag `v0.6.0` (not Develop). It does not merge into Main or Develop and it does not deploy to Vercel. All ordinary builds retain their original behaviors. Keep this release branch as a record. For a future approved version, branch from that stable tag, cherry-pick the portal changes, review the new links/fullscreen/SDK/asset paths and rerun this checklist; do not merge the portal branch into the public web release.

- `npm run build:crazygames` emits `dist-crazygames/` with relative paths. Its HTML transformation removes analytics, standalone SEO/canonical metadata and all outgoing promotional links (including donations, source/bug/social links), except a title Share control when a verified CrazyGames game-page URL exists. It suppresses the news interstitial and its outbound links, leaving the title's New Game directly available.
- The portal owns fullscreen. No custom button is instantiated, and neither the main game nor the Dimension makes an automatic fullscreen request. Keyboard/pointer lock and touch input remain normal.
- No portal SDK, ad or new tracking is added in Basic Launch. Without SDK locale, English is the initial fallback; an explicit language choice still works. The 11 px minimum is enforced for the small status badges, while the existing menu typography is unchanged.
- The listing's actual public URL is not verified yet. Until it is, the unconfirmed share destination is omitted: title link-share is absent, photo share includes its local-language caption and image only, the panel PNG has the same frame and no domain footer, and a seed copies its code rather than the standalone replay URL. Do not copy the iframe asset URL. When CrazyGames provides a verified live public game page, set `CRAZYGAMES_GAME_URL` to that exact HTTPS CrazyGames game page before rebuilding; never guess a slug. Verify the public page separately. The existing web/Itch behavior, links and save format are unchanged.
- Upload a ZIP whose root contains index.html, dimension.html, assets, audio, book, fonts and other game files, not a parent directory. The dedicated build prunes only known unused marketing/SEO/news exports. The build rejects over 1,500 files or 50 MB (conservative uncompressed total with no SDK); it warns above 20 MB, the stricter mobile-homepage eligibility threshold. Do not claim that threshold based on compressed ZIP size.

Verification commands:
```sh
npm run typecheck
npx vitest run tests/crazygames-distribution.test.ts tests/site-share.test.ts tests/photo-share.test.ts tests/panel-share.test.ts tests/fullscreen.test.ts tests/controls.test.ts tests/news.test.ts
npx vitest run --mode crazygames tests/crazygames-distribution.test.ts
npm run build:crazygames
```

Local frame testing is supplementary; the actual Developer Portal preview and physical-device matrix remain the release gates. Do not infer the old QA rejection reason from the link/fullscreen fixes. The portal's resubmission pause does not authorize submission before it reopens.
