---
name: sotano-art
description: The art bar for The Roots, Vessel Light. Use it EVERY time a proposal generates or changes anything the player sees - blocks, textures, enemies and projections, bosses, items and icons, HUD, particles, lighting, colour, hands, shards, seams, animation. It applies the art guide (docs/art/ART-GUIDE.md), the binding ledger (docs/art/DECISIONS.md), the five pillars, the meaning test and the gallery gate. Also use sotano-feature (quality bar), sotano-docs and sotano-lore.
---

# The Roots art skill (Vessel Light)

Every visual proposal goes through this checklist before it is built. Nothing new the player sees ships without passing it. The owner's rule: *nothing is added again that does not have this finish.*

Source of truth, in order: [DECISIONS.md](../../../docs/art/DECISIONS.md) (the ledger, final numbers), [ART-GUIDE.md](../../../docs/art/ART-GUIDE.md) (the reading guide), then the feedback log below.

## 0. Who draws (owner, 2026-10-27)

**Every art element is made by a dedicated agent running Opus 5.5 or Astra 6.2** (`claude-opus-5-5`, spawned with `model: "opus"`, or `gpt-6.2-astra`), never by the main session in passing. The owner may choose either model for a task; both are authorized to make the visual decisions and proposals for that assignment. This covers every element the player can see: characters, projections, inhabitants, presences, bosses, blocks and scenery, textures, icons, the HUD, particles, lighting, colour and hands. The main session briefs the agent with this skill, the guide and the ledger, and reviews what comes back against the gate in §3.

## 1. Before you draw anything

For the public cover and derived assets, use the [Umbral branding guide](../../../docs/art/BRANDING.md).
It also describes the stone and room reference for #501 and #502. Key art is not proof that those
changes have shipped, and a technique from the cover does not override the art ledger.

1. **Name the side.** World / vessel, the player's light, or projection (ART-GUIDE §2). The side fixes colour, value and glow.
2. **Name the meaning.** One sentence in the story's voice and a `concept:` id from [CONCEPTS.md](../../../docs/lore/CONCEPTS.md). No concept means decoration: cut it or find its meaning.
3. **Name what the intention does to it.** It breaks, cracks, frees, lights or repairs; or it is a fixed point with a stated reason (bedrock, the house).
4. **Check the reserved colours.** Gold is only the light and repair. Red is only life. Cold is only the projections'. Path hues are only the player's. Skin tones are never on a projection.

## 2. Build rules (all must hold)

- **Colours come only from `palette.ts` tokens.** No hex literal in content, renderers or CSS.
- **One shading model.** Every cube is unlit and baked. No scene lights. Glow is emissive texels, halos, or the light pool.
- **16 texels per block** for everything. Creature boxes are whole texels; joints are pivots.
- **Projections:** the host room's pattern, never its value. Dark husk (body L* ≤ 14, cold rim) or pale husk (≥ host + 20 L*, ≥ 55). One family eye: a 2 × 2 `cold.white` light in a socket. A 0.4 s telegraph on three channels. A release, not a kill, with a shard. A sound that resolves.
- **Gentle:** nothing flashes faster than 3 Hz; full-screen effects obey the flash budget; the HUD never distorts to express a mood; no gore; no panic simulation on the player.
- **Paths and chakras:** always with their glyph (paths ⬟ ■ ● ◆ ▲; chakras root ■, sacral ●, solar ▲, heart ◆, throat ⬡, third eye ◉, crown ⬟, `src/content/chakras.ts`). Pairs keep ΔE ≥ 20 under colour-blindness simulation.
- **Shape before colour.** Player shots are round; hostile shots are cubes or ✗.

## 3. The gate (before you say it is done)

1. Run the tests: `npm run typecheck && npm test` (`tests/art.test.ts` once it exists).
2. Capture it deterministically in `?gallery` (the section and the parameters) in colour, greyscale and the three colour-blindness filters, and at distance (20 blocks in fog). Attach the captures.
3. Pass the meaning test: (a) what does it stand for, (b) which side, (c) what does the intention do to it, (d) does it read with no text, (e) would someone who lives this pattern feel seen rather than mocked.
4. Check the red lines in ART-GUIDE §11: no sacred names or symbols, no mental-health imagery, no gore, no family as enemy, no copying from Minecraft, Isaac or Noita.
5. If it is a projection: write `need`, `touching`, `glyph` (unique), the four face frames and the release clip. If you cannot write the touching moment, go back to the need.
6. If the change adds or alters any text the player reads, follow [sotano-i18n](../sotano-i18n/SKILL.md).
7. Document it in the same change ([sotano-docs](../sotano-docs/SKILL.md)).

