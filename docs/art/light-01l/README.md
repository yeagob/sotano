# 01L · one creature at a time

[Active checklist](CATALOGUE.md) · [Original study](reference/README.md) · [Tracking issue](https://github.com/yeagob/sotano/issues/1259) · [Draft PR](https://github.com/yeagob/sotano/pull/1260)

Santiago selected the lightweight look. The first wave is Distraction, Resistance and Chirper, one per lane. The original studies remain frozen. The owner requested parallel lanes coordinated from the single canonical branch. Each model must pass independent QA and explicit owner review before approval. Keep the issue open across individual pull requests.

## Contents

- [Workflow and clipping gate](#workflow-and-clipping-gate) · line 12
- [Deferred design, no runtime switch](#deferred-design-no-runtime-switch) · line 20

## Workflow and clipping gate

1. Read the existing encounter document and model. Identify the pattern, the player's response, the silhouette, the eye or signal, and the threat window. Preserve stable IDs, facts in the bestiary, proportions, collision bodies, attack timing, signals and faction rules. Freeze a baseline from the parent commit in the viewer only. Keep the game free of duplicate historical models.
2. Design in texels. Draw a section through each eye, its socket and each adjacent cheek. A physically seated socket must step clear of the shell on both axes. Give lenses a measurable buried rear and visible front. Never depend on polygon offset to hide coincident shells. A deliberate attachment has rear contact, a loose chip has an authored gap. Document either. Evaluate transformed corners, including tilted tips and tier marks.
3. Test every pair of boxes for overlapping coplanar faces. Sweep a full turn at neutral, high and low elevations. Include front, back, both profiles, both three-quarter views and close shots of both seams. Check silhouettes in motion through wind-up, strike, recovery and return. Under positive scaling a real clearance remains positive. For independent joints also sweep extrema and in-between poses. Check near and far, default and high contrast, damage, frost, tier shapes, conversion and relapse. Inspect for z-fighting, detached decoration, penetrations and hidden tells. Preserve failed examples separately from the frozen study.
4. Use the same game builder in the turntable and real seeded sandbox. Save before/after shots, performance counters and exact commands. Keep recordings and their metadata local. Name original media in the authorized archive. Run typecheck, focused tests and the project suite before integration. Treat software timings separately from GPU evidence. Stop for Ian's QA and Santiago's review. An approved direction is not approval of a specific model.
5. Update the row, totals, source paths, branch, SHA, PR, evidence and next action. Lanes may continue with their next reserved IDs before the owner's review. See [handoff](HANDOFF.md) for reservation and serialized update rules. Do not auto-merge or deploy.

## Deferred design, no runtime switch

Prism and Nocturnal Core are the preferred higher-fidelity references. Consider them on desktop first, with Carved as a lower priority study. Optional visual variations by difficulty must preserve timing and existing tier cues. Do not change difficulty or balance. Keep the archived designs separate from shipped assets.

A later quality profile could time a small representative draw after shaders warm during loading. Sample sustained frame time and resolution, respect reduced motion and a manual override, fall back to the lightweight option on uncertainty. Consider ambient shading, existing dynamic-light slots, material, distance LOD and particle caps together. Validate on low-end phones and desktops under thermal load before choosing thresholds. No probing, automatic quality selection or new global lighting is enabled by this pilot.
