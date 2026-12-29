# Adaptive graphics · design review

Up to [Reviews](README.md) · [Engineering proposal](../architecture/ADAPTIVE-GRAPHICS.md) · [Player decision](../design/not-built/feel/ADAPTIVE-GRAPHICS.md)

**Status: proposal** · [#1341](https://github.com/yeagob/sotano/issues/1341) · Baseline `1f39e1f8efd6f3a18869eb0d3689250a390017d9`. The following rulings apply to the plan only. Santiago's approval and physical-device validation are pending.

The engineer proposed passive measurement with a reversible resolution trial. An independent architect reviewed the proposal against the entry and render paths. A mediator checked each finding against the code and the player's interests. The engineer incorporated the following changes.

| Architect finding | Mediator ruling | Resolution in the proposal |
|---|---|---|
| High · The boot observer could run forever in the gallery or lab because both return before the first normal draw. | Now | Exclude both modes at entry. Guarantee idempotent disposal on every exit including failed imports. Check observer count at handoff and early return. |
| High · A phase change or a full write quota could strand a trial at reduced quality. | Now | Reserve a restore before a trial, retain the last confirmed rung and restore within current viewport limits at the next safe draw. A manual choice wins. |
| High · At a device pixel ratio of 1, all proposed scales collapse to the same size. | Disclose now. Study lower resolution later. | Show the limitation in the approval decision. Require separate real-device review of movement, text, distant cues, 01L and Prism before allowing 90% below native. |
| Medium · Millisecond bins cannot distinguish fractional refresh rates. | Now | Use exact elapsed time and interval counts for cadence, raw comparisons for thresholds and approximate histogram percentiles only for diagnostics. |
| Medium · Later FOV or lighting changes could lose Auto off. Two writers reconstruct the record. | Now | Update both writers and the reader. Guard unsupported versions. Round-trip unrelated edits and missing brightness. |

**Additional mediator finding.** `Game.shutter` leaves photo mode before `takePendingPhoto` captures the image. Protect the waiting period and the capture interval from sampling and automatic resizes. Verify the delayed shot and album entry at each effective scale.
