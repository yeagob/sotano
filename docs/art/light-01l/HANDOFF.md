# 01L — shared handoff after quota stop (2026-12-24)

Canonical branch: `feature/1259-light-distraction` (historical name, now all three lanes), draft PR #1260 to develop, open issue #1259. Base develop `3d49443f6273f22276c9f73b35bc83f906d8ab19`. This checkpoint preserves incomplete work, not approved or ready to merge.

- Frozen references: `reference/README.md`, `SHA256SUMS`, `CONTENTS.tsv`. Original seven files in owner's Library; source, images, measurements mirrored in repo. Do not edit.
- Canonical state: `CATALOGUE.md`, 67 IDs: 40 projections, 14 bosses, 13 beings. Its totals line and its Active records table are the only state source. Beings README is a historical inventory, not a second tracker.
- First wave: Distraction, Resistance and Chirper are integrated on this branch and await the owner's review. All three set `surface: '01L'`, which batches the rigid parts and bakes the facets for projections, bosses and beings alike, and seats the eye halo so the socket never cuts it.
- Later waves: the Active records table lists every reserved and proposed ID. Generic QA scripts live in `tools/creature-viewer/qa/` and shared clearance checks in `tests/helpers/light-model.ts`.
- **Another environment working in parallel:** fetch this branch, take the first ID of a family that has no row in Active records, push its reservation row alone, and only then start work.
- Viewer: `tools/creature-viewer/{index.html,studio.js,prepare.mjs,offline.mjs,room.js,check.mjs,before.ts,entries/}`. The owner-private ChatGPT Site revision 1 is deprecated and retained only as historical reference. Use the Claude V2 viewer from the canonical branch for all current reviews; do not update or direct new work to V1. V1 does not prove new proposals are live. The canonical viewer opens with 01L only and keeps earlier models under Anteriores. Build it with `node tools/creature-viewer/offline.mjs`, which writes `.local/Visor-01L.html`, and use it for the current review in the Claude V2 viewer. Share real screenshots in the owner’s private chat; no automatic Vercel deployments, no production release. Viewer URL is shared privately with owner.

## Coordination across environments · 24 Dec 16:00 CET

The Dot delivered `critic`, `hoard` and `delver`, approved by the owner, and then released its other reservations when its quota ended. Catalogue rows are the asynchronous ownership locks: check current remote HEAD, reserve before editing, synchronize with the coordinator, and never overwrite another lane's files. The Dot coordinator publishes one checkpoint per candidate in this same branch and posts meaningful status updates to issue #1259. The owner now requests real screenshots in the private chat, in addition to the V2 viewer. Use the catalogue as the only state source.

## Shared parallel workflow

One canonical remote branch and one status catalogue. Three agents may run concurrently in distinct git worktrees (temporary local branches or detached checkpoints), not independent long-lived histories. Each fetches canonical HEAD and reserves the first free IDs in its lane, at most three at a time. Coordinator serializes pushes to canonical branch. Each agent edits only `src/content/<family>/<id>*`, focused test and `tools/creature-viewer/entries/<family>/<id>.ts` (model-specific QA file if needed). Never edit shared material/renderer, catalogue, version or viewer core concurrently; submit shared changes to coordinator. Use current glob-based entry contract. Each candidate checkpoint must integrate cleanly based on current canonical HEAD; fetch and reconcile before integrating. No forced pushes, duplicate IDs, or overwriting others. Coordinate across environments through this file, issue and remote tree, not private chat logs.

Every status update records stable ID, family, owner/state, base SHA, checkpoint SHA, source paths, viewer revision, clipping QA, performance/test evidence, approval and next action in single catalogue. Use shared vocabulary: Pending → Reserved → In progress → Proposed (WIP) → QA → Awaiting owner → Approved → Integrated. Check for already-started/approved IDs before reserving. Keep issue open with pointer and counts. Only coordinator writes common status; other agents report row data. Run focused tests, typecheck, real sandbox and independent clipping review; publish each proposed model only to same private viewer once reviewable. The owner allowed lanes to advance without waiting (2026-12-24). Approval per model still precedes the merge and is never inferred. Full suite and real-device performance review before release. Do not merge this draft into develop or main until authorized.

## Next action

1. Finish the reserved IDs and integrate one commit per ID.
2. The owner reviews in a private Claude copy of this viewer (V2, updated by the Claude integrator after each wave). The old ChatGPT Site V1 is historical and must not be used for new reviews.
3. Collect the owner's decision per model in the catalogue.
4. Reserve the next IDs. After approval, recapture that ID's bestiary plate and book images and update its look in `docs/design/built/`.

## Second pass: motion and motes

Started on 2026-12-24 at the owner's request. Rules, technique and the state of each ID are in [MOTION](MOTION.md). The owner's own ideas:

- **Furnace:** give off smoke.
- **Old Rule:** the ruler should strike and work as a weapon.
- **Grudge:** the blades stuck in its back should move, or be thrown at the player.
- **Every other boss:** look for one special animation of its own.
- **Shoulds:** the metronome needle should swing on its telegraph.
- **Perfectionism:** a broken plate should visibly fall off.

Projections must stay on the half-texel grid (`tests/art-content.test.ts`). A new palette token needs `npm run atlas:bake`. Never merge this draft without the owner's authorization.


## 0.6.1 test candidate · 2026-12-26

The owner approved in principle the existing animation and particle proposals, and requested preparation of a test version. This is a pinned candidate, not a change to the canonical lane reservations: `1dfb6a402a69a10046c307c40367624ea0ecdb60` (art), `a4f99d086abd8ba11a4707765a3f0367e7031a18` (Develop), combined into GitHub's clean merge tree `adadd1cb9f4217ef854e0be1176eb0ad579fad53` on `feature/1259-light-integration`. All 67 catalogue models use 01L, 39 IDs have model-specific moving joints wired into the runtime (14 bosses, 10 beings, 15 projections); the remaining 28 use the shared 01L face/mood rig and existing base movement, but have no model-specific motion. The prior 8 In progress and 20 Free motion rows remain untouched and pending in #1259. The 39 existing motion proposals are the only motion work covered by this candidate; no future work is presumed approved. Model approval is already recorded in CATALOGUE. The canonical `feature/1259-light-distraction` remains unchanged for continued independent work. Combined CI and device QA remain release gates. This branch is candidate-only until the integration PR is merged; do not close #1259 or release to Main from this branch.