## 4. When the owner gives feedback

Append the lesson to the log below, and update the ledger if a ruling changes. Ask the owner when taste, story or scope is unclear.

## 5. Feedback log (append, newest last)

*Owner feedback:*

- **Round 1 of the art pass (2026-10-26):** the enemies have no personality, soul or meaning; the current look is a Minecraft texture pack. The fix is one system with one meaning, not prettier textures.
- **Owner decisions (2026-10-26):** the Tree of Life is the literal map of the generated world; the run seed is shown and read as an I Ching hexagram; the carried light is called **shards** (*lascas*), a nod to the Cosmere.

*Lessons from the debate (2026-10-26, not yet tested by the owner):*

- **A human silhouette breaks "patterns, never people"**: the Inner Critic read as a naked salmon man. Projections are objects and patterns, never bodies.
- **Panic's red body with green eyes fails for colour-blind players and disappears in fog**: every projection needs a value that holds against its floor.
- **Warm light is earned**: the world's glow is the player's. Projections never throw warm light; light held inside them is captive.

*Owner feedback, round 2 (2026-10-26):*

- **Review everything against the guide, fix what strays, and put the captures in the guide.** Done in ART-GUIDE §15. Lessons: (1) the gate catches real problems the eye misses (five colours in one icon, two silhouettes 98 % alike, an icon that read as the Critic's ✗); always run `tests/art-content.test.ts` and look at `?gallery`; (2) the pane must be visible for honest captures (a hidden pane returns stale frames); (3) freeze the simulation, not the renderer, when capturing a moment.
- **Zero hex outside `palette.ts` is the baseline now**: the ratchet is empty, so any new literal fails the build.
- **Dedicated art agent** (2026-10-27, owner): every art element, from characters to scenery, is made by a dedicated Opus 5.5 agent, briefed with this skill and the guide, and checked against the gate before it ships (§0).
- **Floors built from different things (2026-10-27, owner):** the first five floors all looked alike. Lesson: floors must differ in what they are built from, not only in fog: each floor gets its own wall, floor and trim materials with their own ramps (DECISIONS §6.5).

*Owner feedback, round 3 (2026-10-27):*

- **"Several wood textures are very bad, dirt is so-so, the bombs are very ugly; brick and obsidian are very good."** Lessons: (1) wood reads from structure, not colour: frames, slats, butt joints, knots, bark crevices and end grain; flat bands in a wood ramp read as nothing; (2) vertical stripes on any tile read as boards whatever the ramp, so a stone door frame needs blocks, not grain; (3) a four-way cross of light on a cube face reads as the Critic's ✗; (4) a timer can break the 3 Hz rule unseen (the fused bomb blinked at 8 and 16 Hz): check every `Math.floor(time * k)` that toggles visibility; (5) a thing the player picks up and drops should be the same model in both states (the seed), not a model in the hand and a textured cube on the floor.

*Owner issue #47 (2026-10-29): "Enemy attacks look like particles: damage must read red, particles pale blue-white."*

- **What hurts is red once it lands and yellow while it warns, and it is decided by what the strike can do**, not by its shape or the move's name (`harms` in `src/enemies/attacks.ts`). A warning that deals no damage itself but announces a blow that does (a charge's aim line, a slam's landing mark) is yellow (`attack.warn.*`), and the blow it announces turns red when it lands. A pull, and a field that only slows or mutes, stay pale.
- **Particles are never red**, even when a red attack throws them: sparks, rising motes, dust and impact chips are the pale ramp (`cold.white`, `cold.body`).
- **When an owner rule collides with a ledger ruling** (here: red is life), amend the ledger in the same change, measure the new colour against the reserved ones (ΔE ≥ 20 from `life.heart`, ruling §3.12 rule 2) and say so in the report. Never invent a hue quietly.
- **The cold ramp is the decoration ramp.** Omen motes moved from `cold.dim` to `cold.body` and `cold.white`, so a spawn warning never reads as a hit.

*Owner ruling (2026-10-31, issue #47 follow-up): "attacks that deal damage stay RED when they are live. Warnings (avisos: anything that telegraphs an attack before it lands) must be YELLOW, not red. Particles and decoration stay pale blue-white. Non-damaging things stay as they are."*

- **A warning is yellow, a blow is red.** The warning of a hurting attack (its telegraph, aim line, landing mark, inhale ring, reach ring) is `attack.warn.base` (`#EEE33C`, the reach ring `attack.warn.dim`). Only the live blow and hostile shots are `attack.red.base`. Yellow was chosen as lemon, not the player's gold, so it stays ΔE ≥ 20 from every `light.*` token; the warning tokens sit outside the `light.*` namespace.
- **Measure the warning colour against the gold and the cold.** Under deuteranopia the warning yellow is ΔE 14 from `light.gold`: the warning is told apart by brightness and size, not hue alone. Say so in the report, and never drop a warning below the contrast floor on the grey floors.
- **Omens are not attack warnings.** A spawn omen warns of a projection's arrival, not of a blow, so its motes stay pale. Owner to confirm if a spawn warning should turn yellow too.
*Issue #46, Craving (Ansia) clipping, blinking and clicking (2026-10-31, owner):* a socket that sits exactly on a face of another box flickers (z-fighting) and reads as clipping through the top. Lesson: a dark inlay on a face is a depth offset (`inlay` on the model part), never a coplanar box, and a breath or a pulse runs on a clock that never resets. A sound that repeats starts from silence and swells in (`attack` in `sfx.ts` noise), never at full level on its first sample.

*Owner rulings, sky wave 4 and 5 (2026-11-06):* a positive missile is the white bomb (§7.8); the spirit ring stays a dark frame on the light deck (§10.7); the Sun's entrance stays a flat field and the Earth gets continents (`docs/art/sky/totality.md`); Pixelify Sans is approved, not yet added (§10.2). Lesson: when a gate leaves a look to the owner ("reads as flat", "reads as a dark frame"), record the ruling in the ledger and the part page the same day, and mark what is decided but not built (the continents) so the next art pass picks it up.

*Owner request (2026-11-30): "a more beautiful, radiant, bright Sun that lights its surroundings and feels like fire."* It supersedes the flat-field ruling for the Sun's look (`docs/art/sky/totality.md` §5). Lessons: (1) fire reads from a value ramp (white-hot core, pale yellow, orange limb, ember outside) and from motion of shape (tongues that stretch and thin), not from a flickering opacity: animate sizes on periods of 2 s or more and keep opacity still; (2) the fire ramp is the player's light ramp's kin, so measure every step against all of `light.*`, not only gold, and say where it sits close (body to `light.hot`); (3) on an unlit sphere, stepped layers on a plane that faces the eye, scaled to the limb as seen, give a disc depth at every distance.

*Owner ruling (2026-12-03, #484 and #304):* a dedicated Opus 5.5 or Astra 6.2 agent may make visual proposals. Keep the first menu small over the live scene and show the build. Carry the hierarchy of Practices into other screens. A bomb needs a round body and a legible fuse in both polarities at phone size.

*Owner feedback, 2026-12-04, UI branding:* the owner chose the threshold descent scene as the main promotional direction and the carved block wordmark, symbol and button from the strata study. Remove foreground cubical plants and noisy orange moss that read like broken geometry; keep the roots, arches and stone. The tree in the strata image is an early-game secret, so reserve that image for a special or secret promotion. Later photoreal variants drift too far from the game's voxel style. Lesson: separate scene reference from identity reference, protect story reveals in first-contact art, and preserve clean block silhouettes.

*Owner feedback, 2026-12-04, bomb glyph:* the first HUD redraw still looked too flat. Make the shell rounder while keeping the bent fuse, polarity contrast, and legibility at phone size.
- **2026-12-06 (light, #502):** a hologram or any light the player reads is warm, never cyan (cold is the projections'). Light needs a visible source. Corners must not cut. Record every light ruling in `docs/art/LIGHTING.md` and follow `sotano-lighting`.
- **Crafting stations (#292):** keep the complete glass-bulb, copper-pipe and condenser silhouette together across two cells. Cooking needs its own readable vessel, not a cut-off half of the distillery. Review both in their actual rooms.
