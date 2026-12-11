# The place between the two floors

This is a new passage after the approved Mirror Hall crumble, not changes to that crumble. No stars, planets, speech or flash. The focal shape is a broad fold in the dark with thin cold-water and lava undertones: the material of the destination is already glancing off the traveller. Look remains free; feet still do not move on the ground.

* **0–1.65 s:** low ripples wrap across the void, distinct from a sky or interstellar horizon. A pair of detuned gentle tones appears in opposite sides of the stereo field.
* **1.65–4.6 s:** actual cave surfaces reveal. Near terrain's real voxel faces gather into their native location, synchronized per real cell; the far tunnel unrolls as a silhouette with its normal atlas, lighting and fog. Ice and lava come from the resident cave, not a tracing or a duplicate floor.
* **4.6–5.8 s:** only when the picture is fully assembled does the camera settle 2.2 blocks onto the valid pad. Then the existing stone landing sound plays and the game can give the controls back.
* **6.15 s:** all original mesh materials are restored. Motion-reduced mode is 3.75 s, no ripple movement or moving rubble, same sequencing and no more than a 2.2-block local descent. It retains the normal rock landing cue.

The host preloads the real entrance using `rt.view.update(entry.z)`, does not simulate enemies while travelling, protects free camera and suppresses movement and actions. It validates existing collision and commits the safe entrance save, including if interrupted by navigation/reload. The effect transports neither inventory nor player state; Continue loads the safe dock directly, even if the player left while suspended. `EgoCaveDissolve` is a distinct optional ending mode: with progress 0 to 1 from an actual story release, local faces drift *upward* while the distant strata recede. Dispose before throwing away that cave geometry. The host owns the final-scene handoff and light, not this shader.

No extra terrain draw, physics, frame-by-frame geometry updates or terrain cloning. During arrival there is one backdrop draw and a uniform clock. Narrow snapshots only annotate vertices in chunks overlapping a 14.4-block radius (11.2 on low detail); the original terrain data and atlas stay intact. All colours are palette tokens.

`node tools/ego-arrival-proof/capture.mjs` uses Vite and Chromium to render the real cave shader from seed 951 with native Web Audio. Set `CHROMIUM_PATH` when needed. These are isolated component proofs; integration must exercise the real Shadow unlock and safe landing from the player's entry point.
