# Adaptive graphics for The Roots · V2

Up to [Feel](README.md) · [Engineering audit and thresholds](../../../architecture/ADAPTIVE-GRAPHICS.md) · [Review](../../../reviews/adaptive-graphics.md)

**Status: built, device evidence pending** · [Issue #1341](https://github.com/yeagob/sotano/issues/1341) · Santiago enabled it for every player on 2026-12-31. The behaviour is in [HUD, Graphics settings](../../built/feel/HUD.md#graphics-settings) and [the implementation](../../../architecture/ADAPTIVE-GRAPHICS.md#qa-implementation-and-evidence). This page keeps the approved proposal and the device checks that are still open.

Santiago wants the next development cycle to adapt graphics to each device by default, using the loading screen, the introduction and play to spot sustained drops, while keeping the player in control.

| Responsibility | Record |
|---|---|
| Proposal owner / decision | Astra / Santiago (yeagob) |
| Baseline | [develop after #1340](https://github.com/yeagob/sotano/commit/1f39e1f8efd6f3a18869eb0d3689250a390017d9) · `1f39e1f8efd6f3a18869eb0d3689250a390017d9` |
| Branch | `feature/1341-adaptive-graphics` · isolated QA, outside releases 0.7.1 and 0.7.2 |
| Prior work | [Graphics #109](https://github.com/yeagob/sotano/issues/109), [deep floors #520](https://github.com/yeagob/sotano/issues/520), [Diamond Castle #1060](https://github.com/yeagob/sotano/issues/1060), [test counter #1079](https://github.com/yeagob/sotano/issues/1079) |

## Approved direction

**Recommend V2 with two independent ways to recover time.** First, remove avoidable drawing, upload and material-scan work without changing what the player sees. Then let Auto adjust pixel cost or decorative work independently according to the observed bottleneck. Keep whichever adjustment helps in comparable play. All durations, profiles and success thresholds below are trial parameters. No hardware improvement has been measured for this proposal.

| Alternative | What the player gains | Tradeoff |
|---|---|---|
| [V1 · resolution only](https://github.com/yeagob/sotano/blob/13b5873b86d93192e0bf260c2d177eaf3d5e9d50/docs/design/not-built/feel/ADAPTIVE-GRAPHICS.md) | Straightforward fallback with six seconds of confirmation | No reduction at 1×, limited benefit when the CPU is busy. Keep as a comparison. |
| **V2 · targeted adaptation** | Earlier relief after two severe or three moderate seconds of valid play. A 1× display can benefit. A busy CPU can get help without softening the image. | Requires per-scene validation and independent controls. Recommended for the next development cycle. |
| Fixed low preset | Predictable performance settings from launch for players who prefer them | Can sacrifice detail where the game already runs well. Offer it as a manual choice. |

## Proposed profile targets

The QA version isolates each step. Balanced retains the current wind count while simplifying the sky. Performance caps wind at 12 and Minimum at 6. All three preserve the current particle density and trim until visual and timing evidence supports a separate change.

| Profile | Internal scale | Exterior presentation | Decorative work only |
|---|---|---|---|
| Full | 100% | Current sky and wind defaults | Current amount and detail |
| Balanced | 90% | Simple sky and at most 12 mountain wind strokes | 75% of approved cosmetic particles |
| Performance | 80% | Simple sky and up to 12 strokes | 50% of approved particles, simplified distant trim where verified |
| Minimum | 75% | Simple sky and up to 6 strokes | 25% of approved particles, same protected silhouettes and cues |

Percentages apply to today's capped resolution. The proposed floor is 0.75× device-independent resolution with at least 360 internal pixels on the short side when the original buffer allows it. A 1920 × 1080 display at 1× could therefore render at 1440 × 810, about 44% fewer pixels. That arithmetic gives no guarantee of a corresponding FPS gain. Small windows retain their available baseline. Protect native HUD and input coordinates.

**Auto is on by default.** The rows describe manual presets and limits. Auto can mix columns and changes only one verified control per trial. Start from Full unless the player has chosen a lower ceiling or settled intro and title measurements justify a provisional reduction. Recheck that choice against actual gameplay. Never delay startup, reduce quality because of a download or penalize a skipped intro. A one-off stall cannot trigger a step.

- In a busy room with many chests, reduce redundant draw submissions across all profiles. If presentation work still dominates, test less decorative packing while retaining full resolution. If physics dominates and no safe visual change helps, stop adjusting.
- On a high-density phone with slow outdoor frames, test one resolution step or an applicable sky simplification. Coarse-pointer devices already use simplified sky and wind. Skip work already saved. Performance may still be limited by heat or browser power restrictions.
- On a very limited device, aim first for stable 30 FPS. Permit a descent to Minimum only through confirmed improvements or a manual choice. At the floor, hold steady and record the unresolved bottleneck for diagnosis. Never cut the number or sensing range of enemies, remove cover, shorten terrain visibility or change collision, simulation or save behavior.
- After each trial, verify improvement in comparable play and restore the previous choice if it fails. After 15 healthy seconds, try one step back toward the chosen ceiling. Freeze a failed step for a minute. Do not alternate presets every time the camera turns.

## From the player's seat

- In **Options → Graphics**, keep two simple controls. **Adaptive quality** is on by default. **Maximum quality** defaults to Full. Turning Auto off applies the chosen fixed **Quality** profile and cancels trials. Full with Auto off provides the familiar appearance. Keep finer diagnostics in the test bench.
- Show a short explanation and the effective scale and decoration level only in that menu. If the device floor collapses choices, expose only distinct sizes and explain the limit. The setting affects 3D detail. Text, menus, pointer targets, map size, field of view, brightness and existing light choices stay as selected. Edits outrank pending changes. No gameplay popups, flashing indicators, repetitive announcements or audio during automatic adjustments.
- Keep the existing switch semantics and focus order, localized names and state, visible focus, keyboard and mouse, gamepad and landscape touch. Use English and Spanish catalogs and existing user-initiated control feedback. Respect reduced motion, portrait blocking, contrast, safe areas and scrolling at small heights. Never reveal hidden touch lighting controls.

## Preserve the art and the game

Use [01L Light](../../../art/light-01l/README.md) and its approved individual models as the reference. The deferred Prism and Nocturnal Core directions are potential desktop studies, outside this automatic ladder. In particular, keep the already playable [Prism transformation](../../built/creatures/README.md) (#1315), its three impact stages, damage retreat, fourth-hit ascent and motes legible at every allowed scale. No substitution of reference art. Follow [the art guide](../../../art/ART-GUIDE.md) and [lighting ledger](../../../art/LIGHTING.md). Preserve silhouettes, eyes, holes, warm/cold polarity, tier cues, attacks, pickups, puzzle clues and seams near and far.

Keep identical world and gameplay rules at every scale. Never change physics, collision, clocks, input, enemy count, simulation, reach, fog, visibility, random decisions, progression or saves. A graphics bottleneck that survives the minimum safe profile warrants a focused investigation like #1060.

## Delivery after approval

1. **Measure only.** Reconfirm the branch against current development before code. Add the phase sampler and local test diagnostics behind a disabled adjustment switch. Establish paired measurements through the real startup and play routes. Keep all existing settings and rendering untouched.
2. **Reduce baseline work.** Validate chest batching outside Diamond Castle, partial buffer uploads and material registration individually. Keep only measured parity improvements. These benefit every profile without an automatic downgrade.
3. **Enable manual profiles for QA.** Test scales down to 75% at 1×, sky and wind controls, then decorative packing. Treat distant trim, active light loop changes and speculative scheduling as separate experiments. Keep them disabled unless their own tests show useful savings. Do not rebuild assets during play.
4. **Observe before acting.** Replay timestamps, then record what Auto would choose with writes disabled. Verify initial choices, sustained drops, CPU vs GPU attribution, cap handling, interruptions, manual overrides and restoration.
5. **Limited trial.** Compare automatic on/off under the same conditions. Allow only reviewed controls and floors. Obtain Ian's visual QA and Santiago's decision on the captures and device results. Enable by default only after the gates below pass. Update built design, architecture, settings documentation, test bench, lighting evidence as applicable and the future issue changelog fragment with the code.

## Evidence required before shipping

| Gate | Trial and proposed pass criteria |
|---|---|
| Natural entry | From a cold URL and then a warm reload, verify the four milestones, intro played and skipped, title, Options, New Game, pause, Continue and realm return. Preserve retry, offline failure and unavailable WebGL handling. No extra scene, draw or delay. Across ≥ 10 paired launches per device class, median time to interactive within 5% of baseline. |
| Real devices | Desktop integrated and discrete graphics at 1× and high density, 60 and 120+ Hz, a mid/low Android phone in Chrome and an iPhone in Safari, including power saving, rotation, backgrounding and ≥ 15 min warm play. Record actual observed cadence, viewport, buffer, browser, power mode and heat conditions. Emulation and software rendering cover behavior only. |
| Routes | Match seed, generation, save, camera route, settings and build. Include the Roots in darkness, deep floors with many practices (#520), many cubes, Diamond Castle approach (#1060), outdoor streaming, sky, combat with 01L and Prism, and transitions. Alternate Auto off/on, ≥ 3 paired 90 s active runs per heavy route. Report per-device p50/p95/worst ms, missed fraction, eligible seconds, changes and reversals. Keep raw stalls alongside filtered traces. |
| Attribution | Compare current behavior, each parity improvement in isolation, the V1 scale-only policy and V2 on the same build with independent switches. Alternate AB/BA order. Compare V2 with and without each lever at identical resolution. Include non-desert chests, sparse and dense debris, moving between rooms, a mostly sky view and an indoor control. Measure the first 15 s of play separately from steady state. |
| Performance | Seek 60 FPS desktop and 30–60 mobile within observed cadence. Require ≥ 10% lower paired median p95 frame time or ≥ 10 percentage points fewer missed frames on a pixel-heavy route and separately on a CPU presentation-heavy route at fixed resolution. The other metric must stay within +5% relative or +2 points respectively. Compare with the original baseline and publish the difference against V1. Require improvement in at least two of three pairs. Retest noisy results. |
| Cost of each control | Require the expected counter to fall and ≥ 0.5 ms lower p95 targeted work or ≥ 5% better p95 frame time on its eligible workload. No healthy-route p95 regression above 5%, no repeated cuts on stable capped traces. Target ≤ 0.2 ms p95 sampler and policy cost. Reject unproven controls. Record device-level results including losses. |
| Stability | Zero lost input, unreadable tells, blank frames, new errors, save differences in matched deterministic traces or leaks over ten realm round trips. Test context loss and resume, blocked storage, a device change while paused and long sessions. Compare matched near/far, movement, high-contrast and greyscale views. Keep captures and metadata local. |

**Rollback.** Disable Auto and select Full for the original appearance. Each optimization and the controller need independent build switches so a regression can restore the old render path, including sizing, without rewriting preferences or saved runs. Stop on context churn, a missing tell, an unintended sightline, simulation divergence, a save mismatch or repeated regressions. Revert the affected change independently.

## Remaining release decision

- Accept the proposed 75% minimum at 1× for device trials, subject to the short-side floor, Ian's visual QA and Santiago's approval of the actual captures?
