# Optional daily reading room (#1261)

Up: [planned Roots work](README.md). Prototype only; not included in production. Rights and owner approval block activation.

- **Isaac:** a faint five-cell diagonal cross in the wall behind the first arrival hints at a quiet reward, not a required encounter.
- **Minecraft:** the plug uses two ordinary three-by-three layers of soft dirt. The first face's four corners and centre use dark dirt; the other four have the existing loam texture but dirt's breakability. The player can dig through normally.
- **Noita:** the clue and plug obey the ordinary voxel and block excavation rules. There are no new chains, hazards, pickups, rewards, unlocks or enemies.

## Layout and run compatibility

The entrance is directly behind the player after turning back from the southern descent, offset one block west to avoid overlapping the existing chakra wall. The page counter moves one row up only in this optional layout; the chakra wall, tutorial count, tutorial slots, reward lotteries, room graph and other floors are unchanged. The chamber occupies previously empty cells immediately north of the hall, with an 11 × 14 interior and five-block headroom. It is not allocated to the floor plan, so its existence does not introduce a new tutorial or combat room. A visual-only dressing id supplies the existing torch lighting implementation. The numbered panels face inward.

Geometry is deterministic, uses no RNG or map graph modifications, and is written last to the chamber's bounded footprint. The optional `dailyReadingRoom` run-generation input preserves legacy worlds and saved fingerprints when absent; it is not read from the date. A debug-only development preview is `?test&dailyRoomPreview&lang=es` (or `lang=en`). The flag marks the run debug; no real text is available in it. The release flag is deliberately false.

## Exact content and calendar

The wall reads the device's civil date, rather than a run clock. The January 1 lesson is 1, December 31 is 365. A leap year repeats lesson 59 on February 29 and resumes with lesson 60 on March 1 (owner confirmation pending). It displays civil day-of-year, lesson number and full date; as date/language changes, the wall refreshes. The panel order starts with the signboard at the far wall, the two panels beneath, then left wall top/bottom toward the entrance, then right wall in reverse. Positive intentions on panels use the existing full-screen reading view. Only the needed panels are shown.

The content loader accepts complete, separately verified editions for EN and ES only. It refuses missing permission metadata, wrong language/territory, or incomplete/misnumbered lesson lists. `src/content/daily-reading.ts` currently bundles **no** editions. No external fetch or scraping, translation or AI adaptation is implemented. Nothing protected is included in Git, the build, preview, fixtures, logs or tests. Development-only synthetic fixtures explicitly say they are layout tests, not lessons.

Pages are deterministically split into contiguous source substrings at natural whitespace boundaries; concatenating all pages and remainder exactly reproduces the source. Layout could require an extract: stop at a complete word boundary, show the excerpt status separately (never introduce words into the lesson text), and retain the untouched remainder. There are 18 numbered positions; do not silently discard any text or publish an excerpt without the owner's review.

## Activation gate

1. Obtain explicit written rights-holder permission for the chosen English and Spanish editions, game use and world-wide digital distribution, including source-code/asset redistribution implications of an open-source repository. Confirm platform constraints separately.
2. Record the verified permission reference, edition and language for each source outside public Git if it contains private information. Verify the complete 365 lessons and original wording against the approved source. Do not copy any content to public Git unless the grant covers that distribution.
3. Populate the approved content pack using precisely the licensed text and distribution strategy. Re-run all pagination/room/readability tests with only authorized content and validate long lessons at desktop/mobile sizes.
4. Obtain owner approval before switching `DAILY_READING_RELEASE_ENABLED` on, updating production docs and merging. Never turn it on because an ordinary dev preview passed.

Source: `src/world/daily-reading-room.ts`, `src/world/floor.ts`, `src/content/daily-reading.ts`, `src/render/daily-reading-wall.ts`, `src/game/game.ts`, `src/save/run-snapshot.ts`. Tests: `tests/daily-reading-room.test.ts`, `tests/save-run-snapshot.test.ts`. Policy information: https://acim.org/es/permissions-policy/ and https://acim.org/permissions-faqs/ .

## Verification checkpoint

Typecheck, changelog check, production build and 63 focused tests passed on the first implementation. Legacy/easy Roots layouts were compared voxel by voxel and their other floors/rewards remained identical. The browser test is prepared as `node scripts/test-daily-reading-browser.mjs`, optionally with `CHROMIUM_EXECUTABLE` pointing to an installed Chromium. It records a local run and screenshots in `.local/recordings/daily-reading-room/`. Visual QA has **not** passed: the cloud's Chromium executable is absent, installing Playwright's headless shell returned HTTP 403, and the separate cloud browser could not connect to the local game server. Re-run the script on an environment with working WebGL/Chromium before marking the PR ready. No public game deployment was attempted.

The marked dirt and soft-loam alias reuse existing atlas tiles. After the source-stamp regression caught the changed definitions, the base and candidate procedural atlases were compared with the same local `@napi-rs/canvas` rasterizer: 128×256 RGBA buffers were byte-identical (SHA-256 `3ca37ef3d1957c143bf63b385ff4b6b7fff00eebba6e9cb04872ebaa62600c9f`). The existing baked PNG was not changed; the source stamp was updated accordingly. The canonical Chromium `npm run atlas:check` remains pending with visual QA.
