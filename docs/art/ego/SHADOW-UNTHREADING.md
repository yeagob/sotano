# The room which no longer has to hold you

**Private implementation note; not a public release spoiler.** World/vessel, concept `jung`. Before the Shadow was welcomed, the room kept you and it apart. Afterwards, nothing is smashed in anger: the joints let go, and the same stones that held you can fall while you remain. No explosion, pickup shower, hurt colour, compulsory camera movement, screen flash, voice or title.

| seconds | sight | sound |
|---|---|---|
| 0–0.85 | Stillness; the first seam tightens at the player's feet. | A short 276/414 Hz thread (overtones of the Shadow's existing 69 Hz voice). |
| 0.85–4 | Ground releases outwards in an imperfect ring from the actual position; every piece keeps its atlas texture but contracts towards held-item size. | Near stone-bass, then a smaller distant answer. |
| 4–6.9 | Wall courses and exposed cover peel from below. Doors and missing cells are not patched shut. | Two separating pitches; a high, brittle onset leads the next movement. |
| 7–9 | Ceiling starts at its rim; the area over the player is the last to fall. The player can choose to look up. | One low impact followed by space, not hundreds of individual block sounds. |
| 9–10.8 | Silence, then the onward handoff. | Quiet 69 Hz and its fifth, resolving without a defeat fanfare. |

The opt-in reduced-motion variant is 4.8 s: local shrinking and a 0.4-block settle, no spin or flying particles, two cues. All sound goes through the game's existing effects bus. The score is not a progression clock. Pause must pause the real-time step; skip commits the same persisted transition once, while tearing down an abandoned game never commits it. This renderer does not write save data or change world occupancy.

## Integration

Snapshot before clearing room lighting. Use `collapseBounds(room)`, `world.get.bind(world)`, `scene`, existing `atlas`, player feet (not the eye or defeated boss). Pass `firelightAt: roomLight?.enabled ? roomLight.firelight.bind(roomLight) : undefined`; undefined means classic lighting. The snapshot takes already broken cells and torch attenuation into account. Stop showing the old scene once the transition takes over; use a short gentle live-world handoff if other actors or lighting don't match. Preserve the current look angles and normal device look inputs. Hold position/velocity, suppress world simulation, damage, actions, HUD and movement through the entire transition. Pace with real seconds, **not** world slow-time. The host owns the irreversible cave checkpoint and onward spawn. `onRevealCave` fires only for normal completion/skip, not on dispose.

One instanced draw, no point lights, no per-frame voxel scans and no saved debris. The awake moving-piece limit is 900 on PC and 400 on mobile: early pieces shrink into the void as later pieces release. The *intact* surfaces don't count as particles. On mobile adjacent matching blocks travel in cohorts; their texture still tiles per world block. The ordinary room mesh is not rendered underneath this geometry.

## Proof

`npm run typecheck`, `npx vitest run tests/ego-collapse*.test.ts tests/art.test.ts tests/art-content.test.ts`; `node tools/ego-collapse-proof/capture.mjs` generates seed 951 with the actual game generator, atlas and torch positions. Set `CHROMIUM_PATH` when a Chromium executable is already installed. Output in `.local/recordings/ego-collapse`; no screenshots or debug hooks enter a public build. This is a cinematic **component** capture, not a claim that the real nine-allies path or controller/touch handoff was traversed. Require that integration test before shipping.
