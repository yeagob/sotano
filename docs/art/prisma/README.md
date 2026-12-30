# Prisma — crystallising projections and bosses (#1375)

Owner decision, 2026-12-30: adopt Sol 6.2's motion study (local reference `d300f28c59b0938a220782a7b5f0dd2729a305ea`, `prototype/prisma-sol62`). The subject is the same being, learning to become happy and crystalline, not a new character. The transformation is reversible, with uninterrupted rigs, facial joy and progressive sparks. All 40 projection IDs (including the split forms) and 14 boss IDs are covered. The Sun ascent uses the full crystalline form of each projection or boss on the existing roster; it does not change the roster, creatures or deities.

## Work allocation

| Lane | Source | Handoff and individual IDs | State |
| --- | --- | --- | --- |
| P1 | `src/content/prisma/projections-1.ts` | [14 projections](projections-1.md) | Modelled; focused QA |
| P2 | `src/content/prisma/projections-2.ts` | [13 projections](projections-2.md) | Modelled; focused QA |
| P3 | `src/content/prisma/projections-3.ts` | [13 projections](projections-3.md) | Modelled; focused QA |
| J1 | `src/content/prisma/bosses-1.ts` | [7 bosses](bosses-1.md) | Modelled; focused QA |
| J2 | `src/content/prisma/bosses-2.ts` | [7 bosses](bosses-2.md) | Modelled; focused QA |

See the [final model review](polish.md) for per-ID adjustments, mesh costs and shared particle checks.

## Shared renderer

`src/content/prisma/index.ts` combines the five disjoint dictionaries. `src/render/prisma-conversion.ts` keeps the approved 01L model until positive intention fills the upper half of the existing polarity bar. A lazily built Prisma model follows its original joints and gaze. A complementary three-dimensional cell mask, based on the Sol reference and transcendence system, gradually admits crystalline facets without alpha blending two bodies. At full conversion only the Prisma body draws. At zero its added particles and model are hidden. The progress target is derived from the actual combat bar, with a visual-only ally health high-water mark to ensure damage above conversion health also reduces the finish. After reload the target is inferred from restored faction and health; no new save fields. No combat values, collision, RNG, loot, world generation or new light sources change. Before the owner approves integration, verify the existing polarity, attack cues and old saves, mobile and crowded rooms, and the final ascent in the actual game.

`Face` uses the same eye geometry and motion, with joy continuously interpolated from the same amount. The crystal layer mirrors the existing blink, gaze and joint poses. The body light is limited by the existing authored palette; the Sol facets compress high values and use distance-sensitive texture details. The sparkle cloud is bounded (34 projection, 52 boss), a single points draw per visible subject, hidden outside 20 blocks and when reduced motion is requested. The Ego cave's high-count instanced hostile batch is unchanged. The final ascent draws the non-colliding companion's full Prisma model and joy with the same finish; old white treatment remains for Beings of Imagination only.

No release or merge is authorised until review. See [issue #1375](https://github.com/yeagob/sotano/issues/1375) for exact branch and checkpoint progress.

Owner refinement, 17:09 CET: replace the old whitish ally body with the identity-coloured crystal. All sparkles and specular glints read white; an ally-only white edge/corner cue remains while the body regresses under damage. A hostile partially crystallised being has no ally rim. This rule also applies during the final ascent.

Validation: the directed real Acueducto session verified 24 actual intention collisions across Burnout, Shortcut and Spark, including reversal; no WebGL/JS errors. In a separate directed Totality ascent at 87%, the real CompanionView drew Distraction, Doubt, Grudge and Shadow fully crystalline, with Panda and Rootling unchanged. It was not a full playthrough. The combined nine focused files passed 257 tests before the white-cue update; the 28 updated conversion/ascent tests passed afterwards. Hardware frame time remains unverified.

Owner refinement, 17:18 CET (supersedes 17:09 white-rim decision): no whitening of bodies, borders or material reflections. Retain the original Sol crystalline colour. Friendly entities show white star-shaped moving motes, including when damaged; the small captive-colour transition sparks are not the friendly sign. The owner approved the ascent composition. Eight bosses require more expressive happiness: Impostor, Inertia, Insatiable, Downpour, Hoard, Overwhelm, Threshold Guardian and Resistance.
