# Adaptive graphics · design review · V2

Up to [Reviews](README.md) · [Engineering proposal](../architecture/ADAPTIVE-GRAPHICS.md) · [Player decision](../design/not-built/feel/ADAPTIVE-GRAPHICS.md)

**Status: QA only** · [#1341](https://github.com/yeagob/sotano/issues/1341) · Baseline `1f39e1f8efd6f3a18869eb0d3689250a390017d9`. The following rulings apply to the plan only. Santiago approved the V2 trial. Physical-device validation remains pending.

## Implementation review

Corrections from the independent review include skipping equivalent coarse-pointer wind settings, matching scene class, draws and triangles across trials, and probing a cold 40 FPS cadence once. A successful 40 to 45 FPS probe now admits a later sustained fall to 20 FPS. A fixed-step Game trace with seed 1341 compared graphics edits against the ordinary path, including block edits, a chest and a projection. The full snapshots matched after normalizing the run identifier. The [test bench](../testing/TEST-BENCH.md#adaptive-graphics) includes a fresh uninterrupted Auto route. See [engineering evidence](../architecture/ADAPTIVE-GRAPHICS.md#qa-implementation-and-evidence) for costs, exclusions and rollout limits.


## QA evidence

- Chromium with SwiftShader reached `dreamLoading`, `dream`, `title` and `play` with no initial preference edit on seed S2AA-AABL. The loading suite covered cold start, saving and continuing, mobile iframe rotation and touch in Spanish, procedural fallback, module retry and missing WebGL. The floor yielded 75% at 1024 × 640 and 92% at 844 × 390 on 1× emulated screens. A touch CSS rule constrained the Spanish switch, so QA now sizes it to content and checks the button text fits.
- The stock sandbox check encountered old reports and an unavailable retired fixture (`aim-last-gained`, #997). It was stopped. In a separate Chromium comparison, the 166 active `S.sb.lab` reports from 1f39e1f8 and the branch matched in the same order with zero thrown errors. Each side reused its own game session. This verifies ordinary sandbox parity only. It does not establish that the stored isolated reports are current.
- The feature branch and a scratch tree checked against Develop at 7be328f5 passed type checking and the 98 targeted tests. Counting the renderer frame number before and after the hands pass avoids editing the render condition changed by #1364.
- Review remains open for real desktop GPUs, Android and iPhone, power saving and thermal behavior, input and photo checks, 01L, Prism/Core, near and distant art and the paired frame-time gates. The browser checks establish function only. No production activation, release or deployment.

## V2 · CPU and GPU work

[Previous proposal and review](https://github.com/yeagob/sotano/blob/13b5873b86d93192e0bf260c2d177eaf3d5e9d50/docs/reviews/adaptive-graphics.md) · The engineer proposed a faster response, independent resolution and decorative trials, plus lossless work reduction. The architect and mediator reviewed this revision against the existing game paths. These are design rulings. No performance trial has run.

| Architect finding | Mediator ruling | Resolution in V2 |
|---|---|---|
| High · A 30 FPS dream and title can share a bottleneck on a 60 Hz panel. | Now | Treat the cap as provisional. Conflicting faster clean loading windows or a high pixel workload can justify one reversible test in real play. Honor a true cap after a failed test. |
| High · A two-step startup downgrade or nested trial could leave an unverified setting. | Now | Start at most one step below the confirmed ceiling on one axis. Budget three writes for provisional, return and possible confirmation. Restore on interruption or timeout. No nested trials. |
| Medium · Driver waits can masquerade as CPU work. | Now | Separate non-submission wall time from world and hands submissions. Permit one bounded resolution test when submission dominates and no applicable CPU control exists. Suppress repeats on failure. |

The 1× limitation identified in V1 changes in V2. Sub-native resolution is part of the proposed trial, gated by short-side size, real-device legibility and owner review. The other V1 protections carry forward.

## V1 · original rulings

The engineer proposed passive measurement with a reversible resolution trial. An independent architect reviewed the proposal against the entry and render paths. A mediator checked each finding against the code and the player's interests. The engineer incorporated the following changes.

| Architect finding | Mediator ruling | Resolution in the proposal |
|---|---|---|
| High · The boot observer could run forever in the gallery or lab because both return before the first normal draw. | Now | Exclude both modes at entry. Guarantee idempotent disposal on every exit including failed imports. Check observer count at handoff and early return. |
| High · A phase change or a full write quota could strand a trial at reduced quality. | Now | Reserve a restore before a trial, retain the last confirmed rung and restore within current viewport limits at the next safe draw. A manual choice wins. |
| High · At a device pixel ratio of 1, all proposed scales collapse to the same size. | Disclose now. Study lower resolution later. | Show the limitation in the approval decision. Require separate real-device review of movement, text, distant cues, 01L and Prism before allowing 90% below native. |
| Medium · Millisecond bins cannot distinguish fractional refresh rates. | Now | Use exact elapsed time and interval counts for cadence, raw comparisons for thresholds and approximate histogram percentiles only for diagnostics. |
| Medium · Later FOV or lighting changes could lose Auto off. Two writers reconstruct the record. | Now | Update both writers and the reader. Guard unsupported versions. Round-trip unrelated edits and missing brightness. |

**Additional mediator finding.** `Game.shutter` leaves photo mode before `takePendingPhoto` captures the image. Protect the waiting period and the capture interval from sampling and automatic resizes. Verify the delayed shot and album entry at each effective scale.
