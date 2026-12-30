# Prisma · Bosses 2

[Prisma guide](README.md) · [Issue #1375](https://github.com/yeagob/sotano/issues/1375)

Owner: Sol 6.2 · worktree lane J2 · `feature/1375-prisma-j2` · base `d0d63dbf`.

These seven art variants are built from the existing 01L rigs. A separate local contrast or surface colour never changes a hitbox, rule, drop, eye telegraph, stage, lifetime, or collision. The integration owns the common progression, face animation and sparks; this lane owns the boss silhouette and visible material after crystallisation. Palette tokens only, no light sources.

| ID | Clear read | Moving parts retained | Status |
| --- | --- | --- | --- |
| `grudge` | Verdigris seams emerge through the accumulated sediment; the original tusks and lodged objects remain. Relaxed mouth under the paired eyes. | sword, arrow | Art + rig checked |
| `old-rule` | A bevelled amethyst slate; the original chalk marks and measuring ruler survive. The old straight mouth becomes a smile. | ruler | Art + rig checked |
| `verdict` | A blue, cut-stone bench. The features remain clear beside the gavel and the moving written verdict. | gavel, sheet | Art + rig checked |
| `furnace` | Copper glass catches a highlight around the old kiln, without adding glow to the firing chamber. A short arc sits between the eyes and grate. | flue, door, needle | Art + rig checked |
| `impostor` | A low-gold mirror frame with two facets on the existing animated mask. The design keeps the theatrical mask while the main eyes can show genuine delight. | smile | Art + rig checked |
| `many-faces` | Violet quartz on the central block; each revolving mask gets a small smile independently so none hide when it spins. | dance; all six orbiting masks | Art + rig checked |
| `shadow` | Amethyst edges on the familiar hood, two smiling eyes where the face was empty. The chest's tell stays straight and separate. | hood, cast, all named limbs | Art + rig checked |

The focused tests verify all original named attachments and original motion frames, distinct looks, palette tokens, fixed bounds on draw calls and triangles, and the special Shadow face. No combat or finale gameplay is modified in this lane. Commit and live render evidence are recorded in #1375 at integration.

## Verification

- Lane commit `2dae795`: 8/8 variant tests and TypeScript check. The seven original rig suites plus the variant suite passed 50/50 before the Grudge face polish. The polish does not change boxes named by any animation.
- Viewer capture `.local/recordings/prisma-j2/2026-12-30_170601_face-studio-check/`: 77 frames across all seven bosses. Each ran through 01L, 25/50/75/100% crystal, side/rear checks and the reversal back to 01L. Zero JavaScript or WebGL errors. The two evidence plates use 0/50/100% from this capture.
- Real-room render `.local/recordings/prisma-j2/2026-12-30_170038_siete-jefes-luz-real/`: seed `4EAAAZGP`, floor-one Aqueduct, four room lights, 720 × 405. Real camera and shaders; scripted progress and poses. Grudge before its final smile polish, Old Rule, Verdict, Furnace, and Impostor completed all steps with zero WebGL errors. Many Faces reached the full front and side views, but a screenshot timeout cut off the pass before its rear view and Shadow. This was not a playthrough.
- Integrated selection `.local/recordings/prisma-1375-j2/2026-12-30_170618_integrated-bosses-progressive/` (Prisma integration worktree, core at `84cba59` plus the J1 QA note): all nine progress checkpoints passed for the polished Grudge, Many Faces, and Shadow, with the old and crystal rigs reporting identical clocks. Same seed and live Aqueduct room lights. Actual connected render path, scripted health and movement, no combat claim. PNG plates and run metadata are kept out of Git.

## Impostor · joy revision

The owner rejected the first flat mask expression on 30 December. The new articulated glass smile opens broadly in a U, with rising ends, a pale lip highlight and small reflective cheeks. It keeps the original articulated mask identity, the original smile pivot and the reveal/flip animation. Unlike the prior rigid grin, positive joy and the trapezoidal eyes read together as a happy face. The original 01L model is unchanged; only the full-Prisma mask geometry is replaced, and its blend is reversible. No added lights.
- Revision `cdab248`: 13/13 focused tests, TypeScript green. Recorded under the current common Prisma renderer (`3bf6a69`, with the proposal data loaded for the comparison) in `.local/recordings/prisma-1375-j2/2026-12-30_171818_impostor-happy-mask-revision/`. Same game room, camera, four lights and idle pose for the original, previous Prisma and revised Prisma, then eight reversible checkpoints. Zero JS/WebGL errors and matched animation clocks.
