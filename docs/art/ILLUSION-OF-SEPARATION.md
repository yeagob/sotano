# The illusion of separation (floor 10)
A shell that mistakes its shards for separate beings. Two face plates never quite meet.
The need is to be held without being broken. If approached instead of struck, the
guarded brow opens, the bar disappears and the last projection listens. Its sign
is a single vertical seam interrupted at the two eyes; the halves open rather than
bleed or shatter. Blackened iron and deep oxide-red facets, a single white glint per socket. No skin or teeth. True pointed thorns comb out of the three-dimensional silhouette,
including the forward fan, the sides and both diagonals.

**Staging.** Cave-local +Z approach. The cave supplies the stairs and last platform
at (0,10,1008). The front collision plane at z=1011 accepts an avatar CENTRE within
x ±2.25, y 12 ±1.4, swept from the platform side. Only feed real avatar movement,
not warps/loads, missiles or camera rays. Place the sculpture at its default anchor
(EGO_TOUCH). Mesh updates and cooldowns use seconds; dispose when exiting.
Use active final-chunk simulation for combat. Query reinforcementCount(living,free)
on the same budget as all cave residents. Mark replenishments unrewarded, and stop
hostile simulation and damage on contact, **before** showing the first response.
The encounter does not own player HP, weapon firing, or save persistence.
Negative shots give diminishing returns towards 50% health. Positive shots do nothing.

**Four frames.** Watchful (two angled shutters); listening (softened inner brows and
level gaze); speaking (a dark mouth cavity opens, no synced brightness or sound);
release (the plates open outwards and the night between them becomes light).
The bounce into suspension lasts 1.15 s; the figure then listens indefinitely.
For each of 20 dialogue beats set beat=0..9 and speaking only while line reveals.
Reduced motion keeps quills, gaze and brows still between beats. At the final choice,
finishDialogue starts a 2.8 s smooth release; the engine's full-screen light should
use a single ramp, not repeated flashes. On the first transition to sun, place avatar
on the genuine final Sun platform with the presentation-only deity orbit.
Never set actual deity victories. Do not send debug/gallery wins to persistence.

**Visual verification.** The standalone WebGL fixture uses the same batched sculpture
as the runtime, no mock image. Inspect near, 20-block fog, oblique, speaking and release
views. Also check it in the strict mobile viewport with the real dialogue UI and
physical player/cave. Passing standalone tests does not establish those checks.
