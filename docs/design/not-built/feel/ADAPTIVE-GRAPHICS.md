# Adaptive graphics for The Roots

Up to [Feel](README.md) · [Engineering audit and thresholds](../../../architecture/ADAPTIVE-GRAPHICS.md) · [Review](../../../reviews/adaptive-graphics.md)

**Status: proposal** · [Issue #1341](https://github.com/yeagob/sotano/issues/1341) · Awaiting Santiago's approval before implementation.

Santiago wants the next development cycle to adapt graphics to each device by default, using the loading screen, the introduction and play to spot sustained drops, while keeping the player in control.

| Responsibility | Record |
|---|---|
| Proposal owner / decision | Astra / Santiago (yeagob) |
| Baseline | [develop after #1340](https://github.com/yeagob/sotano/commit/1f39e1f8efd6f3a18869eb0d3689250a390017d9) · `1f39e1f8efd6f3a18869eb0d3689250a390017d9` |
| Branch | `feature/1341-adaptive-graphics` · documentation only, outside release 0.7.1 |
| Prior work | [Graphics #109](https://github.com/yeagob/sotano/issues/109), [deep floors #520](https://github.com/yeagob/sotano/issues/520), [Diamond Castle #1060](https://github.com/yeagob/sotano/issues/1060), [test counter #1079](https://github.com/yeagob/sotano/issues/1079) |

## Decision requested

**Recommend automatic internal resolution with a manual ceiling.** Start at today's quality. If ordinary play stays slow for at least six seconds, try one small change. Keep it only when the next comparable stretch improves. Recover one step after at least thirty healthy seconds. Skipping the dream, a single explosion, switching tabs or waiting for Continue must never cost quality. There is no calibration screen, extra benchmark, forced wait or new loading step.

| Alternative | Benefit | Cost and recommendation |
|---|---|---|
| Fixed presets by device type | Simple to explain and test | Touch support predicts controls poorly as a proxy for graphics capacity. Fixed profiles miss heat and changing workloads. Keep fixed scale as a manual choice. |
| **Automatic scale only** | Reduces the number of pixels drawn while preserving world content and controls | Helps primarily on devices limited by pixel work. Start here. A busy CPU or many draw calls can need a separate fix. |
| Change lights, materials, particles and distances together | Might reach additional bottlenecks | Harder to attribute gains, risks hiding cues or changing visual identity. Revisit one measured lever at a time after the first trial. |

## From the player's seat

- Open **Options → Graphics** from the title or pause menu. Add **Adaptive quality** (on by default) and **Maximum render scale** (100%, 90%, 80% of today's capped resolution). With automatic quality off, relabel the latter **Render scale** and apply that fixed choice. Turning off cancels any trial and restores the selected scale immediately at a safe draw. Returning to Auto starts with fresh evidence.
- Show a short explanation and the effective scale only in that menu. If the device floor collapses choices, expose only distinct sizes and explain the limit. The setting affects 3D detail. Text, menus, pointer targets, map size, field of view, brightness and existing light choices stay as selected. Edits outrank pending changes. No gameplay popups, flashing indicators, repetitive announcements or audio during automatic adjustments.
- Keep the existing switch semantics and focus order, localized names and state, visible focus, keyboard and mouse, gamepad and landscape touch. Use English and Spanish catalogs and existing user-initiated control feedback. Respect reduced motion, portrait blocking, contrast, safe areas and scrolling at small heights. Never reveal hidden touch lighting controls.
- A high-density phone with a capped ratio of 2 could move to 1.8 then 1.6. A laptop at ratio 1 would keep its current detail throughout v1. At that density, consider a **separate** 90% sub-native test only after side-by-side approval. No device is assigned lower art quality because of its inputs.

## Preserve the art and the game

Use [01L Light](../../../art/light-01l/README.md) and its approved individual models as the reference. The deferred Prism and Nocturnal Core directions are potential desktop studies, outside this automatic ladder. In particular, keep the already playable [Prism transformation](../../built/creatures/README.md) (#1315), its three impact stages, damage retreat, fourth-hit ascent and motes legible at every allowed scale. No substitution of reference art. Follow [the art guide](../../../art/ART-GUIDE.md) and [lighting ledger](../../../art/LIGHTING.md). Preserve silhouettes, eyes, holes, warm/cold polarity, tier cues, attacks, pickups, puzzle clues and seams near and far.

Keep identical world and gameplay rules at every scale. Never change physics, collision, clocks, input, enemy count, simulation, reach, fog, visibility, random decisions, progression or saves. A graphics bottleneck that survives the minimum safe scale warrants a focused investigation like #1060.

## Delivery after approval

1. **Measure only.** Reconfirm the branch against current development before code. Add the phase sampler and local test diagnostics behind a disabled adjustment switch. Establish paired measurements through the real startup and play routes. Keep all existing settings and rendering untouched.
2. **Manual control.** Add validated preferences, one renderer size owner and localized menu controls. Compare all fixed scales at the same seed and viewpoints, including a real photo. Reject any rung that obscures a cue. No new presets for assets.
3. **Observe decisions.** Feed deterministic traces and then live play into the controller with writes disabled. Check reasons, exclusions, cap detection and reversals. Resolve false positives before enabling changes on test devices.
4. **Limited trial.** Compare automatic on/off under the same conditions. Allow only reviewed rungs. Obtain Ian's visual QA and Santiago's decision on the captures and device results. Enable by default only after the gates below pass. Update built design, architecture, settings documentation, test bench, lighting evidence as applicable and the future issue changelog fragment with the code.

## Evidence required before shipping

| Gate | Trial and proposed pass criteria |
|---|---|
| Natural entry | From a cold URL and then a warm reload, verify the four milestones, intro played and skipped, title, Options, New Game, pause, Continue and realm return. Preserve retry, offline failure and unavailable WebGL handling. No extra scene, draw or delay. Across ≥ 10 paired launches per device class, median time to interactive within 5% of baseline. |
| Real devices | Desktop integrated and discrete graphics at 1× and high density, 60 and 120+ Hz, a mid/low Android phone in Chrome and an iPhone in Safari, including power saving, rotation, backgrounding and ≥ 15 min warm play. Record actual observed cadence, viewport, buffer, browser, power mode and heat conditions. Emulation and software rendering cover behavior only. |
| Routes | Match seed, generation, save, camera route, settings and build. Include the Roots in darkness, deep floors with many practices (#520), many cubes, Diamond Castle approach (#1060), outdoor streaming, sky, combat with 01L and Prism, and transitions. Alternate Auto off/on, ≥ 3 paired 90 s active runs per heavy route. Report per-device p50/p95/worst ms, missed fraction, eligible seconds, changes and reversals. Keep raw stalls alongside filtered traces. |
| Performance | Seek 60 FPS desktop and 30–60 mobile within observed cadence. On a confirmed pixel-limited route require ≥ 10% lower paired median p95 ms or ≥ 10 percentage points fewer missed frames, with the other measure within 5% relative or 2 points respectively. Healthy-route p95 regression ≤ 5%, no unsolicited drops on stable capped traces. Target ≤ 0.2 ms p95 sampling and decision cost, no per-frame heap growth or new context. Report failures per device. |
| Stability | Zero lost input, unreadable tells, blank frames, new errors, save differences in matched deterministic traces or leaks over ten realm round trips. Test context loss and resume, blocked storage, a device change while paused and long sessions. Compare matched near/far, movement, high-contrast and greyscale views. Keep captures and metadata local. |

**Rollback.** A player can disable Auto and select 100%. A build switch must bypass measurement and changes and restore the old sizing path even for saved preferences. Disable on crashes, context churn, sustained regressions, missing cues or mismatched saves. If necessary revert the isolated implementation changes. Optional settings remain inert. No world, run or generation migration is needed.

## Open questions for Santiago

- Approve the resolution-only first step, with recovery and a manual ceiling, before any runtime work?
- Keep the first trial at or above one sample per CSS pixel, with sub-native rendering at ratio 1 reserved for a separately reviewed study?
