# The Roots art direction: DECISIONS (binding ledger)

### Central temple, the crown of the fifth Tree floor (owner, December 2026)

The fifth crown is a larger warm court at the centre of the Tree's roots. Six branching root buttresses rise into a cross vault around a broad, uninterrupted boss arena. The practice alcove sits beyond the circular yin-yang seal; after the toll, the seal opens as the descent into floor 6. Oil stands and gallery cups light the carved stone. Keep the two halves of the seal legible in greyscale, and make the room feel like a protected, beautiful centre before the descent into shadow.

**Diamond castle (#661).** Diamond masonry uses a pale pewter table-cut octagon: a broad face, clipped corners and a single bevel in the existing tin and paper palette. No cyan, shimmer animation, lamp or emissive pass. Four octagonal towers, a higher central crown and distinct gatehouse pinnacles break the skyline; under them sits a closed, continuous roof, not a ring of open parapets. Smoked backed lancets split large areas of pale wall. The high closed curtain sits on three 3-block diamond terraces; the window band starts above basic-jump reach. The low, closed portcullis is real diamond at the pyramid's foot and can be breached from the dunes.

*Mediator's rulings after two rounds of debate between the Art Director (Dir), Creature Designer (Cre), Materials/Light/FX (Mat), Meaning Keeper (Mea), Technical Artist (Tech) and Player Advocate (Ply). The art guide, the art skill and the PDF are written from this file alone. Where this ledger and a round-1 or round-2 paper disagree, this ledger wins. Items marked **OWNER** are recommendations that wait for the owner (§13).*

**How to read it.** Every ruling gives the decision, the final numbers, who proposed it and, briefly, why the alternatives lost. Hex values are final. A token has exactly one hex. Content refers to tokens, never to hex (§12.1). Units: 1 block = 1.0 = 16 texels, so 1 texel = 0.0625. "L*" is CIE L*; "OKL"/"chroma" are OKLCH. Colour-blindness scores are CIE76 ΔE after Machado 2009 simulation, from `tools/cvd.mjs` and the mediator's re-run.

**Diagnosis we start from** (all six agree, screenshots `before-room.jpg`, `before-critic.jpg`): one value band everywhere (35–60 % luminance), no darkness so nothing glows, generic grey brick and X-braced crates, three lighting models and three texel densities, ~140 stray hex literals, and an Inner Critic that reads as a naked salmon man because the warm hemisphere light repaints its bone colour. The current look is a Minecraft texture pack. The fix is not prettier textures; it is **one system with one meaning**.

**The sky realm** has its own ledger pages, one per part: [sky/README.md](sky/README.md).

**Amendment (owner, 2026-11-30): the Sun is fire.** The owner asked for a more beautiful, radiant, bright Sun that lights its surroundings and reads as fire. This supersedes the ruling of 2026-11-06 that "the Sun's entrance stays a flat field", for the Sun's look only (its volume, placement and entrance are unchanged). The Sun is now a white-hot core, a pale flame body, an orange limb, two crowns of slow flame tongues and an additive halo, in four new tokens `sky.sun.core` `#FFFFFF`, `sky.sun.body` `#FFE48F`, `sky.sun.flame` `#FF8A1F`, `sky.sun.ember` `#E0641E`, each ΔE ≥ 20 from `light.gold`, `light.core`, `light.ember`, `life.heart`, `attack.red.*` and `attack.warn.base` (normal vision; `tests/sun-fire.test.ts`). Still unlit, no scene light, nothing faster than one cycle per 2 s. Details and the measured numbers: [sky/totality.md](sky/totality.md) §5.

---

**Material finish and doorway light (owner review, #501).** Keep the original bonds, silhouettes and palette of each block. Prefer restrained wear, quiet faces and clean joints, including on doors and chests. The doorway arch glow was removed on 2026-12-06 at the owner's request, because the new room lighting replaced it; no threshold gradient remains. The baked room shading and visual damage marks are preserved.

## 1. The style: "Vessel Light"

**Ruling.** The style is called **Vessel Light** (OWNER to confirm the name; Q1). Proposed by Dir as an alternative, adopted by Cre, Mat, Mea, Tech and Ply in round 2. "Lantern Clay" (Dir r1) lost because it names a texture; "Vessel Light" names the cosmology (shattered vessels, shards, repair) and the rule.

**One sentence for everyone:** *The world is a husk; light is what it holds. Dark, cold, quiet matter; warm light is always earned, and it is always yours.*

Minecraft gives the block grammar (16×16 tiles, cubes, per-face shading, light levels). Noita gives "light is matter and burns in the dark" and "everything is made of the same stuff". Isaac gives tender, iconic creatures and a hand-made language of a few repeated symbols. We copy principles, never assets, layouts, names or exact palettes.

### 1.1 The five pillars (each with a test)

| # | Pillar | Rule | Test (where) |
|---|---|---|---|
| 1 | **Husk and light** (Mat, Dir, Mea) | Found matter is dull: husk pixels OKL ≤ 0.62, chroma ≤ 0.06 (named exceptions ≤ 0.10: dirt highlight, crate, obsidian; grass ≤ 0.13). Emissive pixels are OKL ≥ 0.70. Bridge materials (metal, brass, limestone, ore nodules) OKL ≤ 0.85, chroma ≤ 0.10, never emissive unless declared. | `tests/art.test.ts` scans every painted tile (pure painters, §12.6) |
| 2 | **Warm is earned, and warm is yours** (Dir r2 "the one thing", Mea, Mat) | Warm light (the `light.*` ramp) appears only where the player acted: intentions, shards, seams, practices, cleared rooms, bombs, lit lamps. Projections are cold. Warm elements (fire, lava) are the only other warm emitters, and they hurt: *warmth that isn't yours burns*. | Token namespace scan: `light.*` only from allow-listed modules; enemy content may not reference `light.*`, `life.*` or true path hues; every emissive source declares `cause: 'player' \| 'practice' \| 'element' \| 'hostile'` |
| 3 | **Made of the world** (Tech "one grid, one light, one palette", Dir, Cre) | 16 texels per block for everything (world, creatures, doors, hands, held blocks). One shading model, no scene lights. Colours only as palette tokens. Creatures are built from the room's own material. | Hex source scan (0 literals outside `palette.ts`); creature boxes integer texels; grep finds no `HemisphereLight\|DirectionalLight\|PointLight` in `src/` |
| 4 | **Everything means one thing** (Mea r2 "the one thing", Cre) | Every asset links to a concept; reserved colours and motifs keep a single meaning; every projection is a need with a face. | `concept:` id exists in `docs/lore/CONCEPTS.md` for every material, enemy, item and room template; projections declare `need`, unique `glyph`, 4 face frames, a `release` clip; reserved tokens/motifs used only from allow-listed modules |
| 5 | **The world remembers you** (Dir, Mat, Mea, all) | Every act leaves a lasting visible mark: cracks glow, placed blocks carry gold seams, cleared rooms warm and stay warm. | Unit: placing sets the `placed` bit and the mesher picks the mended layer; clearing sets `clearT`. Gallery: `?gallery=room&floor=N&cleared=0\|1` shows mean lit luminance +≥ 20 % and a warmer fog hue |

### 1.2 Two guarantees that bound every pillar

Pillars say what the style is; guarantees say what it may never cost. They come from Ply (and Tech's "every rule has a test").

- **G1 Readable first.** Mood lives in the walls, clarity in the actors. Every projection has an emissive tell ≥ 2×2 texels that bypasses 70 % of the fog; its body passes the value rule (§8.2); hostile shots are never warm and player shots are never cubes; path colours keep ΔE ≥ 20 under all four vision simulations; UI text ≥ 4.5:1; the floor plane never drops below OKL 0.12 (with the lantern); fog far is never under 24. *Test:* `art.test.ts` + greyscale, silhouette and CVD captures in `?gallery`.
- **G2 Gentle by design.** Nothing alternates faster than 3 Hz; full-screen effects obey a flash budget; shake and flashes have settings on the first pause page; no player-side simulation of panic; no gore; defeat is release; the HUD never distorts to express a mood. *Test:* flash-budget unit test in `Hud`, settings present, review checklist (§10.5).

---

## 2. The three sides

Proposed by Mea (r1 §1.1), adopted by all. Everything on screen belongs to exactly one side; the side decides its colour, value and glow.

| Side | What | Colour | Value | Glow |
|---|---|---|---|---|
| **World / vessels** | Blocks, rooms, doors, pedestals, the house | The floor's rock ramp and fixed material ramps (§3.2, §6). Low chroma (≤ 0.06), cool and darker with depth | OKL 0.10–0.62 (three bands: shadow < 0.25, body 0.25–0.55, highlight ≤ 0.62) | Never, unless cracked by the player (gold crack cores) or holding an element (lava, fire). Bedrock never glows: *what doesn't glow can't be broken* (Mat) |
| **The light / the player** | Intentions, shards, seams, practices and their pedestal light, keys, bombs, hands, cleared-room light, the lantern | `light.*` ramp (gold-white) + the four path hues as rims, trails and halos | Bright: emissive OKL ≥ 0.70 (only `light.dusk` lower, for dying light) | The only side that emits freely; emissive texels bypass shade and 70 % of the fog |
| **Projections / husks** | Enemies, bosses, hostile projectiles | Host-room pattern recoloured 40 % toward the path's **shadow** hue; eyes, telegraphs and shots in the `cold.*` ramp; captive light (`captive.*`) only seen through cracks | One of two classes, never in between: **dark husk** (body mean L* ≤ 14 + cold rim) or **pale husk** (≥ host + 20 L*) | Eyes (cold, fog-exempt), telegraphs (cold), captive light through cracks (warm, dim, never thrown). The path's **true** hue appears only at release, on the shard |

**Ownership axis (Q2) — ruling:** **warm = yours, cold = theirs; shape decides first, colour confirms.** Player shots are round with a smooth trail; hostile shots are tumbling cubes (or the Critic's ✗) with a jagged trail and a dark rim. Proposed by Dir/Mea (warm light), flipped from Ply's r1 cyan/amber; Ply, Mat, Cre and Tech all moved to it in r2. Cyan-for-mine lost because it breaks the story (the light you aim is the light you free and mend with) and because blue now belongs to Emotion. Tech measured gold intentions vs amber hostile shots at ΔE 10 for deuteranopes, so hostile must be *cold*, not amber: the blue↔yellow axis survives deutan and protan vision, and shape covers tritan vision.

**Captive light (Cre r2 exception, Mea's Luria image).** Warm light seen *inside* a projection is your light held captive. It uses its own dim ramp (`captive.*`, never `light.*`), is visible only through cracks or gaps (≤ 10 % of the front texels, emissive ≤ 0.5 except Panic's swell), never flies at you, and leaves only as the shard at release.

---

## 3. Master palette

`src/content/palette.ts` holds every colour as a **named token** (`'light.gold'`), typed as a union of literal keys. Tokens below are final; no other hex may appear in content.

### 3.1 Ink, bone, ash (shared darks and paper)

| Token | Hex | Use |
|---|---|---|
| `ink.void` | `#0E0B10` | Deepest shadow, source fog, eye sockets, UI outer line, bevel-low, high-contrast hull outline |
| `ink.line` | `#14111C` | Icon outline (replaces `#120d0a`), hexagram ground, ink ticks and ✗ marks, Shadow wrist ring |
| `ink.panel` | `#17120F` | UI panel (α 0.95) |
| `ink.bevel` | `#3A2F27` | UI panel bevel-high |
| `ink.ash` | `#3A3236` | Visited-but-uncleared rooms on the map, dead embers |
| `ui.night` | `#0E1022` | Death screen top (gradient to `ink.void`) |
| `bone.paper` | `#EDE4D0` | Primary UI text (14.7:1 on panel), hexagram lines, crosshair |
| `bone.dim` | `#C4B8A3` | Secondary text (9.5:1) |
| `bone.faded` | `#9A8F84` | Disabled/faded text, unvisited map outlines (5.9:1) |

No pure `#000`/`#FFF` anywhere except 1–4 px cores of `light.core` (Dir).

### 3.2 World neutrals: floor rock ramps (outline / dark / base / hi)

These ramps are the floors' rock and fog family. `brick` and `frame` take `rock.f1`. **Room shells no longer take the floor rock ramp:** each floor builds its rooms from its own materials with their own ramps (§6.5, ruling of 2026-10-27, replacing "brick takes the floor rock ramp" for room shells). All are husk-legal (measured chroma ≤ 0.05).

| Token group | outline | dark | base | hi | Feel |
|---|---|---|---|---|---|
| `rock.f1` Earth | `#2A211A` | `#45372B` | `#6B5442` | `#866A52` | warm umber cellar brick (grey brick was the main "clone" signal: Mat, agreed by all) |
| `rock.f2` Water | `#1F242C` | `#343A44` | `#4E5560` | `#69717C` | damp blue-grey plaster |
| `rock.f3` Air | `#1D1C26` | `#302F3B` | `#4B4A58` | `#64627A` | slate-violet, ledger stone |
| `rock.f4` Fire | `#140F19` | `#241D2B` | `#3B3043` | `#52455D` | obsidian-plum, polished by touch |
| `rock.source` | `ink.void` | `#1F1A22` | `#2F2833` | — | absolute dark with 1-px `light.core` stars |

Fixed material ramps are in §6.2.

### 3.3 The light (the player's ramp)

| Token | Hex | Use |
|---|---|---|
| `light.core` | `#FFF1C8` | Hottest pixel: intention core, seed core, stars below bedrock, Satori, the lantern (35 %), the bomb flash. 1–4 px per sprite |
| `light.hot` | `#FFD77A` | Shard hot core, room-heart light, released-room warm tint |
| `light.gold` | `#F2C14E` | Intention shell, crack cores, shard lines, **kintsugi seams**, changing hexagram lines, keys, quality stars, stat-up, synergy ✦, treasure keystone, the outline of the active carried item (HUD hand slot and inventory tile, #144), cleared rooms on the map, sunrise mid-band |
| `light.ember` | `#EAA640` | Intention halo (35 %), lit lamps, bomb cracks, default trail |
| `light.dusk` | `#B8502A` | Dying light only: a falling intention, embers going out |

Dir r1's `intent #f0a33c`, `ember #c7562a`, `shard #ffd77a`, `dawn #fff4d6` and Mea's `#FFF1C8 / #F2C14E` are merged into this one ramp (Mea's core and gold kept exactly).

### 3.4 Life

| Token | Hex | Use |
|---|---|---|
| `life.heart` | `#D9434F` | Hearts (filled quarters), heal motes' rim. **Red is reserved for life** (Mea, Ply) |
| `life.dark` | `#7A1E2A` | Heart shade, hurt vignette (peak 0.35) |
| `life.empty` | `#4A2226` | Empty heart fill (Ply: the current `#3a1416` vanishes) |
| `life.rim` | `#7A3A3E` | Empty heart 1-px rim |

The heart kinds (blue, stone, blood, star, berserker) have their own `heart.*` tokens, ruled in §10.6.

**Attack red (amendment, issue #47, 2026-10-29; owner's rule: "every enemy attack that deals damage uses a reddish colour; particles and decoration that do not damage are very light pale blue-white").** Red is no longer reserved for hearts alone: the **attack red** marks what hurts, and nothing else.

| Token | Hex | Use |
|---|---|---|
| `attack.red.base` | `#F23D33` | A damaging attack live (its marks, bright), and every hostile shot (§7.2) |
| `attack.red.dim` | `#9C2620` | Not used by the game since the warning turned yellow (below); kept in the palette, unused |

The attack red is a different red from the heart: `attack.red.base` is ΔE 23 from `life.heart`, `attack.red.dim` ΔE 20 (normal vision), and both stay ΔE ≥ 20 from `cold.white` and `cold.body` under all four simulations (`tests/attack-colour.test.ts`). It is never a particle, never a heart, never a path hue. The old rule that red is life (§3.12 rule 2) keeps its heart meaning; the attack red is the only other red.

**Attack warning yellow (amendment, owner ruling 2026-10-31: "attacks that deal damage stay red when they are live; warnings must be yellow, not red").** The warning of an attack that hurts is yellow until its blow lands, then the blow is red. Warnings are not life and not the player's light, so they get their own tokens, outside the `light.*` namespace (the light scan of §3.12 rule 1 still holds).

| Token | Hex | Use |
|---|---|---|
| `attack.warn.base` | `#EEE33C` | The warning of a hurting attack: its dashed marks, its telegraph, the aim line, the landing mark, the inhale ring (§7.6) |
| `attack.warn.dim` | `#A8A02E` | The reach ring of a growing ring while it warns: dimmer than the ring itself |

`attack.warn.base` is a lemon yellow, not the gold `light.gold`: ΔE 26 from it under normal vision and ΔE ≥ 20 from every `light.*` token; `attack.warn.dim` is ΔE 23 from `light.gold`. Both are ΔE ≥ 20 from `cold.white` and `cold.body` under all four simulations (`tests/attack-colour.test.ts`). **Measured limits:** under deuteranopia the warning yellow sits ΔE 14 from `light.gold` and ΔE 36 from `attack.red.base`, and `attack.warn.dim` sits ΔE 6 from `attack.red.base`; the warning is told apart from the blow by its brightness and its size (a live mark is 1.8× larger), not by hue alone. Contrast of `attack.warn.dim` on the grey floors (`rock.f2`, `mat.stone`) is about 2.2–2.8 : 1, so it reads only as a faint reach ring, never as the warning itself.

**Tension, for the owner:** §3.12 rule 1 and pillar 2 of §1.1 reserve warm light (`light.*`) for the player and call projections cold. The owner's ruling gives a hostile attack a yellow warning, which is not the player's light and is not a `light.*` token. It is accepted as a warning colour only: it must never be used for a projection's body, eye, particle or pickup, and it is the one enemy colour in yellow. Owner to confirm.

### 3.5 The four paths (final, CVD-verified)

| Path | Element | Glyph | `base` | `glow` | `dark` | `shadow` (projections) |
|---|---|---|---|---|---|---|
| **Body** | Earth | ■ | `#3FCF7F` | `#81E9AF` | `#276E46` | `#36634A` |
| **Emotion** | Water | ● | `#7AA3D4` | `#8EC1FF` | `#365981` | `#364A63` |
| **Mind** | Air | ◆ | `#B074FA` | `#D5B3FF` | `#5D1AB0` | `#4A3663` |
| **Will** | Fire | ▲ | `#CA7622` | `#E8803F` | `#66411C` | `#634D36` |

Tokens: `path.body.base`, `path.body.glow`, … The glyphs are always shown with the colour (chips, HUD, banners); colour never carries a path alone. The glyphs are the silhouettes of the Platonic solids the old philosophers gave the elements (cube = earth, octahedron = air, icosahedron = water, tetrahedron = fire) (Mea r2).

**Who proposed what, and why this set.** Mapping by element: Mea r1, adopted by everyone in r2. Gold and red excluded from paths: Mea (gold for Will would make every practice look like "the light"; pink Emotion reads as health). Glyphs: Ply. Values: the mediator, after scoring all eleven candidate sets with the CVD tool:

| Set | Normal | Deutan | Protan | Tritan | Worst | Problem |
|---|---|---|---|---|---|---|
| Mea r1 | 28 | 8 | 9 | 23 | **8** | blue/violet merge |
| Mat r1 | 45 | 17 | 26 | 12 | 12 | gold Will, pink Emotion |
| Ply r1 (Okabe–Ito) | 57 | 29 | 21 | 37 | 21 | yellow Will = gold of the light |
| Dir r1 | 50 | 24 | 26 | 13 | 13 | gold Will |
| Dir r2 / Cre r2 / Mea r2 | 39 | 8–17 | 3–5 | 11–14 | **3–5** | Emotion/Mind collapse for protans |
| Mat r2 | 28 | 23 | 17 | 23 | 17 | Emotion 3.7:1 on panel |
| Ply r2 | 48 | 24 | 24 | 18 | 18 | Mind pink |
| Tech r2 (optimised) | 52 | 28 | 26 | 25 | 25.3 | Mind is orchid pink (re-opens Mea's "pink near hearts"); Will 4.9:1 |
| **Final** | **58.8** | **27.0** | **30.0** | **24.4** | **24.4** | — |

Final set, measured: minimum pairwise ΔE 24.4 (tritan, Body/Emotion); distance to reserved colours ≥ 17 in every simulation (heart ≥ 19, gold ≥ 22, light core ≥ 20, hostile `cold.body` ≥ 17); contrast on `ink.panel` 9.2 / 7.1 / 6.0 / 5.4 : 1 (all ≥ 4.5). It ties Tech's optimum within 1 ΔE while keeping Mind violet (air, dusk) and Emotion a soft water blue, and it is lighter on dark backgrounds. Emotion and Mind are separated by value as much as by hue (Mat's argument). The glows were checked against the reserved ramps too (`path.emotion.glow` vs `cold.body` ΔE 18.9; `path.will.glow` vs `light.ember` ΔE 22.9). Dir r1's "equal value" rule lost (equal value fails a greyscale screenshot; Ply).

**Test:** `art.test.ts` asserts pairwise ΔE ≥ 20 under normal/deutan/protan/tritan and ≥ 15 against `life.heart`, `light.gold`, `light.core`, `cold.body`, and ≥ 4.5:1 on `ink.panel`.

**The fifth path: Miracles (amendment, art agent, 2026-11-02; OWNER to confirm the colour and the glyph).** The owner created a fifth path, **Miracles** (concept `no-impossible`, transcending limits), placed first ([ROCKET-LAUNCHER.md](../design/built/practices/milagros/DR-LAUNCHER.md), decision 15). Its first practice is Dr. Launcher (§7.7).

| Path | Element | Glyph | `base` | `glow` | `dark` | `shadow` (projections) |
|---|---|---|---|---|---|---|
| **Miracles** | Quintessence (beyond the four) | ⬟ | `#DE42A2` | `#FF7AC8` | `#7C1A5A` | `#5E3652` |

- **Why magenta.** Magenta is the one hue the rainbow lacks: no single wavelength makes it; the eye makes it where the spectrum's two ends, red and violet, meet. A colour past the limit of the spectrum is the colour of transcending limits. It is also the only free hue: a search of the whole sRGB cube (step 6) for a colour ≥ 20 from the four paths under all four simulations, ≥ 15 from the reserved colours and ≥ 4.5 : 1 on the panel left three families: chartreuse (ΔE 9 from the warning yellow under protan and deutan: a practice that reads as an enemy warning), a mint white (ΔE 3 from `cold.white` under deutan: the projections' eye) and this magenta. Magenta is the only one that keeps clear of every reserved and warning colour.
- **Why ⬟.** The four glyphs are the silhouettes of the four elemental Platonic solids; the fifth solid, the dodecahedron, was the old philosophers' quintessence, the element beyond the four. Its face, the pentagon, is the glyph: a filled pentagon (U+2B1F), distinct in outline from ■ ● ◆ ▲. A pentagon, never a pentagram (§10.5 red lines). Font note: U+2B1F is in Segoe UI Symbol, Noto Sans Symbols 2 and DejaVu Sans; the HUD fonts fall back to them for it, as they do for ◆ and ▲ (to verify on macOS and iOS).
- **Measured** (CIE76 after Machado 2009, the test's maths): `path.milagros.base` to the other paths, worst over the four visions: Emotion 20.8 (protan; 21.0 deutan), Will 22.1 (tritan), Mind 33.8 (protan), Body 38.8 (deutan). This lowers the set's minimum pairwise ΔE from 24.4 to **20.8** (Miracles/Emotion, protan), still ≥ 20. Reserved colours, worst over the four visions: `life.heart` 18.4 (tritan; 46.2 in normal vision, so rule §3.12.2 holds), `cold.body` 22.4, `light.gold` 48.1, `light.core` 50.3; and `attack.red.base` 30.2, `attack.warn.base` 65.1, `light.ember` 34.8, `cold.white` 37.9. L* 54.1; contrast on `ink.panel` 4.79 : 1 (≥ 4.5, the tightest of the five).
- **The ramp.** `glow` (item colour, banner glow) is ΔE 47 from `life.heart` and 58 from `cold.body` in normal vision; under deutan it drifts to 10 from `cold.body`, so like every path it is never shown without its glyph. `dark` is ΔE 31 from `life.dark`. `shadow` (a projection's 40 % tint) is ΔE 14 from Mind's shadow in normal vision, as the shadows are kept low in chroma by design (§2), and 21 from `life.rim`.
- **Test:** the four-path test above now runs over all five paths (`PATHS` in `palette.ts`), and the item colour test reads the paths from `PATHS`.

### 3.6 The cold (projections' side) and captive light

| Token | Hex | Use |
|---|---|---|
| `cold.deep` | `#2A2F45` | Hostile shadows, danger-ring dark dash |
| `cold.dim` | `#6F7891` | Doubt's wisps, obsidian sheen on Comparison, Distraction's wing shimmer; the boss's hurt flash (no longer omen motes or attack marks, issue #47) |
| `cold.rim` | `#8E98B4` | The 1-texel rim on dark husks (§8.2) |
| `cold.body` | `#B9C6E6` | Particles and decoration (the pale ramp, §7.6): omen motes, first half of the gather (BESTIARY §2), attack sparks and telegraph motes, impact chips; danger ring, stat-down, boss marker. Hostile projectiles are the attack red now (§7.2) |
| `cold.white` | `#EEF2FA` | **The family eye of every projection** (idle 0.6, telegraph 1.0), telegraph flare, Panic's final swell, electricity core; the omen's breach flare (calm motes, no gravity); the bright mark of a pale (non-hurting) attack |
| `captive.smoulder` | `#4A1E12` | Captive light, dim (Panic idle core, Procrastination's banked ember) |
| `captive.ember` | `#8F3A1C` | Captive light, swelling; boss-frame crack (ΔE 30 from `life.heart`) |
| `mood.held` | `#2A3550` | Cold tint of an uncleared room (6 %) |

Rejected: per-projection signature eye hues (Cre r1), the green-white `#cfe8d6` (Dir r1), periwinkle `#9AA8FF`/`#7A6CFF` hostile (Tech, Ply) because it sits too close to Mind's violet; amber hostile (Ply r1). Cre r2 itself moved to "one family eye, many inner lights".

### 3.7 Bridge materials (metal, brass, limestone, copper)

| Token group | outline/dark | base | hi | Use |
|---|---|---|---|---|
| `brass` | `#5E4F2A` | `#8F7A45` | `#B9A26A` | Treasure door frame, vault, key shade, the Impostor's **false gold** (never emissive; Mea) |
| `iron` | `#2A2D33` / `#4D525A` | `#737982` | `#A8AEB6` | Hoops, bands, rivets, iron block (elements milestone) |
| `limestone` | `#4A4640` / `#7D7770` | `#A39C93` | `#CFC8BE` | Pedestal |
| `copper` | `#8A5A3A` | `#B07A52` | `#D4A27A` | Ore nodules (not emissive: warm glints on found matter would break pillar 2; Mat's copper glow lost) |

### 3.8 Elements (owned by the world; elements milestone except lava/fire where present)

| Element | Tokens (dark → light) | Notes |
|---|---|---|
| Fire | `#A8200D`, `#FF5A1F`, `#FFB13B`, core `#FFF1A8` | 4-frame overlay at 8 fps, shape change only, brightness variance ≤ 20 % (not a flash). Embers fade `#FFD070 → #FF5A1F → #5A1A0A`; smoke `#2B2522` 40 % |
| Lava | crust `#1A0703`/`#3A0D05`, molten `#C2410C`/`#FF7A1A`, vein `#FFD25A` | Strongest static light (block light 12); floor 4 accent |
| Water | body `#1D4B6E` α 0.7, surface `#4F9CC8` α 0.55, foam `#BFE6F2` | Never emissive (feelings reflect light, they don't make it); underwater fog `#0D2A3A`, 1/10 |
| Mud | `#1E150C`, `#3A2A1A`, `#4A3622`, `#6A5440`, sheen `#8A7A66` | The only wet sheen |
| Sand | `#7A6338`, `#A88A52`, `#C9A86A`, `#E3C88F` | Bridge band (light husk) |
| Char | `#1C1612`, `#2B211A` | Burnt blocks |
| Coal | `#0D0C0B`, `#1E1C1A`, `#2C2926`, `#4A4540` | |
| Obsidian glint | `#6E58A0` | Texture accent only (cold, not emissive) |
| Electricity | core `cold.white`, halo `#C9B8FF` | The only cold glow among elements |
| Steam | `#E8E6E0` α 0.5 | Particles only |
| Glass | frame `#D8F0F0`, interior `#9FC8C8` α 0.2 | |

### 3.9 Sky and transitions

| Token | Hex | Use |
|---|---|---|
| `sky.dawnLow` | `#E8573C` | Sunrise horizon (rubedo) |
| (`light.gold`) | `#F2C14E` | Sunrise mid-band (the light in the sky is allowed: Mea's reserved list includes "the sky through the bottom") |
| `sky.dawnHigh` | `#BFD8F0` | Sunrise zenith |
| `sky.day` | `#8FC4E8` | Day zenith (today's surface fog lerps here) |
| `sky.horizon` | `#F3E2C4` | Day horizon |
| `sky.albedo` | `#F4F1EA` | The albedo moment below bedrock |
| `fog.warm` | `#3A2E14` | Fog target of cleared rooms (30 %) (citrinitas) |
| `fog.f1…f4` | `#1E1712`, `#121A22`, `#15151F`, `#0C0910` | Per-floor fog (§4) |

### 3.10 UI tokens (CSS variables written by `applyPaletteCss()`)

`--ui-text: bone.paper`, `--ui-text-2: bone.dim`, `--ui-faded: bone.faded`, `--ui-panel: ink.panel` (α .95), `--ui-line: ink.void`, `--ui-bevel-hi: ink.bevel`, `--ui-heart: life.heart`, `--ui-gold: light.gold`, `--ui-up: light.gold`, `--ui-down: cold.body`, `--ui-threat: cold.body`, `--ui-night: ui.night`, `--path-milagros/-body/-emotion/-mind/-will: path.*.base`. Stat lines keep the arrows ▲/▼ (colour is the second channel).

### 3.11 Skin and cloth (hands only; §9)

Skin tones (player setting): `skin.t1 #F3D2B3`, `skin.t2 #E2B48F`, `skin.t3 #B98260` (default), `skin.t4 #9A6844`, `skin.t5 #6F4A30`, `skin.t6 #4A3020`. `palette.ts` derives each tone's `dark` (OKL −0.10) and `light` (OKL +0.06) deterministically. Jumper: `cloth.base #3D4F73`, `cloth.cuff #2C3A57`, `cloth.hi #4E6290`.

### 3.12 Reserved-colour rules (enforced)

1. **The light (`light.*`) is the light and repair.** Never on a living projection (Perfectionism's seams and the Impostor's gilt are not gold while they are patterns; brass is "false gold"). Never a path colour. Allow-listed modules: intents, debris/shards, mesher (seams, cracks), items/practices, HUD, room-clear, hexagram, sky, lantern, heart art (`heart-art.ts`: the star heart is the light itself, the stone heart's crack is a kintsugi seam, the berserker's core is the light inside the fire; §10.6).
2. **Red (`life.*`) is life.** Hearts and heart-related UI only. The heart kinds (§10.6) are life too: `heart.blood.base` is a red of life, ΔE 20.8 from `life.heart` (normal vision), and every `heart.*` token appears only on hearts, their pickups, their particles and their frames. The one other red is the attack red (`attack.red.*`, §3.4 amendment, issue #47): the live marks and shots of attacks that deal damage, never a heart, never a particle. A hurting attack's warning is `attack.warn.*` yellow until it lands (§3.4 amendment 2026-10-31). No other token within ΔE 20 of `life.heart` (normal vision). The Critic's red pen and red ✗ (Cre r1) lost: its ink is `ink.line` on chalk. **Amendment (owner, issue #101, 2026-11-08):** the polarity hint on a phone (`toast.polarityHint`, src/game/hud.ts) marks its turn, the phrase that says how to switch, in `attack.red.base` and bold. This is a toast's text, not a heart, a particle or a projection, and no new hue is added: `attack.red.base` is ΔE 23 from `life.heart` (§7.6, re-measured 2026-11-08: 22.8).
3. **Cold (`cold.*`) is the projections'.** Never on a player shot, shard, seam, practice or heart. The blue heart is ultramarine, ≥ 20 from every `cold.*` and `path.emotion.*` token under all four simulations (§10.6).
4. **Path true hues** belong to the player (practices, rims, trails, states of being, halos). Projections may use only `path.*.shadow` (body tint); the true hue appears on a projection only on its release shard (drawn by the creature view, not referenced in content).
5. **Skin band banned on projections** (Ply): hue 15–45°, chroma 0.04–0.12, OKL 0.55–0.85. Test scans every creature palette.
6. **Ink and the six lines** are the reading: hexagram line patterns appear only where the run's reading lives (§10.3).

---

## 4. The descent table

**Ruling.** Mea's alchemical stages are the script (nigredo down, albedo at the source, citrinitas on the climb, rubedo at the surface); Dir's rock hues are the matter; Mat's warm umber is floor 1; Ply's readability floors are hard limits (fog far ≥ max(24, room diagonal + 6); floor-4 ambient ≥ 0.30). Dir's floor-4 far 18 and Mea's ambient 0.20 lost: a projection 12 blocks away would be 70 % fog, and the floor plane would fall under OKL 0.12. Pressure comes from ambient, hue, ceiling height and material, not blindness (Ply).

| Station | Mirror above | Element / stage | Rock ramp | Fog | Near / far (uncleared) | Near / far (cleared) | Ambient RGB | Accent |
|---|---|---|---|---|---|---|---|---|
| **F1** Cellar of habits | Ground floor | Earth · nigredo begins | `rock.f1` | `#1E1712` | 6 / 32 | 10 / 42 | 0.60, 0.55, 0.50 | dust motes `#8A7663` (non-emissive); one lamp per room, **unlit until the room is cleared**, then `light.ember` |
| **F2** Rooms of feeling | Bedrooms | Water | `rock.f2` | `#121A22` | 5 / 30 | 9 / 40 | 0.46, 0.47, 0.54 | water glints `#7FC3D9` |
| **F3** Old structures | Study, library | Air | `rock.f3` | `#15151F` | 5 / 27 | 9 / 37 | 0.38, 0.38, 0.45 | cold slit light `#B9B4E8` (cold, so allowed pre-lit) |
| **F4** Oldest pain | Attic | Fire · deepest nigredo | `rock.f4` (polished: one long highlight streak) | `#0C0910` | 4 / 24 | 8 / 34 | 0.31, 0.28, 0.35 | lava `#FF7A1A`; otherwise your light; lantern mandatory |
| **The source** (below bedrock) | The sky | Albedo | `rock.source` + 1-px `light.core` stars (*the sky is already down there*, Dir) | `ink.void` → `sky.albedo` | 3 / 24 → 40 / 120 | — | 0.15 → 1.0 | one white crack widening; **ramp ≥ 1.5 s, no step > 10 % luminance per 100 ms; peaks at 70 % with Reduced flashes** (Ply) |
| **The climb** | — | Citrinitas | same rock | each **cleared room** lerps 30 % toward `fog.warm` | cleared values | cleared values | ×1.15 in cleared rooms | lamps you lit, gold seams. A floor you rushed through stays dark on the way up (Mea) |
| **Surface** | — | Rubedo | grass may reach chroma 0.13 (the only saturated found matter) | sky `sky.dawnLow` → `light.gold` → `sky.dawnHigh`, then `sky.day` / `sky.horizon` | 36 / 114 | — | 1.00, 0.98, 0.92 | the sun |

The climb and "cleared rooms warm" are **one rule** (Tech: same `clearT` uniform): any cleared room, on the way down or up, shifts its fog 30 % toward `fog.warm` and its ambient ×1.15. Floor transitions lerp the FloorLook over 1.5 s while falling through the hole. Mirror rule for surface rooms (Dir): each surface room echoes its floor's hue at higher value.

---

## 5. Lighting

### 5.1 One model, three layers, zero scene lights (Q3)

**Ruling.** Tech's single unlit model is the frame; Dir's and Mat's coloured block light is its baked input; Mat's dynamic lights become uniform "virtual lights" (Dir r2, Mat r2, Tech r2). Every cube in the game (chunks, debris, held block, doors, pickups, creatures, hands) uses `MeshBasicMaterial` + the shared `voxelShade` chunk via `onBeforeCompile`. `HemisphereLight`/`DirectionalLight` are removed from `game.ts` and `hands.ts`. Mat's two fixed `PointLight`s lost: they light nothing in an unlit world and changing light counts recompiles shaders.

`colour = tile × faceShade × AO × (ambient[floor] × roomState + blockLight + lantern + flash[0..1])`, then fog; emissive texels are added after shading at fog strength 0.3.

1. **Baked (mesh time, in the worker):** face shade × AO × block light into vertex colours.
   - **Fix the gamma first** (Tech): vertex colours are linear in three r186, so today's 0.5 bottom shade displays ~0.73. Convert the authored values with `SRGBToLinear` before writing.
   - **Then steepen** (Dir): top 1.0, ±X 0.78, ±Z 0.62, bottom 0.42; AO curve `[0.45, 0.63, 0.82, 1.0]`. `FACE_SHADE` lives in `src/render/shading.ts`; the mesher imports it; the shader chunk blends it by `abs(normal)` for rotating objects.
   - **Block light**: Minecraft-style BFS, levels 0–15, −1 per block, RGB, max per channel, worker-side; relight ≤ 2 ms per chunk. Sources (`emit` on materials or entities, each with a `cause`): lava 12 (`#FF7A1A`), fire 10 (`#FFB13B`), furnace lit 8, room heart 8 (`light.hot` at 40 %, cleared rooms only), lamp lit 7 (`light.ember`), pedestal holding a practice 6 (its path glow), bomb seed 4 (`light.ember`), keystone of a cleared room 3, mended block 2 (`light.gold`).
2. **Per frame (uniforms):** `FloorLook` (fog, tint, shade contrast `uShadeK`, ambient), per-room state `clearT[64]` read through a per-vertex `room` attribute (Tech's change to Mat's `uRooms[16]` loop: ≈ 0 ms instead of 1–2 ms on mobile), `uTime`, the **lantern** (camera-centred falloff, radius 6 m, `light.core` at 35 %, +0.5 m per state of being; Dir), and **two virtual lights** `uFlash[2] = {pos, radius, colour, intensity}`: slot 0 explosions/flashes, slot 1 the held shard (radius 4, intensity 0.4, `light.gold`).
3. **Emissive mask:** uppercase palette keys in creature/icon rows, mask atlas for tiles and debris. Bypasses shade, ambient, tint and 70 % of the fog.

**Dynamic objects** (debris, creatures, pickups) sample the baked light grid once per frame per instance into an `instLight` attribute (Cre r2, Mat r2): a projection beside lava is lit by lava with no dynamic light.

**No bloom** in the default path; an opt-in "High" quality setting may add half-resolution bloom (threshold 0.8) later. Every review screenshot is taken without it (all agree).

### 5.2 The room heals: the clear wave (Mat r2 "the one thing")

Trigger: the last projection in the room is released. Duration 2 s. No shake, no flash.

| Step | Numbers |
|---|---|
| **Held state** (any room with live projections) | saturation ×0.65, value ×0.85, tint 6 % toward `mood.held` |
| **The wave** | spherical front from the room heart (the centre, where projections materialise) at 9 m/s; behind it `released = smoothstep(r − 0.8, r, waveRadius)` |
| **Released state** | saturation ×1.0, value ×1.0, tint 4 % toward `light.hot`, ambient ×1.15, room-heart block light 8 appears (`light.hot` 40 %) |
| **Cracks become embers** | crack cores in the room flare to 1.0, settle at 0.6 |
| **Light returns** | 60 `light.gold` motes rise from floor blocks at 1 m/s for 2 s (light pool) |
| **Fog lifts** | while the player is inside: near/far lerp to the "cleared" column of §4 and fog colour 30 % toward `fog.warm`, over 2 s |
| **Doors answer** | keystones flare 1.5× for 0.4 s as the wave reaches them, then emit (§6.2); the room's lamp lights |
| **Later (Phase D)** | after 30 s, the grass material's living variant creeps 1 tile in from floor edges (Mat r2: the world's own life, not Dir's path-green moss) |

Expected luminance gain: 1.15 / 0.85 ≈ +35 % (pillar 5 needs ≥ 20 %). The map draws the room in `light.gold` at 50 %.

---

## 6. Blocks

### 6.1 Texture grammar (16×16, all materials)

Synthesis of Dir r1 §6 and Mat r1 §1, with Tech's measurable versions.

1. **Ramp:** `outline, dark, base, hi` (4 values) + optional `accent` (≤ 8 px) + optional emissive mask. Materials gain `colors: [PalToken × 4]`, `accent?`, `glowMask?`, `emit?`, `concept`.
2. **Shapes, not noise.** Every shape (brick, plank, plate, pebble, nugget) is drawn with `bevel()`: 1 px `hi` on top and left, 1 px `dark` on bottom and right, `outline` in gaps and mortar. **Light from the top-left, always.**
3. **Features ≥ 2 px.** Single-pixel variation ≤ 10 % of the tile and only ±1 ramp step.
4. **Dither** only as a 2×2 checker on transitions (grass edge, moss, wet foot of a wall). Never full-tile.
5. **No outlines inside world tiles** (mortar does it). Outlines belong to icons, UI and creature edges.
6. **Four variants** per common material (brick, stone, dirt, deepstone, rock), picked by `hash(x,y,z) & 3`, seamless.
7. **Grain carries meaning:** found matter horizontal (laid down, resting); built matter vertical or radiating (rising).
8. **Deeper = bigger shapes, older = polished:** F1 bricks 7×3 with 1–2 chipped corners; F2 plaster slabs 8×8 with hairline cracks; F3 slate courses 16×3; F4 facets ~6 px, one long highlight streak.
9. **Distance colour:** materials that can touch on the same floor differ in tile-average by ≥ 0.12 OKL or ≥ 30° hue (Tech restricted Mat's all-pairs rule to listed pairs).
10. **Glow budget:** common ≤ 6 % emissive pixels (≤ 15 px), special (pedestal rim, keystone, seed) ≤ 15 %, lava ≤ 45 %.
11. **Mipmaps:** tiles live in a `DataArrayTexture` with per-layer mipmaps (no shimmer, no bleeding).

**Never:** X-braced crates or the cobblestone layout (Minecraft); full random speckle (stone, obsidian, ore all get shapes); smooth gradients; linear filtering.

### 6.2 Recipes for every existing material

| Material (concept) | Ramp (outline / dark / base / hi) | Pattern | Cracks follow | Break particles |
|---|---|---|---|---|
| **Dirt** (a passing excuse) | `#2E1F14 / #4F3624 / #6B4A30 / #87603F` | soft round clods (7 wrapped ellipses, 3–7 px) lit only on their top rim, `dark` lower rim and a 1 px `dark` shadow under them; 4 crumbs; 2 bevelled 2×2 pebbles in the accent `limestone.dark` (4 px). No straight lines; seamless (every shape wraps) | short crumbling 3-px strokes | 8 chips + 4 dust puffs (0.18, `#6B4A30` 50 %, rise 0.3 m, 0.5 s) |
| **Grass** (surface life) | top `#24361A / #3D5A2A / #557A37 / #78A24A`; side = dirt + 3–5 px ragged fringe | 1×2 `hi` blade ticks in 30 % of cells; grain horizontal | as dirt | 6 chips + 3 blade slivers (0.04×0.12, gravity 4). Painter takes dirt by key, not `MATERIALS[1]` |
| **Brick** (a habit) | `rock.f1` (floor 1's walls; floor 2's trim) | running bond, bricks 7×3 + 1 px mortar, every brick bevelled; 1 in 6 bricks ±1 step | mortar first (70 %) | 10 chips, 30 % as brick halves (0.14×0.07×0.07) |
| **Stone** | `#2A2A2E / #47474D / #626268 / #82828A` | 4–5 Voronoi plates, each one tone, plate edges `outline`, top-left edges `hi`: brick is rhythm, stone is facets | long straight strokes turning at plate edges | 10 angular chips, gravity 22 |
| **Deepstone** (an old fear) | `#121119 / #22212C / #33313F / #4A4759` | 3 horizontal strata (5 / 6 / 5 px, seamless) alternating `base` and `dark`, each under a 1 px `outline` bedding seam with a broken `hi` (or `base`) lit row beneath it; 3 flattened bevelled lenses (3–4 × 2 px, `hi` over `dark`, `outline` ends); 2 hairline veins in `outline` (Mat's pre-glowing indigo veins lost: warm or coloured light before the player acts breaks pillar 2) | strata, then branch | 12 chips |
| **Crate** (what you stored and never opened; Mea) | `#2E1D0F / #5A3A1E / #7D5530 / #A3743E` | **As built (2026-10-27, owner: the old wood was very bad):** a crate face, one per block. A raised 2 px frame (top and left rails `hi` then `base`, bottom and right `base` then `dark`, mitred corners, one 3–4 px `dark` grain streak per rail); inside, a 1 px `outline` shadow under the top rail and a `dark` one beside the left stile; three recessed horizontal slats of 3 px (`hi` / `base` / `dark`) with 1 px `outline` gaps, 2–5 px `dark` grain streaks and one knot (an `outline` pip ringed in `dark`) on the middle slat; six nail heads on the stiles, one per slat, in the accent `iron.base` with an `outline` shadow (6 px). The rope band is gone; never an X brace | splinters along grain | 8 chips + 6 splinters (0.03×0.03×0.16, tumbling) |
| **Obsidian** (a core belief) | `#07050C / #140F20 / #221935 / #3B2B55`, accent `#6E58A0` | 3 large glassy triangles, diagonal 1×4 accent streaks; never noise | radial from the impact point (conchoidal) | 14 chips, 40 % flat glass slivers (0.12×0.02×0.08) |
| **Bedrock** (the floor of the world) | `#060507 / #0E0D10 / #18161B / #24212A` | dense cobble, low contrast, **no bevel highlight**, no glow ever | never cracks | dull puff of 4 `#3A3740` particles, no light |
| **Iron ore** | stone ramp + `copper` nodules | 4–5 bevelled 2×2/3×2 nuggets on stone | as stone | stone chips + 4 copper chips |
| **Door frame** | floor rock ramp | **As built (2026-10-27):** dressed ashlar, never boards (the old vertical-grain plate read as wood): a 16 × 7 block over two blocks of 7 and 9 × 9, so stacked frames run in bond; every block bevelled (`hi` top and left, `dark` inner bottom and right, `outline` joints); texture at 16 px/block. Door leaf: see *Door leaves* below | as brick | as brick |
| **Door leaves** (`doorTexture`, 48 × 48 for 3 × 3 blocks) | crate ramp (normal, locked), brass (treasure), obsidian (boss) | **As built (2026-10-27):** six vertical boards of 8 px (`hi` left edge, `base` face, `dark` right edge, `outline` gap), each with one butt joint at its own height (`outline` line over a `hi` lit row), two long `dark` grain lines (6–9 px) per board and a knot on every other board; two iron bands with rivets; boss crack, treasure diamond and locked padlock as before | | |
| **Treasure frame** (rename "Gilded" → "Brass frame", OWNER Q3) | `brass` ramp | as frame (brass ashlar); keystone emits `light.gold` 0.8 + 1 mote/s once the current room is cleared | | |
| **Boss frame** (rename "Bone frame" → "Obsidian frame", Mea/Dir/Mat; OWNER Q3) | obsidian ramp; ashlar as frame, with one long crack of `captive.ember` running through the blocks, pulsing at 0.4 Hz (dim 0.2 → 0.5): the oldest pattern holding its light, about to give way. Bone lost: gore-adjacent and Isaac-flavoured | | |
| **Locked door** | frame | keyhole pixel `light.gold` (a key is an insight) | | |
| **Pedestal** | `limestone` ramp | big bevelled blocks, vertical grain (built); 1 px top rim in the practice's path glow at 0.7 **only while a practice sits on it** (light belongs to practices) | as brick | 10 chips |
| **Bomb** (seed) | `ink.void / #1E1626 / #2A2233 / #3A3046`, accent `light.ember` | **As built (2026-10-27):** a seed silhouette (an egg with a slightly pointed top) on a `dark` field, `ink.void` outline, husk shaded `hi` top-left to `dark` bottom-right; one jagged vertical seam of `light.ember` with a `light.dusk` right lip, two short side branches, `light.hot` and a `light.core` heart where the seam is widest (≈ 26 px, inside the 15 % special budget). The old four-way cross is gone: on a cube face it read as the Critic's ✗. Placed bombs no longer show this tile: they are drawn as the seed model (§10.2) | — | see §7.4 |
| **Living wood** (the tree that holds the world) | crate ramp, accent `mat.grass.dark` | **As built (2026-10-27):** its own pattern `bark` on the sides: three vertical bark crevices in `outline` that wander ±1 px (sine, seamless top to bottom), each ridge lit by 1–2 px of `base` on its left and `dark` on its face, four short `outline` splits with a `base` lit lip, four 2 px `hi` glints, five texels of moss in the crevices. Top and bottom faces use their own tile `TILE_LOG_TOP` (atlas slot 25, `tileFor` faces +Y/−Y): end grain, a `dark` / `outline` bark rim, wobbling rounded growth rings in `hi` and `base` divided by `dark` ring lines, a `dark` pith and one radial check crack | along the grain | as crate |
| **Leaves** (what grows when you rise) | `mat.leaf`: `#182A1C / #2B4A2F / #3F6A40 / #5E8F55` (issue #12, 2026-11-09: its own ramp, deeper and bluer than grass; was the grass ramp) | **As built (2026-10-27):** its own pattern `leaves` (no longer dirt's clumps): twelve wrapped leaf clusters (≈ 5 × 3 px ellipses), each lit `hi` on top and left, `dark` bottom and right, every fourth one in shade; `dark` gaps with `outline` shadows | as dirt | as grass |
| **Root bark** `rootbark` (what holds on below, where it all began) | `mat.rootbark`: `#1C1611 / #33271D / #4A3A2B / #665240`, accent `mat.grass.dark` | **As built (issue #12, 2026-11-09):** its own pattern `rootbark`: three wide crevices (2 px `outline`) that twist as they climb (two sines, seamless top to bottom), a 1 px `hi` lip on the left of each ridge and a `dark` face on its right, three short `outline` splits over a `dark` lip, two 2 px `hi` glints, two 2 × 2 tufts of moss in the accent (8 px). Top and bottom faces: the log's end grain (`TILE_LOG_TOP`). The foot of the trunk (the roots story) | along the grain | as crate |
| **Old bark** `oldbark` (what the years weathered and did not break) | `mat.oldbark`: `#2A2C25 / #474A3E / #686A5C / #8A8D7C` (lichen grey, hue ≥ 30° from the log and the bough), accent `limestone.base` | **As built (issue #12, 2026-11-09):** its own pattern `platebark`: two deep furrows that sway together (2 px `outline`), wide flat ridges lit `hi` on their left and shaded `dark` on their right, one furrow that forks off and dies out across a ridge, two short fibres, three checks that cross a ridge without closing it (so never bricks, boards or scales: a diamond lattice and a plate grid were tried and read as scales and as masonry), two 2 × 2 patches of lichen (8 px). Top and bottom faces: the log's end grain. High on the trunk (the hollows and the branch story) | along the grain | as crate |
| **Bough** `bough` (what you reach out with, toward the others) | `mat.bough`: `#3A2B1C / #6B5136 / #94744F / #B4946A` | **As built (issue #12, 2026-11-09):** sky wood's pattern `branch` (smooth rising plates, lenticels across them, one branch eye: the mark of a branch, never of a trunk) in its own warmer, paler ramp. Bark on every face (a limb's top is bark, not end grain). The limbs of the branch story and the crown, and the crown's deck | along the grain | as crate |
| **Young leaves** `youngleaf` (what is new in you, still soft) | `mat.youngleaf`: `#2E4219 / #4D6E2A / #6E963A / #95BC55` | **As built (issue #12, 2026-11-09):** the `leaves` pattern with its clusters mirrored and only one in six in shade (new growth is open to the light). Patches of 4 × 4 × 4 cells in the crown, more of them towards its top. Under deuteranopia it shifts towards yellow; cracks still read by their `outline` edge | as leaves | as leaves |
| **Packed earth** `loam` (the ground you were raised on) | `mat.loam`: `#423624 / #645237 / #846D4D / #968163` | **As built (2026-10-27):** its own pattern `earth`, never `strata` (the shared strata painter in this pale ramp read as cheap boards in the big rooms of floor 0). Rammed earth: three soft compaction lifts that wander ±1 px (sine, seamless) drawn in `dark` with a broken `hi` lip under each, so no line runs straight or unbroken; six short `dark` shrinkage cracks that stop inside a course; three bevelled 2 × 2 pebbles (one in the accent `limestone.base`) with an `outline` shadow; three single `outline` pores. Low contrast, no long uniform stripes; tiles as wall and floor | strata, then branch | as dirt, no dust |
| **Flagstone** `flagstone` (a path worn by repetition) | `mat.flagstone`: `#1C1712 / #312A22 / #443B32 / #5F564D` | plates (worn slabs) | as stone | as stone |
| **Rubble masonry** `rubble` (what the winds tore down, piled up again) | `mat.rubble`: `#393927 / #56583C / #737452 / #868768` (green earth) | **As built (2026-10-27):** its own pattern `rubble`, not bedrock's flat `cobble`: eight rough stones of varied size (Voronoi on a jittered grid, slightly flattened), `outline` mortar, every stone bevelled (`hi` top-left rim, `dark` inner bottom-right), tones `base`, `dark` and `hi` mixed | as stone | as stone |
| **Wet brick** `wetbrick` (a habit soaked in feeling) | `mat.wetbrick`: `#0D262A / #183E45 / #27555E / #487079` (water-darkened teal) | brick | as brick | as brick |
| **Ashlar** `ashlar` (a burden cut into blocks) | `mat.ashlar`: `#293C3B / #3F5C59 / #567977 / #6C8C89` (sea-grey) | **As built (2026-10-27):** its own pattern `ashlar`: two 8 px courses of cut blocks (joints at 0 and 10, then 5 and 13, so the bond breaks), every block bevelled with `outline` joints and a couple of tooling pits; cut, never crazy paving | as stone | as stone |
| **Slate** `slate` (layers of what was never said) | `mat.slate`: `#3F343F / #604F60 / #7F697F / #917D91` (mauve slate) | **As built (2026-10-27):** its own pattern `slate`: five thin courses (2–4 px) of short split slabs (4–6 px) with staggered `outline` joints, a `hi` top edge on the thicker courses and every third slab a step darker; dry-stacked, never boards | strata, then branch | as deepstone |
| **Dark brick** `darkbrick` (a habit gone dark) | `mat.darkbrick`: `#271724 / #42293E / #5A3C56 / #755871` (plum) | brick | as brick | as brick |
| **Sand** `sand` (what the years ground fine, still keeping every footprint) | `mat.palestone` (the sky's pale stone ramp, no new token: `#6A6150 / #958A75 / #B8AC94 / #D2C8B2`) | **As built (Outer Void biomes, 2026-11-27):** the packed earth's pattern `earth` (wandering courses read as wind ripples, a few pebbles and pores) in the pale stone's warm ramp; tier 0, 2 hp, so it gives way like dirt. The desert's dunes, the sea's bed and shores | as dirt | as dirt |

Keystones of normal doors emit `light.ember` at 0.3 (block light 3) once the current room is cleared, never before (Dir r2: pre-lit warm decoration breaks pillar 2).

### 6.3 Cracks of light

Proposed by Dir (ember tip) and Mat (emissive cores), unified; adopted by all. Each crack stroke = 1 px `outline` edge + 1 px emissive core in `light.gold`.

| Stage | Strokes | Core |
|---|---|---|
| 1 | 2 | 0.35 |
| 2 | 4 | 0.55 |
| 3 | 6 | 0.8 |
| 4 | 8 | 1.0 + 1 px halo at 40 % |

Breaking reveals light from the first hit. Strokes follow the material's logic (column "Cracks follow" above). Render: one `InstancedMesh` for ink and one for cores, with a `stage` attribute: 2 draw calls (Tech; today 4). Bedrock never cracks.

### 6.4 Shards and kintsugi seams: one look (Q6)

**One light, two states: a broken vessel leaks, a mended one shines along the break.** All shard light is **gold**; vessels differ in **how much** light they held, not its colour (Mat r2, Tech, Ply). Per-material shard colours (Mat r1, Mea r2 rims) lost: violet obsidian shards in the player's hand read as hostile-cold and add eleven competing hues. Material identity stays in the texture and the break particles.

**Loose cube (open vessel)**
- The material tile (all six faces, not only +Y: bug fix) lifted +0.06 OKL with a non-emissive 1 px lighter top edge (Ply: resource vs wall at a glance).
- Emissive mask: **2–3 short crack-core lines** (the stage-2 art), **not a full border** (Tech: 2000 glowing borders turn the floor into a light grid; Dir: "wallpaper, not repair").
- Colour `light.gold`, hot pixel `light.hot`. Intensity by tier: 0.35 / 0.5 / 0.7 / 0.9 (tier 0 → 3). Breath `±0.15` at 0.5 Hz, phase = instance × 1.618. ×2 for the first 0.6 s after breaking.
- Halo sprites for the 64 nearest within 10 m (radius 0.5 m, 18 %), shrunk 50 % within 8° of the crosshair.

**Held block:** ×1.5 intensity; virtual light slot 1 tints the hands (`light.gold`, radius 4, 0.4). Carrying obsidian lights your hand gold in a dark corridor: you carry light out of what held you.

**Placed block (mended vessel):** a `mended` atlas layer per material: a 1 px `light.gold` seam along **1–2 edges** plus **one meandering crossing crack**, chosen from 4 variants by `hash(x,y,z)` with edges picked so neighbouring placed blocks join into continuous lines (Dir). Emissive **0.30, steady, never pulses** (alive in your hand, settled in the world). Block light 2. Needs a `placed` flag in a separate `Uint8Array` padded into the worker request (Tech: don't steal a material-id bit). **Seams are always gold**: Resolute makes them 2 px wide instead of recolouring them (Mea; Dir's and Ply's Will-coloured seam lost, because repair means one thing).

**Kintsugi** is the named visual source (OWNER Q7: add to the library).

### 6.5 Chests: a model on an invisible block (owner, 2026-10-27)

**Ruling.** The textured chest cube (`atlas.ts` `chest`/`chestopen`) is retired: the owner could not tell a chest, an open chest or a locked chest apart. A chest is now a box model (`src/render/chest-model.ts`, `buildChest({ keys, practice })`) drawn on top of an invisible solid voxel, with a lid that really opens. Silhouette first: a long low box with a stepped, domed lid, never a crate cube.

- **Side:** world / vessel. It holds the light; it never glows while shut.
- **Meaning:** closed is *what you keep shut until you are ready*; open is *what was kept, given*. A lock is a belief that asks for as many insights (keys, STORY.md) as it holds, so it shows one keyhole per key. The intention cannot break it; only keys or walking up open it ([CHESTS.md](../design/built/chests/CHESTS.md)).
- **What the intention does:** nothing (unbreakable by rule). What opens it is a choice: spending insights.

**Dimensions (texels, 16 per block; origin bottom centre, lock side +Z):**

| Part | Size | Notes |
|---|---|---|
| Body | 14 × 8 × 10 | Hollow: 1-texel walls, floor 3 texels thick, so the inside is 12 × 5 × 8 |
| Lid | 14 wide, 5 tall, three steps (11 → 9 → 5 deep) | 1-texel overhang at the front; hinge on the body's top-back edge (y 8, z −5); `lid.rotation.x = −1.9` is fully open |
| Bands | 2 per chest, 1 texel proud, wrapping body front, back and every lid step | 2 wide on a free chest, 3 wide on a locked one; top of the bands is the highest point, 14 texels |
| Feet / corner caps | 2 × 2 × 2 at the four bottom corners, 1 texel proud on both faces | |
| Plinth trim | 12 × 1 on the body front, bottom | Locked and practice chests only |
| Lock (padlock) | plate 6 / 8 / 10 × 5 × 2 for 1 / 2 / 3 keys, shackle 4 × 3 | Hangs on the front under the lid lip; one 2 × 3 keyhole per key, 1 texel apart |
| Latch (free) | brass hasp 2 × 4 on the lid over a 4 × 2 catch | No keyhole |

≤ 36 meshes for the richest variant. Materials are shared module-wide (wood, inside wood, iron, brass) except the lock, the keyholes and everything in `inner`, which are per chest so the game can fade and tint them.

**Variants and tokens (no text needed):**

| Variant | Wood | Bands | Caps, trim | Front |
|---|---|---|---|---|
| **Free** (0 keys) | planks `mat.crate.*` (hi / base / dark rows, outline joints) | `iron.dark`, 2 wide | `iron.dark` | brass latch: `brass.base` hasp, `brass.dark` catch |
| **Locked** (1–3 keys) | same | `iron.dark`, 3 wide | `iron.base`, plinth trim | padlock: plate `iron.base`, shackle `iron.hi`, keyholes `ink.void` (one per key). In fog at 8 blocks the pale plate is what tells it apart from a free chest |
| **Practice** (holds a reserved practice; free or locked) | same | `brass.base` | `brass.hi`, brass lid trim and plinth | latch or padlock as above. Brass is the treasure door's metal, never gold |
| **Inside** (seen when open) | `mat.crate.dark` / `outline` rows on every inner face and the lid's underside | | | |
| **Inner light** (`inner`, hidden while shut) | a stepped mound of light: `light.ember` floor, `light.gold`, `light.hot`, a `light.core` heart; an additive `glowTexture` halo in `light.hot` at 0.7 | | | Gold is legitimate here: it is the light that was kept |

The keyholes may be tinted by the game (for example, lit when the player holds enough keys); each owns its material. Captures: `?gallery=chests` (closed, open, and at 8 and 20 blocks in floor-1 fog).

### 6.6 Building palettes: every floor is built of something else (ruling, 2026-10-27)

**Why.** Owner: the first five floors looked the same; you never felt you were going down or into another zone. Each level now names what its rooms are built from (`palette: { wall, floor, trim }` in `src/content/levels.ts`): the shell walls and ceiling, the floor under the interior, and the trim (`#` pillars take the wall; `b` and the `1`–`4` terraces take the trim). This **replaces "brick takes the floor rock ramp" for room shells**. Set by the dedicated art agent (Opus 5.5); the owner confirms the look.

**Rules.**
1. **Every building material has its own ramp** (`mat.<key>.*`, §6.2), never a strata ramp (`rock.fN`, `mat.stone`, `mat.dirt`), so a room never melts into the rock you dig through.
2. **Walls are unique per floor on 0–5**, and the hue walks with the descent table (§4): ochre → umber → green earth (earth, floors 0–2) → teal → sea-grey (water, 3–4) → mauve slate (air, 5–6) → plum (fire, 7–9).
3. **World band holds:** every base ≤ OKL 0.55, every hi ≤ 0.62, chroma ≤ 0.06 (§2). The pale materials share one value (L* ≈ 47.5), so they part by hue and pattern; the dark ones (`flagstone`, `wetbrick`, `darkbrick`) give each floor its value structure.
4. **Against the strata and the teaching blocks.** No building material is `stone` (the `r`/`R` obstacles, which REINFORCE hardens) or `dirt` (the `D`/`E` plugs: *the soft spot is the door*), and none is flammable (`log` lost as floor 0's trim). Measured OKLab ΔE ×100 of the bases (atlas averages differ more, since patterns differ): vs `stone` 6.3–14.2 (hue ≥ 40° from stone's), vs `deepstone` 5.6 (flagstone, floors 0–1 only, deep ≤ 5 %) and 9.0–24 elsewhere, vs `dirt` 9.0–14.3 (floor 0's loam 11.1). The weakest pair is floor 1's `brick` against the `dirt` plugs (3.1, unchanged from before): there the plug reads by pattern (clumps against a mortar grid).
5. **Reserved colours.** All ≥ 54 CIE ΔE76 from `life.heart`; no gold, no `cold.*` hue (slate sits 56° from the cold's blue-violet; wet brick and ashlar sit on the water's teal side, not the cold's); no path true hue. Every base is ≤ L* 47.5, so a pale husk (≥ host + 20 and ≥ 55; the Lectern is ≈ 83) and a dark husk (≤ 14) both keep their value class on every floor.

| Floor | Walls | Floor | Trim | Why |
|---|---|---|---|---|
| 0 Roots | `loam` (pale ochre clay) | `loam` | `flagstone` | A dug-out of the ground you were raised on, lightest and closest to the surface; the first worn stones set into it. Pale clay against brown dirt plugs, dark trim against pale walls |
| 1 Cellar of habits | `brick` (umber) | `flagstone` (dark) | `brick` | The canon cellar brick (§3.2) on dark worn paving; the trim is brick, not the obstacle stone |
| 2 The winds | `rubble` (green earth) | `rubble` | `brick` | What the winds tore down, piled up again: the cellar's brick is what still stands. Green earth turns the earth toward water |
| 3 Rooms of feeling | `wetbrick` (dark teal) | `ashlar` (sea-grey) | `wetbrick` | Dark walls soaked in feeling over pale slabs |
| 4 The weights | `ashlar` (sea-grey) | `wetbrick` | `ashlar` | Floor 3 inverted: pale cut burdens over dark wet ground, so the two water floors never read alike |
| 5 The marsh | `slate` (mauve) | `darkbrick` (plum) | `slate` | Air: layers of what was never said, and the first plum of the fire floors underfoot |
| 6 | `darkbrick` | `slate` | `darkbrick` | The fire band begins: dark habits close in, slate underfoot |
| 7 | `darkbrick` | `darkbrick` | `slate` | |
| 8 | `darkbrick` | `slate` | `slate` | |
| 9 Frozen | `darkbrick` | `ashlar` | `ashlar` | The frozen bottom: pale sea-grey slabs under the ice |

Capture (tiles at ×2, 3 × 3, flat light; the strata each floor sits in on the right): [colour](img/built/floor-palettes.png), [greyscale](img/built/floor-palettes-grey.png). Not yet captured: rooms in the game at distance in fog, and the colour-blindness filters.

### 6.7 The presences' materials: living root, cave moss and the zones' ores (art agent, Opus 5.5, 2026-11-19, D13, issue #149/#228; OWNER to confirm the looks)

Decided by agent, pending owner ruling. The owner ruled (D13) that what the Gardener asks for and what the Cartographer charts with are blocks. **Side:** world / vessel, all six: found matter, never emissive. **What the intention does:** breaks them, like any block; what was broken is carried (the Gardener's root and moss, the Cartographer's ore). Colours live in the palette part `src/content/palette/deep-matter.ts`.

| Material (concept) | Ramp / vein | Pattern | Look |
|---|---|---|---|
| **Living root** `root` (what holds on below and still feeds you) | `mat.root`: `#17110C / #2C2219 / #7A6A54 / #928263` (outline and dark are the soil, base and hi the strands) | `roots` | Pale fibrous strands over dark soil: three strands 2 px wide (`hi` on the lit left, `base` on the right, a 1 px `outline` shadow on the soil), each wandering at its own rhythm (one, two and one waves per tile) so two of them cross and the tile reads as a tangle, never as boards or a net (a first try with three equal sines read as a diamond net); two thin rootlets across them ending in a `hi` hair; six 2 px root hairs off the strands; five 2 px soil crumbs. Told from `rootbark` by value structure (pale on dark, where root bark is dark ridges on darker crevices; bases ΔE 20.3) and from `log` by having no crevices at all |
| **Cave moss** `cavemoss` (what grows quietly in the dark, where nobody looks) | `mat.cavemoss`: `#0F1713 / #1B2920 / #2B4031 / #4A6143`; the stone under it is `mat.stone` a step darker (damp) | `cavemoss` | Three low mats lying flat across damp stone (found matter is horizontal), each with a ragged top of 2 px tufts lit `hi`, a `dark` underside, and a fringe that hangs 1–2 px and drips into `outline`. Told from the sky's `moss` (a dense dry cushion of round domes, olive, base ΔE 17.3 from this one) by hue (blue-green, h 153°, against olive), value (base L* 25 against 37) and shape (flat mats on visible stone, not a full cushion) |
| **Iron ore** `ore` (Zone I and the roots) | copper tokens (unchanged) | `nuggets` | Unchanged, pixel for pixel (the tile's hash was checked before and after): 4–5 small bevelled 2–3 × 2 copper nuggets |
| **Copper ore** `copperore` (Zone II, the Flooded Rooms: what carries a feeling, turned green where the water reached it) | `ore.verdigris`: `#2A5249 / #4A8571 / #80B69C` over `copper.*` | `nuggets`, `veinShape: 'verdigris'` | Two rounded copper lumps (5 × 4) and two small ones, crusted green on top, each with a 2–3 px green drip running down beneath it: the water reached it. Rounded and dripping, where iron's nuggets are small flat bars |
| **Tin ore** `tinore` (Zone III, the Ledger Halls: the measure the old rules were weighed with) | `ore.tin`: `#8A857B / #B0AA9D / #CCC5B5` | `veinShape: 'crystals'` | Cut prisms standing upright: a cluster of three (tallest in the middle, 6–10 px) and one lone prism, each 3 px wide with a lit left face, a dark right face and a pointed top. The palest and most orderly of the set: rules |
| **Quicksilver ore** `quicksilverore` (Zone IV, the Furnace: what takes every shape the heat gives it) | `ore.quicksilver`: `#4E5052 / #8E9090 / #BABBB7`, glint `bone.paper` (one texel per bead, as star stone's accent) | `veinShape: 'beads'` | Five round beads (5, 4 and 3 px), dark-rimmed below, lit above, one paper glint each: liquid metal. Never red cinnabar (red is life and damage). Neutral grey (chroma ≤ 0.005), so it is told from tin by hue (tin is warm), by contrast (dark rims, bright glints) and above all by shape (round against upright prisms) |
| **Lead ore** `leadore` (Zone V, the Frozen Bottom: the weight that sank to the bottom, waiting to be turned) | `ore.lead`: `#202228 / #363941 / #94969A` | `veinShape: 'cubes'` | Three square galena cubes (6, 4 and 5 px) stepped like cleavage, each framed in the stone's `outline` so it stands off the stone's own plates (a first try without the frame vanished into them), a 2-row lit top face over a dark body and a darker right side. The darkest of the set (body L* 24 against the stone's 41); the block itself is on the stone ramp, so it reads against the deepstone it sits in on floor 9 |

**Ore rules (tested in `tests/art-content.test.ts`):** every ore is `nuggets` on the stone ramp (one family: "ore"); every vein token is in the `ore.*` namespace; the five shapes are all different (nuggets, verdigris, crystals, beads, cubes); every vein keeps ΔL* ≥ 8 from the stone's base so it reads in greyscale; iron ore has no vein of its own. In greyscale the five part by shape: small bars, dripping lumps, upright prisms, round beads, framed cubes.

**Reserved colours (CIE ΔE76, normal vision, measured 2026-11-19).** All twenty new tokens are far from `life.heart` (nearest: root base 57.8; rule §3.12.2 asks ≥ 20) and ≥ 20 from every `light.*`, `attack.*` and true path hue (nearest: tin hi to `light.core` 20.1; verdigris hi to `path.body.glow` 27.4; tin hi to `attack.warn.base` 70.0). Against `life.*` as a whole the nearest is root dark to `life.empty` 17.1 (both near-black browns; `life.empty` is an empty heart's fill, and the rule names `life.heart`). **Cold:** the bright greys keep ≥ 20 from `cold.white` and `cold.body` (tin hi 20.5, quicksilver hi 20.0 and 20.7; both were darkened for it). The neutral mid and dark greys sit under 20 from the cold's greys (quicksilver base to `cold.rim` 16.2, lead hi to `cold.rim` 13.7, lead base to `cold.deep` 10.6), as the stone ramp itself does (`mat.stone.hi` to `cold.dim` 11.2): they are told apart by chroma (≤ 0.015 against the cold's blue-violet ≥ 0.04) and by never being emissive. Verdigris dark sits 11.9 from `path.body.shadow` (a projection tint, not a reserved hue). Root and moss stay in the world band (OKL ≤ 0.62, chroma ≤ 0.06); the ore veins, like copper (§3.7), are bridge materials and go above it.

**Gate.** Captured headless (the real `atlas.ts` painters on a stub canvas; [colour above, greyscale below](img/built/presence-materials-tiles.png): iron, copper, tin, quicksilver, lead, root, cave moss, then root bark, living wood, sky moss, stone, deepstone for comparison): each tile 3 × 3 at ×6, and at 24 px and 48 px, in colour and greyscale, beside iron ore, root bark, living wood, the sky's moss, stone and deepstone. Read in both: the five ores part by shape in greyscale; root and cave moss do not read as root bark or the sky's moss. **Owed:** (1) a `?gallery=materials` capture of the six in colour, greyscale and the three colour-blindness filters (verdigris against the copper under deuteranopia is the pair to check), and at 20 blocks in each zone's fog; (2) the six tiles placed in a room of their floor (root and moss in floor-1 rock, copper in floor 3, tin in floor 5, quicksilver in floor 7, lead in deepstone on floor 9) to confirm each reads against its neighbours; (3) the in-game captures copied into `img/built/` and linked here; (4) the owner's word on the looks, especially the copper lumps (they could read as small green bushes at distance).

---

## 7. Intentions, hostile projectiles, particles, feedback

### 7.1 The intention (player shot): a bead of light

| Property | Value | Source |
|---|---|---|
| Mesh | icosahedron detail 0 (20 tris), 3 instanced draws (core, shell + ghosts, halo), cap 200 | Mat, Tech budget |
| Size | radius `0.11 × (0.85 + 0.15·√damage)`, clamped 0.08–0.30; stretched along velocity `1 + speed/40` (max 1.6) | Mat |
| Core | unlit `light.core`, 55 % radius | Mat, Mea |
| Shell | `light.gold`, 100 % radius | Dir, Mea |
| Halo | additive camera-facing quad, 3× shell radius, `light.ember` at 35 % | Dir |
| Path | the dominant path's **base** colours only the rim (1 px ring) and trail: ≤ 40 % of the sprite (Ply). No path: trail `light.ember`. A state of being adds a second thin ring in the path glow, rotating 2 rev/s | Mea, Mat |
| Trail | 6 ghost instances over the last 0.1 s, scale 0.8 → 0.2, alpha 0.6 → 0, smooth | Mat |
| Falling | when range runs out: over 0.25 s halo 35 % → 10 %, shell lerps to `light.dusk`: an intention without follow-through loses its light before it lands | Mat |
| Hit block | 6 shell-coloured light particles in a hemisphere, 3 matter chips, 2 `light.gold` motes, ring 0 → 0.35 m in 0.12 s, no shake | Mat |
| Hit projection | 10 light particles, the projection flashes its **host material's `hi`** for 0.06 s (not white), squash 0.9/1.1 for 0.08 s | Cre, Mat |

**Near the camera** (owner, 2026-12-25, #1268: fired practices hid the view). The opacity of core, shell, trail and halo is multiplied by `0.2 + 0.8 · smoothstep(0, 4 blocks, distance to the camera)`, read per fragment (`src/combat/near-fade.ts`). The strands and tips of Helix of Life and every layer of the beam use the same ramp. The melee arcs (blade, great cut) and the glow at the mouth do not: they live at arm's length.

#### 7.1.1 Power shows (issue #111, 2026-11-11; OWNER to review)

An intention's look grows with its damage and its effects, so each shot feels as full as it is. Rule (`intentLook` in `src/combat/intents.ts`), with power `p = log2(damage / base damage)` clamped to −1…4 and `e` the effects it carries (pierce, phase, bounce, homing, volley > 1, each item tag; capped at 4):

| Knob | Value |
|---|---|
| Shell radius | `radius × (1 + 0.18·p)`, at most 0.42 m (a bead, never a ball) |
| Halo | `(2.4 + 0.5·p + 0.25·e) ×` shell radius; strength `1 + 0.3·p + 0.1·e` (floor 0.5), the negative one 0.6 of it as before |
| Trail | `2 + p + e` ghosts (1 to 8), 0.014 s of flight apart, scale 0.8 → 0.2, drawn in the shell's draw call; untinted positive trails `light.ember`, untinted negative trails `ink.ash`, a tinted shell trails its tint |
| Fire button (phone) | ring `6 px × (1 + q)` and a glow of the same token `4vmin × q`, `q = clamp(p / 4, 0, 1)` |

Each doubling of damage is one step (+18 % size, +0.5 halo radii, +30 % glow, +1 ghost), so two damage levels never look the same. Power is read from size and trail length first, glow second, so it holds in greyscale and under every colour-blindness filter; no new colour or token is added, and nothing pulses or flashes (no 3 Hz risk). Core and shell colours and the polarity rules of §14.1 are unchanged. Not verified by capture: an intention in flight is not in `?gallery` (as §14.1 notes).

**Item modifiers** only through these knobs: size, rim/trail colour, halo radius, ghost count, and **one** special slot (ember, arc, ripple, spiral); newest wins, older ones fold into the trail colour (Mat). Core and shell never change colour. Items that "tint intentions" tint the rim/trail. Mea's Platonic-solid intention shapes lost: the cube would collide with the hostile shape; the solids live on in the glyphs.

#### 7.1.2 Force gained in flight (owner, approved 2026-12-29)

- **Taking a Step Back**: the shell goes from ×0.5 to ×3 over the straight flight (the owner's number), at most 0.84 m. Perspective shrinks a shot eight times over eight blocks, so the old ×2 could not be seen. The halo grows with the square root of the shell's growth.
- **Resonance**: the special slot is a ripple with its thread, one motif. One to three thin rings (`path.mind.glow`, additive, one per other intention in flight) open across the flight at 1.4 Hz, at most 1 m, and a swaying thread joins nearest neighbours. The trail takes the same glow. Core and shell keep their colours. A smooth 1.4 Hz fade, no flash.
- **The burst of a hit** scales with the force gained in flight, from half to four times the particles (`src/combat/splash.ts`).

Concept: thoughts that ring true make each other hum, the same waves as the practice's icon. It is the player's side.

### 7.2 Hostile projectiles

| Property | Value |
|---|---|
| Shape | **tumbling cube** (edge ≥ 0.22, 1.5 rev/s on two axes), or the Critic's **✗** (two crossed bars 0.3125 × 0.0625 × 0.0625) |
| Colour | **Attack red** (§7.6, issue #47; was cold): the cube is `attack.red.base`. Designed: 4×4-texel skin with an `ink.line` 1-texel rim and a `cold.white` 2×2 core, halo at 1.6× (as built: the plain red cube, no core or halo yet) |
| Trail | jagged: 4 ghosts offset ±0.03 m alternately, stepped at 12 fps |
| Speed | visible ≥ 0.35 s from max range at 60 fps (Ply) |
| Impact | 6 `cold.body` chips + dull puff (pale, §7.6); **never gold particles** |
| Critic decal | where a ✗ lands on a block: an `ink.line` ✗ with a `cold.body` rim, 3 s, then fades (decoration: pale, §7.6) |

Hard rules: no hostile projectile is warm; no player shot is a cube. Every hostile projectile hurts, so it is the attack red. The Comparison's copied intentions come back as red cubes: *the copy is never the light*.

### 7.3 Particles

Two pools, each one `InstancedMesh`, ring buffer with swap-remove (today's `shift()` is O(n²)): **matter** (unlit `voxelShade`, opaque, takes fog, gravity 18; stone 22, mud 30, dust −0.5; size 0.06–0.18; life 0.4–0.9 s; cap 900 PC / 400 mobile) and **light** (additive, `depthWrite: false`, fog ×0.4, gravity 0 to −1.5, size 0.03–0.08, life 0.3–1.5 s, cap 300 / 150). Matter chips use the material ramp: 50 % base, 30 % dark, 20 % hi. Chips bounce once off the room floor (restitution 0.3). Per-event caps: block break 14 + 6; projection release 24 + 16; bomb 40 + 20; door slam 12 per door (fewer when many doors share the 60), from the door's frame ramp at its threshold; **omen ≤ 72 light motes** (owner, 2026-10-27, replacing 24): half at the start rate, the rest accelerating toward the crack over a 1.3 s gather, bigger (0.08) and from 3 blocks out so the spawn point reads clearly; the one event above the 60 cap; never more than 60 per event; **light life ≥ 0.3 s** (no light mote is born to live a frame or two: an omen emits none in its last 0.3 s); above 80 % pool fill, events spawn half. Particles within 8° of the crosshair render at 50 % scale (Tech's opaque version of Ply's 30 % opacity). A `fxScale` setting scales bursts on mobile.

**Crate destruction (#1345).** An intact crate is removed on its final hit and its wood bursts into twelve elongated slats and eight small chips in the crate material ramp. The pieces separate from the shell, fall under matter gravity and vanish within 0.75 seconds. No loose cube, extra mesh or new physics body is created. The same fragment burst applies when an already loose crate breaks; fire keeps its original burn feedback. **Positive opening (#1350):** the same mining threshold opens the vessel instead of splintering it. Owner feedback requires the original crate texture, never a flat replacement. Capture the ordinary voxel's exact exterior faces from the shared chunk mesher, retaining their atlas UV, vertex shading and ambient occlusion, and draw the hollow body and hinged lid with the active chunk material, including gameplay lighting. The body keeps its original size and texel mapping until the shrink. Two transient meshes (at most sixteen simultaneous openings) are removed after 0.85 seconds; the lid rotates toward vertical away from the hit face, then the whole shell shrinks toward its floor anchor. Under a solid ceiling the vessel shrinks while opening to stay within its original space. A reward spits upward from the opening with the chest launch and warm sparks. No new texture, palette, light or physics body.

### 7.4 Screen feedback (Mat's table, made gentle by Ply)

Shake is positional only (**no camera roll**: Mat's 1° roll lost), offset = amplitude × 0.12 m, exponential decay half-life 0.08 s; chained events within 250 ms take the **max**, never the sum.

| Event | Shake | Flash | Other |
|---|---|---|---|
| Intention hits block | 0 | 0 | ring + 2 motes |
| Block breaks, tier 0–1 | 0.04 | 0 | block pop 1.08, 0.03 s |
| Block breaks, tier 2–3 | 0.10 | 0 | low thud, +6 light motes |
| Projection released | 0.08 | 0 | §8.6 |
| Room seals (doors slam) | 0.12 s (`hud.shake`) | 0 | ≤ 12 dust chips per door from the frame ramp at the threshold (§7.3) |
| Player hit | 0.20 | 0 | vignette `life.dark` peak 0.35 → 0 in 0.4 s, world desaturates 30 % for 0.15 s. **As built (issue #268, 2026-11-20):** a hit with a source shows the vignette as a glow on the screen edge on the source's side instead of the ring (`#hurt-side`: a radial gradient of `life.dark`, a circle of 35 vmax centred on the edge, the same peak 0.35 and 0.4 s); a hit with no source keeps the ring. The world desaturation is not built |
| Bomb fuse | 0 | 0 | crack emissive pulse ≤ 2.5 Hz with rising brightness, scale swell 1.0 → 1.25, rising pitch (Mat's 12 Hz ramp lost). **As built (2026-10-27):** a placed bomb is the seed model (`src/render/seed-model.ts`, `fuseSeed`), upright on the floor, never the old blinking cube (it blinked at 8 and 16 Hz, against the 3 Hz rule). Its pulse rises smoothly from 0.8 Hz to 2.5 Hz over the 1.8 s fuse (phase integrated, no jumps), seam brightness 0.7 → 1.0, the `light.ember` halo from 0.35 to 0.7 opacity and from 1.3 × to 2.2 × its size, and the seed swells 1.0 → 1.25, growing up from its base. A white bomb (a love bomb, placed at positive polarity) pulses the same way in the pale ramp of §7.8 |
| Bomb explodes | 0.50 within 4 m → 0 at 12 m | `light.core` 35 % → 0 in 0.15 s (Reduced 15 %, Off 0) | white-hot sphere 0.08 s, ring 0 → radius in 0.2 s, virtual light 0 → 3 → 0 in 0.3 s, debris shards at 2× glow. A white bomb (§7.8) explodes as the love explosion of §7.7 instead: a shake of 0.15 (as the love missile), nothing thrown |
| Practice picked up | 0.10 | path glow 25 % → 0 in 0.3 s | 30 path-glow motes spiral up |
| Room cleared | 0 | 0 | the clear wave (§5.2) |
| Health ≤ 1 heart | 0 | 0 | the last HUD heart beats (§10.2). No vignette by default (Mat's heartbeat vignette is opt-in) |

### 7.5 Attack marks (as built, 2026-10-29)

Every attack shape (`enemies/attacks.ts`) is drawn in texel cube marks, in one of three groups (§7.6): **warning yellow** while a hurting attack is coming, **attack red** when it is live, and the **pale cold ramp** when it does not hurt. A **telegraph** is dashed marks at 0.09 m (`attack.warn.base` when it hurts, `cold.body` when not), and a growing ring also draws its **full reach** while it is a warning (`attack.warn.dim`), so you see how far it will go; telegraphs shed a rising mote now and then (pale, `cold.white` in their last 30 %). A **live** attack's marks are `attack.red.base` (or `cold.white` when it does not hurt) at 1.8× size, a live ring stands as a second row at about 70 % of its height (the low wall you jump), and it sheds three sparks a frame along its front (`cold.white` and `cold.body`: particles are never red). Heavy boss impacts (`quake`) shake the screen by distance and throw chips of the floor's own ramp, at most 40 per event. Nothing in an attack is warm.

### 7.6 Attack colour: what hurts is red (ruling, issue #47, 2026-10-29)

**Ruling.** Owner: "Enemy attacks look like particles: damage must read red, particles pale blue-white." The pale cold ramp had made the attacks of tall projections read as dust. An attack that deals damage is red once it lands, and yellow while it warns; particles, decoration and anything that does not hurt are very light pale blue-white. The classification is by what the strike can do, not by the move's name (`harms` in `enemies/attacks.ts`):

**Ruling amendment (owner, 2026-10-31): "attacks that deal damage stay RED when they are live. Warnings (avisos: anything that telegraphs an attack before it lands) must be YELLOW, not red. Particles and decoration stay pale blue-white. Non-damaging things stay as they are."** The warning of a hurting attack is `attack.warn.base` (the reach ring of a growing one `attack.warn.dim`); the live blow is `attack.red.base`. Omens are not attack warnings: an omen warns of a projection's arrival, not of a blow, so its motes stay pale (`OMEN_COLORS`, SEAL-AND-OMENS).

| Strike | Hurts? | Marks | Particles |
|---|---|---|---|
| A blow with damage (ring, line, sweep, a landing, a bolt or cube shot) | yes | yellow `attack.warn.base` while it warns, red `attack.red.base` live | pale |
| A telegraph with no damage that warns of a blow (a charge's aim line, a slam's landing mark, an inhale's mouth ring) | yes (`warns: true`) | yellow `attack.warn.base` | pale |
| A field that stings (`sting`) | yes | red | pale |
| A field that slows or mutes | no | pale: `cold.body`, live `cold.white` | pale |
| A pull (a drag toward a point) | no | pale | pale |
| Omen motes, impact and dust chips, telegraph motes, the sparks along an attack | no | pale | pale |

- **Tokens:** `attack.red.base` `#F23D33` (live, §3.4); the warning is `attack.warn.base` `#EEE33C` and `attack.warn.dim` `#A8A02E` (§3.4 amendment 2026-10-31). `attack.red.base` is the only red besides `life.*`; `attack.red.dim` is no longer drawn. Measured: `attack.red.base` ΔE 23 and `attack.red.dim` ΔE 20 from `life.heart` (normal vision), both ≥ 20 from `cold.white` and `cold.body` under all four simulations (`tests/attack-colour.test.ts`).
- **Particles** use `cold.white` and `cold.body` only (`PARTICLE_TINTS`). Omen motes moved from `cold.dim` to `cold.body` then `cold.white` (`OMEN_COLORS`).
- **Not changed, by design:** the enemy's own eye and tell lights (`cold.white`, the family eye, §8.3), the boss hurt flash, the gold light that rises when a projection is released (§8.6: the player's light returning, not an attack), and the matter chips of a spawn or a break (§7.3). These are not attacks and are not decoration of an attack; the owner may rule otherwise.

### 7.7 Dr. Launcher's missile and the love explosion (art agent, 2026-11-02; OWNER to confirm)

The practice Dr. Launcher (path Miracles, quality 3; [ROCKET-LAUNCHER.md](../design/built/practices/milagros/DR-LAUNCHER.md)) launches a carried bomb as a missile with a quick double tap of the fire control. Drawn by `src/render/missile-view.ts` (`MissileView`, `MISSILE_TRAIL`, `LOVE_BLAST`).

| Part | Positive (the love explosion) | Negative (the bomb) |
|---|---|---|
| Body | **The white bomb** (`buildSeed('love')`, §7.8), the same model as a white bomb, at the placed size (0.72), turned so its tip leads along the flight, rolling 0.4 turns/s (owner, 2026-11-06: a positive missile is white) | The black seed (`buildSeed('bomb')`, §10.2) |
| Seams | As built: `light.core` heart, `light.hot`, `light.ember` lips, breathing ±10 % on 2 Hz and 1.3 Hz clocks | Banked: the seam colours multiplied by `light.ember` (orange, no white) |
| Halo | `light.gold` at 0.45, at the seed's centre | `light.ember` at 0.3 |
| Plume (5 additive, fog-exempt puffs behind the tail, a comet tail about a block long) | `light.core` core, three `light.gold` puffs, a small `path.milagros.base` puff at the tail end | `light.ember` core, three `light.dusk` puffs, the `path.milagros.base` puff; all at 0.75 of the positive strength (0.6 hid the plume on the light floor-1 rock in greyscale) |
| Run-up | The plume grows from 40 % to full length over the first 0.35 s of flight (the acceleration), then holds | Same |
| Trail particles (`MISSILE_TRAIL`) | `light.gold`, `light.core`, `path.milagros.base` | `light.ember`, `light.dusk`, `ink.ash`, `path.milagros.base` |
| Blast | **The love explosion** (`LOVE_BLAST`): bursts of `light.gold` (the largest: repair), `light.core`, `path.milagros.glow` (the love), and 10 red hearts (`life.heart`) on a ring round the centre; when the player is in range and healed, 8 more rise round the player (issue #264). A heart particle is the red pickup heart's 9 × 8 cube mask (`HEART_PICKUP.red`), one texel deep, its `life.dark` texels shaded by their value against `life.heart`, on its own `InstancedMesh` (`Particles.hearts`, `src/render/particles.ts`); it turns about the vertical to face the eye, rises at 0.9–1.5 m/s with no gravity (light, §7.3), lives 0.8–1.3 s and shrinks over its last third. No matter chips, a shake of 0.15 (as the love missile), nothing thrown: nothing breaks | The bomb's blast, unchanged (§7.4) |

- **Rules it keeps.** The missile is the player's: warm, no `cold.*`, no `life.*`, no attack red. The path hue is only the small tail puff and one trail token in three or four (≤ 40 %, §7.1). Polarity is told by brightness and white versus ember, as the intention's polarity is (§14.1), so it holds under every vision simulation: the positive plume has a `light.core` centre, the negative one never does. Nothing alternates faster than 3 Hz (the fastest clock is 2 Hz, ±6 %; the roll passes a seam under 2 Hz). It is not a cube and not a tumbling shape: the hostile shot's grammar is not touched (§7.2).
- **Why the seed, not a rocket.** A missile is a bomb from the counter, and a thing the player carries and lets go is the same model in both states (feedback round 3). A tube with fins would be a weapon; a seed that flies is a bomb sent where you look.
- **The icon** (12 × 12, four colours, fill 45, alpha-mask IoU ≤ 0.48 against every other icon, no border touched): a round seed flying to the upper right, its lit side in `path.milagros.base`, its shade in `path.milagros.dark`, a stepped seam in `path.milagros.glow`, and, past a one-pixel gap, a teardrop of exhaust with a `bone.paper` core in `path.milagros.glow` at the lower left. Rejected drafts: a long diagonal egg with a straight light seam read as a quill (pointing is the Critic's, §11 motif 6); a flame joined to the body read as a drumstick; an upright egg was 0.87 IoU from Forgiveness. No `light.*` (the item's concept is not light itself, §10.1). Item colour `path.milagros.glow`.
- **Meaning test.** (a) It stands for transcending limits (`no-impossible`): the bomb you carry no longer falls under its own weight; the love explosion (our own concept, no id yet) is the bomb that mends instead of breaking. (b) The player's light side: `light.*`, the Miracles hue and the seed's own husk. (c) The intention launches it; on contact the positive one mends, heals, warms and grows, and the negative one breaks through as a bomb does. (d) Without text: a glowing seed flying tip first with a plume reads as a launched bomb; white-gold versus ember reads as mend versus break. (e) A seed and light, no weapon shapes, no sacred symbol, no mental-health imagery.
- **Not verified by capture** in this change: the gallery section `?gallery=missiles` (both polarities at launch and in flight, on floor 1 and floor 4, at 8 and 20 blocks in fog, the five path ramps with glyphs, the particle tokens and the Miracles icons) was built but not captured by the art agent; the owner or the main session captures it in colour, greyscale and the three CVD filters before the practice ships.

### 7.8 The white bomb (love bomb)

**Ruling (design lead, W4-B, 2026-11-05; the owner decided the rule, the look is to be signed off by the art gate).** A bomb placed while the polarity is positive is **white**, and its fuse ends in the love explosion of §7.7. A negative bomb stays the black bomb (§7.4, §10.2). The white bomb is a variant of the seed model (`buildSeed('love')` in `src/render/seed-model.ts`, one palette table `LOOKS`), not a new material and not an instance tint: `MAT.bomb` stays, so there are no new atlas tiles or material names.

| Part | White (love bomb) | Black (bomb) |
|---|---|---|
| Husk ramp (shade, body, lit top-left) | shade `bone.paper`, body `light.core`, highlight `light.core`; the cap `bone.paper`; the husk material is emissive `bone.paper` at 0.35, so its shaded faces stay cream, not khaki | `mat.seed.dark`, `mat.seed.base`, `mat.seed.hi`; the cap `mat.seed.dark`; emissive `ink.void` (unchanged) |
| Seam lips and branches | lips `light.core`; the lip ends and the branches `light.hot`; no `light.gold` on the white bomb | `light.ember`, the ends `light.dusk` |
| Inside the seam, heart | `light.core`, heart `light.core` | the same |
| Halo | `light.core` at 0.3 at rest (the positive missile's halo of §7.7 stays `light.gold`) | `light.ember` at 0.35 |
| Fuse | the same `fuseSeed` pulse, 0.8 to 2.5 Hz (under 3 Hz), the halo to about 0.8 (`fuseSeed`: rest 0.3, plus 0.35 at the end of the fuse, plus a 0.12 wobble) | the same |

- **Why this look.** The husk stays warm (`bone` and `light.*`, never `cold.*`), so it never reads as a projection's pale husk, and it reads white, not gold or khaki. Polarity is told by value: a pale husk with a light.core halo against a dark husk with an ember halo, so it reads in greyscale. Ribs and the top-left light are kept from the black seed.
- **Owner decisions (2026-11-06).** (1) A positive missile is white: it flies as this white bomb (§7.7, built in `src/render/missile-view.ts`). (2) A love explosion turns the lava in its sphere into water at the same level, with a steam puff (built). (3) A white bomb always explodes with love, including when fire or lava reaches it: built for lava (fused at once); fire sets off no bomb today, so the fire case is not built. (4) White bombs exist underground as well as in the sky (built). (5) The first bomb shows no polarity hint (built: there is none). Design text: [BOMBS](../design/built/blocks/BOMBS.md).
- **The rule (owner, 2026-11-05, provisional).** Polarity is captured at placement and stored per debris slot (`DebrisSystem.love`), cleared when the slot is freed or reused. Changing polarity later does not change a placed bomb. A white bomb caught in a negative blast is fused to 0.12 like any bomb and still goes off as a love explosion. The rule holds in the dungeon and in the sky.
- **Meaning test.** (a) It stands for the bomb that mends (`no-impossible`, §7.7): the same bomb, which mends instead of breaking. (b) The player's side: `light.*` and the seed's own warm husk. (c) The fuse does its work: the blocks in the sphere are mended, none breaks, nothing is thrown, the player is never hurt (a projection in the sphere takes the positive share of the damage), no other bomb goes off, and a love explosion leaves doors alone. (d) Without text: a pale seed with hot white seams and a white halo reads as mend, a dark one with ember seams as break. (e) A seed and light: no weapon shape, no sacred symbol, no mental-health imagery.
- **Gate status.** The gallery section `?gallery=bombs` (both seeds at rest and at fuse 0.3, on the light deck and on the void, and both at 20 blocks in floor-1 fog; colour, greyscale and the three CVD filters by `&filter`) is built. Signed off by the Opus art reviewer in round 3 (below); the CVD filters and the 20-block fog frames are deferred by the owner.
- **Art gate, round 2 (Opus art reviewer, 2026-11-05, on `ec2d966`): not passed.** Greyscale passes (pale against dark on both grounds). Colour still reads as a pale gold-khaki egg, not white: sampled on the void at rest, the dominant pixels are about `#D8C060`, `#D8A848` and `#A8A878`, and almost none are near white. Two causes: the husk is lit by the Lambert material, so `light.core` and `bone.paper` shade to khaki on every face that is not lit; and the unlit `light.hot` lips with `light.gold` ends and branches cover much of the front. Remaining change, in `src/render/seed-model.ts`: (1) `LOOKS.love` lip `light.core`, inner `light.core`, lipEnd and branch `light.hot` (no `light.gold` on the white bomb); (2) `haloRest` 0.3 and `haloBreathe` 0.3 (it is 0.45, above the 0.3 the fix asked for); (3) give the white bomb its own husk material, `MeshLambertMaterial({ vertexColors: true, emissive: pal('bone.paper'), emissiveIntensity: 0.35 })`, so its shaded faces stay pale cream instead of khaki. Then recapture colour and grey. Captures of this round: the reviewer's report. **Applied (2026-11-05, the round 2 seed fix):** the three changes above are in `src/render/seed-model.ts`, and the §7.8 table is their record (the halo at 0.3, the seams `light.core` with `light.hot` ends and branches, the emissive husk). The sign-off stays pending for the Opus reviewer's recapture.
- **Art gate, round 3 (Opus art reviewer, 2026-11-05, on `9743fc2`): passed, signed off.** Rendered `?gallery=bombs` in colour and with `&filter=grey`. Colour: the white bomb reads as a white (warm, bone-cream) egg beside the black seed. Sampled on the void at rest (200 x 200 canvas, lit pixels only), the dominant pixels are about `#D8C8A8` and `#D8C8A0` (shaded `bone.paper`) with `#E8D8B0` tops, no khaki (`#A8A878` is gone), and gold (`#D8B060`, the `light.hot` ends and branches) is about 12 % of the seed; at fuse 0.3 most pixels are `#F8E8C0` to `#F8F8F0`. The black seed on the same ground has no near-white pixels and is mostly `#C88830` seams on a dark husk. Greyscale: pale against dark on both grounds, at rest and at fuse. The meaning test of this section holds. Deferred by the owner, not missing: the three CVD filters and the 20-block fog frames. Captures: the reviewer's report.

### 7.9 The breath (Remember Breathing, 2026-11-28; OWNER to confirm the look)

- **Side and meaning.** The player's light, breathed out: the practice is a breath, so the beam leaves the mouth, the middle of the body, never a hand (owner, 2026-11-28). `concept:` breath. The intention burns and frees what it meets, as before.
- **Look.** The technique of a charged beam from an earlier game of the owner's, in our palette: three layers on one path, an additive halo `path.will.glow` at 0.35 opacity (1.9 × the width), a solid body `path.will.base` at 0.9 (it reads on any wall), an additive core `light.core` at 0.95 (0.42 ×). Thin at the lips (12 %), open after 3 blocks (first person: the part nearest the eye stays a thread); the far end trails the aim, the middle shimmers 0.012 blocks (motion, not a flash). A `light.hot` glow gathers at the mouth while charging and sits where each main ray meets a block. No scene light: glows are additive sprites.
- **Gentle.** Brightness is constant for the whole second; only the width swells (0.08 s), breathes (±0.015 at 1.4 Hz) and fades (0.3 s). The charged glow breathes at 2 Hz, under the 3 Hz rule.
- **Gate status.** Not captured: no `?gallery` section exists for weapons, and the browser check was not run. The gate stays open until the captures (colour, greyscale, the three CVD filters, 20 blocks in fog) are taken.

---

## 8. Creatures (projections)

### 8.1 The method (Cre r1, amended)

A projection does not ship until every step is written in its def:

1. **Pattern → verb.** One sentence in the player's voice ("*Are you sure?*") and the one verb it does in play. If the verb doesn't teach the pattern, change the verb first.
2. **The need underneath.** "It wants you to ___." It drives the face, the death and the touching moment.
3. **Path.** Whose shadow it is (`path.*.shadow` body tint; true hue only on the release shard). Mea's mapping.
4. **Glyph.** A silhouette a child draws in 3 strokes, readable in solid black at 24 px from front *and* side; unique (mask IoU < 0.8 against every other).
5. **Size class** (height is meaning: smaller looks up and needs; taller looks down and judges).
6. **Value class** (dark or pale husk, §8.2), with the reason.
7. **Face:** 4 frames.
8. **Motion:** rhythm (Hz), signature move, tic, telegraph ≥ 0.4 s.
9. **Sound:** a 2–4 note motif that is dissonant in idle and **resolves** on release.
10. **Release:** the pose that is the opposite of its shape, the shard.
11. **The touching moment** in one sentence. If you can't write it, go back to step 2.
12. **Gate:** `?gallery` captures pass (§12.5).

### 8.2 Body rules (Q5: made of the room *and* readable)

**Ruling: projections take the host room's *pattern*, never its *value*** (Mat r2, Cre r2, Tech, Ply).

- **Grid:** every box and offset in integer texels (1/16). Limbs 2 or 3 texels thick, never thinner; no detail under 2×2 on the face. One asymmetry per creature.
- **Host material:** the most common solid material within 4 blocks of the room centre at spawn (cosmetic only), or the def's `skinBias` if present. The creature atlas is cached per (type, host material), built at floor load.
- **Skin:** host pattern and grain, recoloured: tint 40 % toward the path shadow, then value-mapped to the class:
  - **Dark husk** (Doubt, Panic, Procrastination, Distraction, Comparison, the Shadow, Resistance): body mean **L* ≤ 14**; a 1-texel **`cold.rim`** on the top edge and side edges of each face (full ring on top faces): a cold backlight that holds against every floor (ΔL* ≥ 25 vs every rock base).
  - **Pale husk** (Inner Critic, Perfectionism's shell, the Impostor's frame): body mean **L* ≥ host + 20 and ≥ 55**; outer texel ring of each face at 70 % value (Cre's "3D outline").
  - Gate: body or rim differs from the host tile average by ΔL* ≥ 20 on every floor (test, per class).
- **Overlay:** one pattern-specific motif on the skin (Doubt's wisps, the Critic's ink ticks, Panic's cracks).
- **Contact AO** (bottom 2 texel rows of each part's side faces −15 %) and a **blob shadow** quad (Tech).
- **Inverted-hull outline** (`ink.void`, 1 texel along normals, +1 draw call): shipped as the **"High-contrast projections"** setting, default off, auto-enabled for any type that fails the gallery greyscale check (Tech/Ply). Dir/Cre's "always on" lost on cost: the rim/ring is free.
- **Colours:** ≤ 8 palette keys per creature (4 host + 4 own).
- **Banned:** skin band, human features (noses, ears, hair, lips), clinical props, real weapons, tears, religious figures, `light.*`, `life.*`, true path hues in content.

### 8.3 Eyes and faces

- **The eye is a light in a socket** (Cre r2, resolving Mea r1 "hollow, no pupil" vs Cre r1 "moving pupils"; Mea and Ply accepted it in r2): a dark socket (`ink.void`, ≥ 3×3) holding a **2×2 `cold.white` light** that moves ±1 texel to look at you, away or up. No pupil, no white of the eye: nobody is behind a pattern, yet it can gaze. Idle 0.6 emissive, telegraph 1.0. One family eye for every projection (bosses use eye *blocks* with the same rule).
- **Halo** (owner, 2026-12-06: "make the enemies' eyes glow a little so they can be spotted"): every cold light named `eye`, `tell` or `core` (never a warm one: a captive core stays the player's light) gets one additive soft sprite just in front of it, 0.6 blocks across at opacity 0.13 of `cold.white` (first 0.7 at 0.2; owner, the same day: "a little strong"), so a projection is findable in a dark room. It is shown only while the projection is hostile (an ally, a presence or a creature has none), it never lights a block (no dynamic light, §15.1), nothing pulses, and the eye's own material is unchanged. Code: `src/render/eye-glow.ts`, one shared material and texture, `tests/eye-glow.test.ts`.
- **Tell:** at least one emissive feature ≥ 2×2 texels on the front in the idle frame, fog ×0.3 (Ply/Tech test).
- **Face = texture on the head's front plane**, 4 frames, swapped instantly (UV offset): `idle`, `telegraph`, `hurt`, `release`. Mouths optional and only if the mouth *is* the pattern. The `release` frame is always softer than idle.
- **Head turns to the player** (yaw clamp ±45°, 6 rad/s, stepped).

### 8.4 Size classes and caps

| Class | Height | Head : height | Max boxes | Bones |
|---|---|---|---|---|
| Small | 0.5–0.9 (body) | 45–85 % | 10 | ≤ 8 |
| Medium | 1.0–1.5 | 35–45 % | 14 | ≤ 12 |
| Tall | 1.7–2.1 | 18–28 % (small head = rigid) | 16 | ≤ 12 |
| Boss | 3–6 | face spans 2×2–4×4 blocks | real voxels + ≤ 48 detail boxes | ≤ 12 |

Absolute cap 24 parts (Tech), model bounds within ±25 % of the hitbox. Pitiful patterns (safety, belonging) get heads ≥ 35 %; judging and comparing patterns get small heads.

### 8.5 Animation and timing

- **Materialisation, 0.9 s at the room centre** (owner rule: always visible at the centre). 0.00–0.25 s: the centre floor block shows a `cold.dim` crack overlay; 6–10 texel cubes of host material rise from the floor and nearby walls toward the spawn point (pulled out of the room); a hum at the motif root. 0.25–0.70 s: boxes assemble bottom-up, each 0 → 1 in 0.12 s with a 1-frame overshoot to 1.08. 0.70–0.90 s: the face is painted last; eye lights open 0 → 0.6 over 0.2 s; the first thing it does is look at you. Invulnerable and harmless throughout.
- **Stepped poses at 12 fps** (rotations snap to keyframes); world position smooth at 60 fps.
- **Breath:** torso Y scale ±3 % at the creature's Hz. **Squash/stretch** ≤ ±12 %.
- **Tic** every 2–5 s, seeded by actor id.
- **Telegraph ≥ 0.4 s, three channels at once:** the `telegraph` face, one body part to an extreme pose, a sound. The part that will hurt flares toward `cold.white`; any pulse ≤ 2.5 Hz; monotonic brightening steps are not flashes.
- **Hurt:** `hurt` face 0.15 s, head knocked 6–10°, flash to host `hi` 0.06 s.
- **Rotation pivots** at joints (hips, shoulders), never box centres (bug fix).

### 8.6 Release (death)

1. Hit-stop 50 ms; face → `release`.
2. Release pose 0.3 s, pattern-specific, the opposite of its shape.
3. Dissolve: host chips fall (3 per box, cap 24) and drain to grey; `light.gold` motes rise (cap 16).
4. **The shard:** a 0.1875 cube turned 45° on two axes, `light.hot` core with a 1-texel rim in the path's **true** hue, rises 1.2 blocks over 1.0 s spinning 0.5 rev/s, fades. Mental transmutation shown, not explained: the same hue moves from its dull pole (body tint) to its bright pole (shard rim) (Mea). Cosmetic today (OWNER Q5).
5. The motif resolves (dissonant → consonant, soft sine).
6. No gore, no scream, no hurt frame at death. The last image is a softer face.

### 8.7 Bosses become architecture

Bosses are real breakable voxels from the floor's material set (Cre, Tech: own voxel grid + the existing mesher, 1–3 draw calls). Eyes are luminous socket blocks (`cold.white`). Each boss has a **core vessel** block that shows captive light through its cracks; exposing it and hitting it triggers the release. Phases: how it presents itself → how it fights when threatened → what it is underneath (smaller, more pitiful). Death writes its voxels into the world as **architecture you use** (stair, bridge, light).

### 8.8 FINAL SPEC: Doubt — "Are you sure?"

- **Need:** it wants you to not fail; it keeps you still because still is safe. **Path:** Mind (shadow `#4A3663`). **Class:** medium, **dark husk**. **Glyph:** **?** (side view).
- **Changes from Cre r1 (Cre r2):** the knock-kneed legs read as a crying child (banned), so the legs become a heavy dragging **sack of stones**: doubt carries weight. Head ratio 38 %.
- **Boxes** (texels w × h × d; origin at the feet, +z faces the player). Height 21 texels = **1.3125** (hitbox 1.6, within 25 %).

| # | Part (bone) | Size (texels) | Units | Placement |
|---|---|---|---|---|
| 1 | sack (root) | 10 × 4 × 8 | 0.625 × 0.25 × 0.5 | y 0–4; pivot at front-bottom edge; tilts 4° per scoot |
| 2 | torso | 8 × 7 × 6 | 0.5 × 0.4375 × 0.375 | y 4–11, rest pitch 20° forward |
| 3 | neck | 3 × 4 × 3 | 0.1875 × 0.25 × 0.1875 | from torso top, pitched 45° forward (the hook of the "?") |
| 4 | head | 9 × 8 × 8 | 0.5625 × 0.5 × 0.5 | 4 texels forward of the torso, tilted 25° down; face 9 × 8 |
| 5–6 | upper arms | 2 × 5 × 2 | 0.125 × 0.3125 × 0.125 | hanging from the shoulders |
| 7–8 | forearms | 6 × 2 × 2 | 0.375 × 0.125 × 0.125 | **crossed over the chest** at y 8 and y 10: it holds its own elbows |

- **Palette** (F1 reference after value mapping): outline `ink.void`, dark `#1A1520`, base `#262030`, hi `#352C42` (mean L* ≈ 14), rim `cold.rim`; overlay 3–5 `cold.dim` 2×1 wisps drifting 1 texel / 0.5 s (stepped); eyes `cold.white`, sockets `ink.void`; brows 1 texel `ink.void`.
- **Face frames** (9 × 8): sockets 3 × 3 at rows 2–4, cols 1–3 and 5–7.
  - `idle`: lights 2 × 2 look at you, then slide 1 texel down and away after 0.6 s: it can't hold your gaze.
  - `telegraph`: sockets 3 × 4, lights 2 × 3 at 1.0.
  - `hurt`: lights squeezed to 2 × 1.
  - `release`: lights at the top of the sockets (looking up at you), brows lifted 1 texel.
- **Motion:** breath 0.4 Hz. It drags itself in stepped scoots (sack slides 2 texels per step at 12 fps). Every ~1.4 s it stops 0.5 s to reconsider (head turns ±25° left and right): OWNER Q4, a behaviour change that opens an escape window. Tic: a slow head shake.
- **Telegraph 0.5 s** (within 1.5 m, before contact damage can apply): forearms uncross and open (it reaches for you), lights to 1.0 and widen, a rising minor-second "hm?" that never lands.
- **Release:** torso and neck snap upright, so the "?" becomes a "!" for 0.3 s; head level; it looks at you with clear eyes. Dissolve; shard with a Mind rim. Motif: minor second → unison.
- **The touching moment:** it never attacks on purpose; it holds on so you don't go. Released, it finally stands up straight.

### 8.9 FINAL SPEC: Inner Critic, "the Lectern" — "That's not good enough."

- **Need:** it wants you to be accepted, so it judges you first, before anyone else can. **Path:** Mind. **Class:** tall, **pale husk**. **Glyph:** **Γ**.
- **Why a lectern (Cre r2, endorsed by Ply's critique):** the r1 stilt-man was still a human body. The Lectern has **no legs, no torso, no hands**: a stack of ruled pages on a post, a mask, a quill. Cold and administrative, never flesh. It **glides**, never walks.
- **Boxes** (texels). Height 31 texels = **1.9375** (hitbox 1.9).

| # | Part (bone) | Size (texels) | Units | Placement |
|---|---|---|---|---|
| 1 | foot (root) | 8 × 2 × 6 | 0.5 × 0.125 × 0.375 | y 0–2 |
| 2 | post (root) | 2 × 2 × 2 | 0.125 cube | y 2–4 |
| 3–9 | slabs s1–s7 | 8 × 3 × 6 each | 0.5 × 0.1875 × 0.375 | y 4–25; x offsets 0, +1, −1, 0, +1, 0, −1 texel; rest yaw ±3° alternating: a stack of marked papers |
| 10 | mask | 7 × 6 × 1 | 0.4375 × 0.375 × 0.0625 | y 25–31, front flush +1 texel, tilted back 5° |
| 11 | quill | 2 × 2 × 12 | 0.125 × 0.125 × 0.75 | from the right edge of s6 at y 23–25, pointing forward (+z): the bar of the Γ. Its last 2 texels are the **nib**, emissive `cold.white` 2 × 2 seen end-on: the tell |

  11 boxes, 10 bones (foot+post, s1–s7, mask, quill).
- **Palette:** paper dark `#8C93A0`, base `#C9CFD8`, hi `#E4E8EE` (cold chalk, chroma ≤ 0.02, far outside the skin band; L* 83 vs F1 brick 38), host pattern kept as faint ruled lines; overlay `ink.line` tick marks, 1 per 4 × 4 texels; 70 % edge ring; quill shaft `ink.line` with a `cold.dim` highlight; on its back (back faces of s3–s5) a 5 × 5 `ink.line` **✗**. The red pen (Cre r1/r2) is gone: red is life.
- **Face frames** (7 × 6 mask): sockets at row 2, cols 0–2 and 4–6 (edge to edge, narrowed).
  - `idle`: slits 3 × 1 with 2 × 1 lights at 0.6.
  - `telegraph`: sockets 3 × 2, lights 2 × 2 at 1.0.
  - `hurt`: the mask tilts down 20° and the slits close (lights off, 0.15 s): it covers its own face.
  - `release`: soft 2 × 2 lights at 0.6, socket corners rounded, a 2 × 1 `ink.line` neutral mouth.
- **Motion:** breath 0.25 Hz (the stack compresses 1 texel: holding it in); turns in stiff 15° steps at 12 fps; glide strafe. Tic: the nib taps forward 1 texel, a dry *tick*.
- **Telegraph 0.6 s** (matches today's wind-up): the quill rises 15°, the nib goes 0.6 → 1.0, slits open to 3 × 2, a dry "tsk-tsk" falling a tritone. Shot: the ✗ judgement in an arc, in the attack red (§7.2, §7.6), leaving an ink ✗ decal for 3 s.
- **Release:** the quill lowers and lies flat across the top of the stack; the slabs **fan open** (each rotates 8–20° around its back edge, stepped) and their undersides are **blank** (paper hi, no ticks); the ticks fade to paper over 0.4 s; the stack bows forward 15°, the first time it bends. Shard with a Mind rim. Motif: tritone → fifth.
- **The touching moment:** when it turns, you see the ✗ on its own back: it judges first because it is the most afraid of being judged. Released, its pages are blank: room to begin.

### 8.10 FINAL SPEC: Panic — "Something is wrong, something is wrong."

- **Need:** it wants to protect you; an alarm that rings when nothing is on fire. **Path:** Will (shadow `#634D36`; fire turned inward). **Class:** small, **dark husk**. **Glyph:** **✳**.
- **Boxes** (texels). Body height 13 texels = 0.8125; raised arms reach 17 (1.0625) (hitbox 0.9).

| # | Part (bone) | Size (texels) | Units | Placement |
|---|---|---|---|---|
| 1 | body/head (root) | 10 × 10 × 10 | 0.625 cube | y 3–13; head ratio ≈ 77 % (it is all head) |
| 2–3 | arms | 2 × 5 × 2 | 0.125 × 0.3125 × 0.125 | from the top corners, **raised up and out 30°** (hands up) |
| 4–7 | legs | 2 × 3 × 2 | 0.125 × 0.1875 × 0.125 | at the four corners, spider-quick (2 bones, diagonal pairs) |
| 8 | core | 6 × 6 × 6 | 0.375 cube | centred inside the body; emissive captive light seen through cutout cracks (`alphaTest`) |

- **Palette:** body outline `ink.void`, dark `#16100E`, base `#1F1714`, hi `#2E2219` (near-black, Ply), `cold.rim` rim, 3–4 hairline cutout cracks per face (≤ 10 % of texels); core `captive.smoulder` at 0.4 in idle. The r1 red body with green eyes lost (the classic CVD failure, and invisible in fog).
- **Face** (front 10 × 10): sockets 4 × 4 at rows 2–5, cols 1–4 and 6–9; lights 2 × 2 jittering ±1 texel at 6 Hz (positional); mouth a 2 × 2 "O" in `ink.void` at rows 7–8, cols 4–5.
  - `telegraph` (last swell step only): eyes squeeze shut (sockets 4 × 1, lights off), mouth 2 × 1: it doesn't want to.
  - `hurt`: lights 3 × 3, eyes wider still.
  - `release`: lights become 2 × 1 arcs at 0.4 (closed eyes), mouth a 2 × 1 exhale.
- **Motion:** positional vibration ±1 texel at 20 Hz on the body only (motion, not a flash: allowed, Ply r2); zigzag rush; breath 2 Hz, 6 Hz during the fuse.
- **Telegraph:** today's 0.9 s fuse in **three stepped swells** every 0.3 s: scale 1.0 → 1.15 → 1.30 → 1.45. The core brightens monotonically: `captive.smoulder` 0.4 → `captive.ember` 0.7 → `captive.ember` 1.0 → **`cold.white` 1.0 on the last step: the alarm goes white** (Dir's "never gold", Mea's "fire turned inward"). Each step is a heartbeat thump, **spatialised on its body, never screen-wide** (Ply). A `cold.body` dashed danger ring (2 px dashes, `cold.deep` gaps) on the ground expands to the burst radius (2.2) over the fuse.
- **Burst:** a `cold.white` sphere for 0.08 s, breaks blocks (gold shards fly from *their* cracks, as with any break: what it breaks is often the way forward).
- **Release before bursting:** it sighs: deflates to 0.8 over 0.4 s, one slow 0.5 Hz breath, eyes close, dissolves; shard with a Will rim. Motif: heartbeat → a single soft low note.
- **The touching moment:** tiny and terrified with its hands up, it shuts its eyes before it goes off, and what it breaks is often the way forward.

### 8.11 Final sketches: the next projections and the bosses

| Projection | Need · path · class · glyph | Body | Face and motion | Release |
|---|---|---|---|---|
| **Procrastination** "Later." | rest, protection from overwhelm · Will · medium, dark · **≡** | 3 crooked stacked boxes (12, 10, 8 texels wide), 1.375 tall, skinBias crate; a smaller box tucked under its "arm" like a pillow; `captive.smoulder` banked ember in the gap between boxes | heavy-lidded 3 × 3 sockets with the top row covered (2 × 2 light visible below); breath 0.3 Hz; scoots; tic: a yawn (mouth 3 × 3 for 0.6 s); telegraph: slow lean 0.8 s then topples; when hit the top box slides off as a smaller Procrastination (OWNER Q4) | the last box settles and **becomes a real loose crate** with gold crack lines: the postponed task becomes material |
| **Distraction** "Ooh, what's that?" | relief, novelty · Mind · small, dark · **⋈** (moth) | 6-texel cube body, 2 wing plates 6 × 1 × 5 flapping at 12 fps, antennae 1 × 4 × 1; hovers at eye height. Replaces DESIGN's bat (an animal is not a pattern; Mea) | huge 3 × 3 sockets whose lights **never look at you** (they look at the nearest light, pickup or item); wings shimmer `cold.dim` ↔ `cold.body` at ≤ 2 Hz (Cre's gold hue-cycling wings lost: gold on a projection, and a cycling hue); telegraph: wings snap flat 0.4 s before a dart | it lands, folds its wings and **looks at you for the first time** |
| **Perfectionism** "Not yet." | to be loved without fault · Body · tall, pale shell over a dark core · **▣** | 1.75 tall symmetrical golem: 6 polished plates (`#E4E8EE`/`#C9CFD8`, hairline `ink.line` seams, skinBias pedestal) over a small rough figure 0.875 tall in raw dark host material (Cre's warm clay `#b5734f` lost: skin band) | symmetrical mask, 2 × 2 lights, no mouth; when the face plate breaks, the real face: worried brows, 2 × 3 lights; moves only in whole-block steps and 90° snaps; tic: straightens a plate; telegraph: two-arm slam 0.7 s | the broken plates are drawn back with **gold** kintsugi seams for 0.5 s (gold at release only): whole *and* visibly broken; a 1-texel smile; release |
| **Comparison** "They're ahead of you." | to know where you stand, to belong · Emotion · tall, dark · **⊥** | an obsidian **mirror slab** 12 × 24 × 4 texels with two jumper-like sleeve-arms (cold-tinted), standing on a pedestal block it carries: 2.1 tall, always taller than you. Not a human figure | its face is a mirror plane with a **blurred, unreadable icon silhouette** (Cre r2: never your real lacks, Ply §5.2), 2 × 2 lights above; a 2-texel `cold.dim` diagonal sheen; copies your intentions after 0.3 s as cold cubes; tic: looks at its own sleeves | each hit removes a texel of pedestal; at release it is exactly your height, turns to face the same way as you, standing beside you, then releases |
| **Resistance** (boss) | that nothing changes · Will · boss, dark | a **door that walks**: wall 4 × 5 × 2 blocks of the floor's hardest material, stubby block legs; two tired socket-block eyes, a letterbox slot mouth (Cre's amber `#d08a3a` lost: warm) | phase 1 steps between you and what you aim at; phase 2 rebuilds the blocks you break and walls you in; phase 3 sits down, heavy, core shows | core vessel: **one crate block** in its chest, "the first small step". It lies down and becomes a **stair or bridge** |
| **The Impostor** (boss) | to be safe from being found out · Emotion (OWNER Q9) · boss, pale | a 4-tall hollow figure-frame of **brass** (false gold, never emissive), a mask on the top block smiling too wide | phase 2 splits into 3 frames; the real one's eye lights flicker honestly at 2 Hz; phase 3: the frame falls apart, inside is a small ordinary figure (1.5 tall, raw dark host material) holding the core | the small figure was the only real thing; it stands there, then releases |
| **The Shadow** (boss) | to be seen, to come home · all four paths · boss, dark | **your own silhouette**, 3.5 tall, built of blocks in the *negative* of the room (inverted value, hue +180°, chroma ×0.5), no features but eyes; **its hands are your hands** (your jumper, your cuff, in dark) (OWNER Q10) | mirrors you, then amplifies you, using 2–3 practices you hold; phase 3: your intentions pass through it harmlessly; you win by **placing a block on its core** (building, not breaking) | it does not dissolve: it shrinks into your hands, which keep a 1-texel `ink.line` ring at each wrist for the rest of the run |

Element projections (Burnout, Overwhelm, Stagnation, Spark) follow the same method when their elements land.

### 8.12 The frost coat: a frozen being (issue #674, 2026-12-11; OWNER to confirm the look)

**Ruling (owner):** the look of a frozen being is an overlay, one rule for any projection or creature, never written for one kind. While a being is frozen its whole body shows a frost-white tint; its silhouette, eyes and readable detail stay; it is not a flat white shape.

- **What drives it:** the being's `frozen` seconds alone (`isFrosted`), never the shot that froze it or a timer of its own. On while above zero, off the frame they reach zero (the thaw), and a refresh while frozen keeps it on with no repaint, so it never flickers. Thought Stopping, the freeze sphere and every other source that sets the same state get it with no code of their own.
- **The coat:** every lit body box (`takesFrost`: not a light, not an inlay) is mixed `FROST_MIX` = 0.5 toward `cold.white` in sRGB (`frostColour`), so two parts keep half their value difference and the body still reads; a faint lift of `cold.body` × 0.18 (`FROST_GLOW`) on the same boxes keeps it readable in a dark room and under a torch. The eyes, tells and cores (lights) and the sockets and flush marks (inlays) keep their colours, so the family eye still sits in a dark socket on the frosted body.
- **Damage feedback wins:** the 0.15 s hit flash replaces the lift while it runs, then the lift comes back. A frozen ally keeps its inverted colours under the coat (§14.6); the coat is applied by `paintAllied`, still the only place a view's colours are set.
- **Per being, never shared:** every being's parts have their own materials (`buildModel`), so a being that is not frozen is never recoloured, even of the same kind beside a frozen one.
- **Side and meaning.** The stop is cold and still: the loop stops and the pattern stands, waiting. `cold.*` is the projections' side; the coat uses it on a frozen creature or ally too, by the owner's rule that it applies to any being (OWNER to confirm this exception to §3.12 rule 3).
- **Where:** `src/render/frost-tint.ts` (the rule), `Enemies.draw` and `paintAllied` in `src/entities/enemies.ts` (every projection, boss, creature, ally and presence of the dungeon and the outer worlds), `CreatureView.update` in `src/sky/render/creature-view.ts` (the sky's deities and minions). Test: `tests/frost-tint.test.ts`.
- **Not captured** in this change: the gate's gallery captures (the same being before, during and after a freeze; in torchlight, a dark room and the ice biome; greyscale and the three colour-blindness filters; at 20 blocks in fog). The owner or the main session captures it before it ships.

---

## 9. Hands

Proposed by Cre r1 §11, adopted by all (Tech prices it at 1.5 d through the creature pipeline). The hands are the protagonist's only body; they are specific, warm and textured, and they change with who you are becoming.

- **Grid:** hand box 3 × 3 × 5 texels (0.1875 × 0.1875 × 0.3125), sleeve 4 × 4 × 7 (0.25 × 0.25 × 0.4375), **thumb** 1 × 1 × 2 (0.0625 × 0.0625 × 0.125) on the inner side: three boxes per arm, so it reads as a hand. Drawn with `voxelShade` and the virtual held-shard light; no own lights.
- **Skin texture:** 3-tone ramp from the chosen tone; knuckle row 1 texel darker on the back; palm 1 step lighter; 2 × 1 light nails; edge darkening. **Skin tone is a player setting** with 6 tones (`skin.t1`–`t6`, default `t3`); we never pick one for everyone (OWNER Q11: when it is asked).
- **Sleeve:** a **knitted jumper from the house above** (a home garment, not armour): rib-knit (alternating 1-texel columns of `cloth.base`/`cloth.hi`), a 3-texel `cloth.cuff` band, one loose-thread pixel. As above, so below.
- **Gestures:** casting is an **open palm pushing forward** (an offering, never a fist), palm texture toward the camera at the swing peak; carrying cradles the block in a cupped hand; holding up an item uses both palms open under the icon.
- **Health:** the hands do **not** tremble (Cre's 8 Hz tremble lost to G2: the player's body never acts out panic).

**States of being** (on reaching three of a path; visible at once; stacking; shown by holding the hands up and turning them over once):

| State | Sleeve | Skin / detail | Light |
|---|---|---|---|
| **Embodied** (Body) | rolled up: sleeve shortened to 4 texels, forearm skin shows | `path.body.dark` dust specks at the knuckles | none: solid and weighty |
| **Lucid** (Mind) | lightened 20 % toward `path.mind.glow` | — | 1-texel emissive line at the fingertips in `path.mind.glow` (Cre's cold `#cfe3ff` lost: the player's side is never cold) |
| **Open-hearted** (Emotion) | the cuff **mended with gold stitches** (`light.gold`): repair (Cre's red stitches lost: red is life) | — | a soft palm glow in `path.emotion.glow` while casting |
| **Resolute** (Will) | darkened 15 % | cloth wraps around the knuckles, 2-texel band in `bone.dim` | none |
| **Shadow integrated** | — | 1-texel `ink.line` ring at each wrist | — |

The lantern grows +0.5 m per state; the HUD shows states with glyphs (§10.2).

**Amendment (issue #1497, 2027-01-02, asked by the owner; look PROVISIONAL until he sees it).** The table above was never built. What is built follows the seven chakra paths instead of the four states, and every practice leaves a trace.

- **Side and meaning.** The player's side: the practices you keep are what you are made of. `concept:` practice. Path hues on the player only; `light.*` for the mended seam, the thread, the embers and the seven paths together; a burden is `ink.ash`. No red, no cold tokens, no new token.
- **Grid.** Hand and sleeve keep their texels. Marks, beads and stitches use a finer grain (0.006 to 0.03), like the objects held in the hand. Keepsakes at the edges are drawings of at most 9 × 12 cells, extruded, about 7 % of the view's height.
- **Light.** The mark, the buds and the lit cells are emissive and light nothing else. The halo's opacity is 0.13 to 0.28. Nothing pulses; the slowest swing has a period over 7 s and the fastest follows the player's own turn.
- **Room.** At most three worn, three hanging and three floating; the centre of the view stays empty. Full record: [HANDS.md](../design/built/player/HANDS.md).

---

## 10. Icons, HUD/UI, hexagram, accessibility, safety

### 10.1 Legacy item icons (12 × 12)

For active practice icons, the owner-approved 48 × 48 rule at the end of this ledger supersedes the legacy art restrictions below; other legacy item sprites still follow this section.

- **≤ 4 colours + the outline** (`ink.line`, 1 icon pixel, 4-neighbour; keep the top-edge highlight at scale ≥ 3). One dark (OKL < 0.35), one mid, one light, one optional accent; darkest to lightest ≥ 0.30 OKL.
- **Fill ≥ 40 of 144 pixels**; no 1-px strokes as the only content; the filled bounding box touches at most 1 border row.
- **Silhouette test:** solid black at 12 × 12 and at 28 px recognisable; **alpha-mask IoU < 0.8** against every other icon (CI).
- **Colour:** icon art from any palette token **except** `light.*`, `life.*` and `cold.*`, unless the item's concept is light itself (Satori: `light.core`/`light.gold`). Item `color` (banner glow, pedestal halo, selection frame) = its **primary path's glow** token; path-less items use `bone.paper`. Grey items get a tint (Stoic). Icon dominant colour ≥ 3:1 against `ink.panel`.
- **No text, letters, sacred names or religious symbols.** The Tao Te Ching yin-yang icon is to be replaced (OWNER Q6, rec: water flowing around a stone, from the text itself).
- **Fixes:** Satori becomes an open ensō of 2-px weight (gap at the upper right) in `light.gold` with a `light.core` inner edge; Box Breathing redrawn as one bold square path with a 2 × 2 core; Stoic Resolve tinted.
- **Integer scales only** (icon canvas = 14 × 14 with outline): HUD bar ×2 (28 px), inventory tile ×3 (42 px in a 56 px tile; fixes the ×2.86 bug), death screen ×3, banner ×5 (70), detail ×6 (84), pedestal sprite texture ×4, nearest filtering.
- **Controlled Fury (issue #1151): approved sprite exception.** The 12 × 12 heart has four rose/red colours and four detached zigzag rays share three warm accent colours. The outer ray tips may reach the edge of the sprite. Its seven dedicated `item.fury.*` tokens are for this one icon only, not for core UI or world effects. The normal outline and silhouette test remain; CI also checks the exact approved raster and colours. 
- **Channel Creativity and Use Your Head (issue #1164): approved sprite exceptions.** The waterfall uses six existing tokens for stone, water and foam; the head-impact sprite uses seven for the cracked stone and ember. Both keep the exact 12 × 12 rasters. Other item icons keep the four-colour limit.
- **Meal icons (issue #291, 2026-11-22).** The kitchen's two meals are food, archetypal at a glance: the **Small Meal** (flesh) a chicken drumstick (`bone.paper` shank, `copper` meat with `copper.hi` light and `copper.dark` shade); the **Hearty Meal** (heart, mind, essence) a bowl of broth (`limestone` rim and body, `copper.dark` broth, one `mat.grass.hi` vegetable). Both are four colours, fill ≥ 40, touch no border, and their silhouettes are alpha-mask IoU < 0.8 against each other and every item (`tests/meal-icons.test.ts`). The potion bottle stays for every other flask. Captured in `?gallery=items` (the Meals block). The in-hand card and the pickup use the same icon, so the meal reads the same in hand and on the floor. Owner to confirm the bowl: it reads as a bowl at ×5, and at ×2 it is the weaker of the two silhouettes.

### 10.2 HUD and UI

**Pixelify Sans: approved by the owner (2026-11-06), added 2026-11-14** (`public/fonts/pixelify-sans-latin-400.woff2`, Latin subset of `@fontsource/pixelify-sans` 5.3.0, SIL OFL 1.1, licence beside it). It sets the achievement notice (kicker 20 px, name 28 px) and the spirit number (§10.7), at the approved sizes only. Atkinson Hyperlegible Next is still the open part of OWNER Q2.

**Fonts (Ply; OWNER Q2 because they are binary OFL files, ~80 KB):** **Pixelify Sans** for display and numbers, only at 20 / 28 / 40 px, `tabular-nums`; **Atkinson Hyperlegible Next** for body text. Fallback if refused: a generated 5 × 7 pixel font for numerals and titles, system UI sans for body. Never system monospace. Sizes at 1366 × 768: minimum 14 px anywhere, body 16, effect line 15, counters 20, item name 28, titles 40; line height 1.4. All in-game text goes through i18n.

**Scale unit:** `--u: clamp(2px, round(100vh / 384), 5px)` (2 px at 768, 3 at 1080, 4 at 1440); UI scale setting 100 / 125 / 150 %.

**The achievement notice (issue #191, 2026-11-14)** is a corner panel of its own, not a banner: the cellar slate in the top right (26 % from the top), a 2 `--u` gold accent bar, a 10 × 10 gold medal glyph (`hud-icons.ts` `achievement`: `light.gold` disc, `light.core` glint, `light.dusk` shade, `ink.void` outline), the kicker in gold, the name in Pixelify Sans 28 px, the description and the mastery count. It slides in on six pixel steps, never blinks, takes no input, and leaves after 5 s (7 s for a long description). The owner's words: the notice is not a panel one must click.

**Panel style, "the cellar slate":** `ink.panel` at α 0.95; 1 px `ink.void` outline; 2 px inner bevel (`inset 2px 2px 0 ink.bevel, inset -2px -2px 0 ink.void`); **chamfered corners** of 2 `--u` via `clip-path` (no border-radius anywhere); padding 6 `--u`; a 2 `--u` accent bar on the left in the context colour (item or path). No gradients except the banner glow; no blur.

**Layout (Isaac corner, kept):**
- **Hearts** top-left: 11 × 10 art × `--u`, gap 1 `--u`, quarter clips (health in points, 8 per heart; owner decision). Empty: `life.empty` + `life.rim`. **Low health:** the last heart beats (scale 1 → 1.12 → 1 at 1.1 Hz). **Invulnerability:** hearts at 55 % steady with a 1 `--u` `bone.paper` outline (the 5.5 Hz blink is removed).
- **Bomb counter = a seed icon** (10 × 10 pixel string: `seed` ramp husk with a pointed top, a vertical `light.ember` seam with a `light.dusk` lip and a 3-texel `light.core` heart), replacing the cartoon bomb. **The seed in the world (as built, 2026-10-27):** one voxel model shared by the pickup and the placed bomb (`buildSeed()` in `src/render/seed-model.ts`): a 9 × 11 × 9 egg of 0.042 voxels with a slightly pointed tip, merged into two meshes (husk: Lambert with vertex colours, like the key's and the heart's finish; light: unlit vertex colours). The husk is the `mat.seed.*` ramp, lit top-left, with faint vertical ribs in `hi`; jagged seams split it, one texel deep: a main one front and back, two texels wide at the belly, and a narrower one on each side, so it glows from every angle and you look *into* it: its lips glow `light.ember` (`light.dusk` near the ends) and the inside shows `light.hot` with a `light.core` heart; two short `light.dusk` branches per side; a soft `light.ember` additive halo at 0.35. The pickup breathes at 0.6 Hz (seam 0.64 → 1.0, halo 0.2 → 0.4); placed, it is scaled to the 0.72 loose-cube size and follows the fuse row of §7.4. Never a fuse, a sprout or a round black bomb. The white bomb of a bomb placed at positive polarity is the same model in the white ramp, with hot seams, gold lip ends and branches, and a light.core halo (§7.8). **Keys:** a key with an eye (insight), `light.gold` body, `brass` shade. Counters 20 px Pixelify `bone.paper` with a 1 px `ink.void` outline. All HUD glyphs are 12 × 12 or 10 × 10 pixel strings in `src/content/hud-icons.ts` drawn by `iconCanvas` (the SVG data URIs go).
- **Item bar:** 28 px icons, max 2 rows of 7, then a `+N` chip.
- **Minimap: top-right**, 180 px wide, slate panel, floor label underneath (the right hand covers it today). Unvisited rooms: 25 % `bone.faded` outline; visited uncleared: `ink.ash`; cleared: `light.gold` 50 %; current: `bone.paper` + 1 `--u` outline, with a `ink.void` arrow pointing where you look (it turns with your yaw; owner, 2026-10-27). Marks are glyphs, never colour alone: start = a 3-px house, treasure = hollow `light.gold` ◇ (distinct from Mind's filled ◆), vault = `brass` ▭, boss = `cold.white` ▣. Later the side-view Tree map (Mea §4, Phase D). **Issue #302 (2026-11-23, art gate by the implementing agent; OWNER to confirm the look):** the arrow is always drawn: on the room's cell inside a room, on the body's place (about one map pixel per block) anywhere else on the floor. Dug tunnels more than 2 blocks tall are a second layer, `bone.faded` at α 0.6, one map pixel per dug block column, drawn over the room cells and under the marks and the arrow. No new token: the trail is the world's side (rock that is gone), never gold (the light's) nor cold (the projections'); it differs from the unvisited outline by shape (a solid trail, not a frame) and by strength. Rooms stay one cell each; only the rock the player removed is shown at block scale, so the map still never draws a room's size or shape. **Issue #305 (2026-11-23, owner playtest of 0.2.9-alpha.f1: the arrow was black on black and the tunnels were not seen; art gate by the implementing agent, OWNER to confirm the look):** the map's background is the slate's `ink.panel`, and the `ink.void` arrow measured 1.05:1 against it, invisible once it left the paper cell. The arrow now always has a 2 px `bone.paper` border (14.7:1 on `ink.panel`) drawn under its fill; its fill stays `ink.void` on the current room's `bone.paper` cell (15.5:1) and is `light.gold` anywhere else (11.1:1 on `ink.panel`): gold is the player's light, as on the star map, and the arrow is the player. The tunnels supersede the #302 tone: `bone.dim`, fully opaque (9.5:1 on `ink.panel`; the old `bone.faded` at α 0.6 blended to 2.9:1 and was one pixel wide), each dug column at least 2 × 2 map pixels. The canvas gains a border of rock around the room grid (`MAP_PAD`, the floor's margin of 7 blocks at the map's scale: 8 px across, 9 px down), so a tunnel dug in the margin and the arrow of a body in it are drawn instead of being cut off at the canvas edge. No new token; tones live in `src/game/minimap.ts` (`MAP_BG`, `TUNNEL_TONE`, `ARROW_BORDER`, `arrowFill`), contrast checked in `tests/minimap.test.ts`. **Surface map (2026-11-28, owner: "the map travels with us"; art gate by the implementing agent, OWNER to confirm the look):** on the surface the map is a window of the grid's own size that follows the player, and a compass strip of 10 px round it carries N, S, E and W in `bone.dim` (`COMPASS_TONE`, 9 px, at least 4.5:1 on `ink.panel`, checked in `tests/minimap.test.ts`); the letters are text, so they follow the language (`map.north`…`map.west`: N, S, E and O in Spanish). No new token and no new glyph: the letters are the compass's words, the arrow is the one already drawn. Under the ground nothing changes (the rock border, the whole grid). Not captured: the look in greyscale and the colour-blindness filters, and the look at 180 px on a phone. **The round map (2026-11-28, owner: a round map of each level of the tree and of each sky floor, none on Totality's platforms; art gate by the implementing agent, OWNER to confirm the look):** above the ground the minimap's canvas draws a disc of 96 map pixels (`ROUND_MAP` in `src/game/round-map.ts`) seen from above, north up, on the same slate, with the same bordered arrow (gold fill, `bone.paper` border: the body is never on a paper cell here). No new token and no new glyph family: the disc is `ink.void` inside a `bone.faded` α 0.6 rim; the floor you walk on is the minimap's visited `ink.ash`; walls and limbs are `mat.bough.base` (the star map's trunk), the crown a dotted `mat.leaf.hi` ellipse, the Leaves `mat.leaf.dark` framed in `mat.youngleaf.hi` with the starstone ring in `bone.paper`, pads the star map's crosses (§14.3); sky places `bone.faded` α 0.5. The ways are shapes first: up = a 5 × 5 `mat.bough.hi` ring with a point above it (the star map's "point above" is the way up), the way you came = the same ring at α 0.5 with no point, a closed sky way up = the ring in `brass.base` (the vault's brass: locked) with no point. A practice still waiting is the minimap's hollow `light.gold` ◇ (the treasure mark). The level pips (2 × 2, bottom up) are `bone.faded` α 0.6, the player's level `light.gold` (gold only on the player and the treasure mark). No cold anywhere, nothing animates. Gate: checked in the browser at the real canvas for the seven tree stories and the deck and five halls (seed 7); not checked: greyscale and the colour-blindness filters (every state already differs by shape), and the touch size (130 px).
- **Hand slots:** bottom centre, 24 `--u` squares, slate; the top block gets a 2 px `bone.paper` frame and a 3-px caret. The 10 px "hand" label goes (taught once).
- **Crosshair:** 2 px `bone.paper` cross with a 1 px `ink.void` border; opens (4 gaps) over a projection; forms an ✕ for 120 ms on hit. Shape, not colour.
- **States of being:** a 1 `--u` underline under the heart row in the path colour with the path glyph at its end; a tiny glyph at the crosshair's 4 o'clock. No persistent full-screen tints.
- **Banners** (keep click-to-dismiss): slate, max 640 px, top 12 %; icon 70 px with a glow in the item colour; name 28 px; quality stars in `light.gold` (count carries meaning; q4 adds a 6 px glow); description 16 px italic `bone.dim`; effect 15 px in an inset bar; stat lines **▲ `light.gold` / ▼ `cold.body`** with arrows; synergy lines ✦ `light.gold`.
- **Toasts:** slate mini-panel, 16 px, **top-centre at 22 %**, 2.5 s, max 2 stacked (no longer near the hand slots).
- **Room/floor title:** 40 px, fade in 300 ms, hold 1.5 s.
- **Inventory (Tab):** slate `min(960px, 94vw)`, columns `1fr 260px`; **72 px tiles** (was 56 px, widened so the two-line name label fits; the icon stays at 3×; labels wrap at word boundaries with `hyphens: auto`, line height 1.3); selected = 2 `--u` frame in the item colour + 1 `--u` `bone.paper` inner frame; detail icon ×6; path chips with glyph + word; undiscovered synergies `✧ ???` at 60 % (≥ 14 px); stat table labels `bone.dim`, values `bone.paper`, changes with ▲/▼; full keyboard navigation with a visible focus ring (`:focus-visible`, 2 px `ui-text` outline). **Pixel pass (issue #202, 2026-11-19):** the tab takes the achievement notice's finish: title 40 px, name 28 px, headings, counts, stat values and the teaching's phrase 20 px Pixelify Sans (no other size); tiles, blocks, the stat chips and the close button are cut by a 1 `--u` chamfer (`--cut`, the slate keeps its 2 `--u`) with a 2 px `ink.bevel` top-left bevel; the detail keeps its 2 `--u` bar in the item colour and splits into three `ink.panel` blocks (teaching with a 1 `--u` `light.gold` rule beside the phrase, in the game, stats); detail icon ×6 at its integer size (72 px, was 84). No new colour.
- **Debug readout off by default**, F3 toggles.

**Pause card (issue #223, 2026-11-19):** the same finish as the notice and the practices tab: a 2 `--u` `light.gold` accent bar on the card's left (the card carries both tabs); tabs, the action and language buttons, the section headings (`light.gold`, ◆) and the field-of-view value in Pixelify Sans 20 px; every button cut by the 1 `--u` chamfer with the 2 px `ink.bevel` top-left bevel, the chosen one framed in 2 px `light.gold`; the controls rows split by 1 px `ink.void` rules. Its styles live in one block at the end of the stylesheet in `index.html`.

**Toll window, "the way down" (issue #224, 2026-11-19):** the notice's finish: the slate with a 2 `--u` `light.gold` accent bar on the left; the title 40 px and the section headings (◆ in `light.gold`), the chosen count (`light.gold`), the ✓ and the Go down / Stay labels 20 px Pixelify Sans; tiles cut by the 1 `--u` chamfer with the 2 px `ink.bevel` bevel. States read by shape: picked = 2 `--u` `light.gold` frame + ✓; cursor = 2 px `bone.paper` frame; both = the gold frame with a 1 `--u` paper frame inside; Go down framed in gold once the count is met, at 50 % while it is not. The cost line is an inset `ink.void` bar with a 1 `--u` `bone.dim` rule.

**Death screen:** background `ui.night` → `ink.void` (vertical); an **ensō** drawn in `bone.paper` (2 `--u` weight) over 1.2 s that closes *almost* fully; "You stopped dreaming" 40 px; the cause phrased with the pattern as agent: "On floor 3, Panic made you stop dreaming" (never "Overcome by"); the run's hexagram small with completed stations lit; "Begin again" on a slate button. No blood red.

### 10.3 The run's hexagram

- **Drawing rules:** six lines, **read and drawn from the bottom up**. Unit grid (Ply's proportions, which read at HUD sizes; Mea's 8 × 1 thin lines lost): a solid line is **15 × 3 u**; a broken line is two **6 × 3 u** halves with a **3 u** centred gap; **3 u** between lines; total **15 × 33 u**. Lines `bone.paper` on `ink.line`; **changing lines** in `light.gold`, pulsing with a 4 s period (0.25 Hz: changes are calm). No traditional circle/cross marks; the gold carries the meaning. In the world: 1 u = 1 block → a 15 × 33 inlay is too big, so the start-room floor inlay uses 1 u = ⅓ block rounded: lines 5 blocks wide and 1 block thick, yin gap 1 block, 1 block between lines (5 × 11 blocks), pale stone in dark stone.
- **The six lines are the six stations** (Mea): line 1 = floor 1 … line 4 = floor 4, line 5 = the source, line 6 = the sky. A line is at 40 % until its station is completed. You go down, the hexagram builds upward.
- **Where it appears:** the start screen (large, one line per 300 ms from the bottom, always beside the seed code: `Seed 23 · K7F-Q2M · click to copy`); the start-room floor inlay (Phase D); the pause screen (small, stations lit); the end of run (the changing lines flip into the second hexagram: "where this moment was going"). **Never on the always-on HUD** (Mea and Ply agree: the reading is consulted, not watched).
- **Tone:** the image of this world, never a prophecy. Names, if shown, are our own gentle plain-English renderings (OWNER Q8).

### 10.4 Accessibility

- **Photosensitivity (WCAG 2.3.1 as the floor):** no element alternates faster than **3 Hz**; anything over 25 % of the screen never more than 3 transitions per second; the `Hud` **flash budget** blocks a full-screen effect from retriggering within 333 ms; item flash peak 0.45 over 500 ms; hurt vignette peak 0.35 (`life.dark`); saturated red never covers more than 25 % of the screen; the albedo moment is a ≥ 1.5 s ramp.
- **Settings, on the first pause page:** Screen shake 0–100 % (default 70), Flashes Full / Reduced / Off, Head bob, FOV 70–100, UI scale 100 / 125 / 150, Reduce motion (defaults from `prefers-reduced-motion`: shake 0, flashes reduced, banner without bounce), High-contrast projections (hull outline), Skin tone, Low-health vignette (opt-in). Remappable input.
- **Colour:** every meaning pair is on the blue↔yellow axis *and* has a shape difference; paths always carry glyphs; every screenshot reviewed in greyscale and three CVD simulations.
- **Text:** ≥ 14 px, contrast ≥ 4.5:1 body, 3:1 large display, never below 60 % opacity, never meaning only in italics or only in colour.
- **Time:** anything time-limited (fuses) has a sound cue *and* a visual swell.

### 10.5 Emotional safety and red lines

**Rules (Ply §5, Mea §7, Cre's banned imagery):**
1. Projections are matter, not bodies: no skin tones, no realistic proportions, no naked figures, at most one feature group per face.
2. No words of a projection aimed at "you": no insults, no mocking laughter, never the player's failures quoted back. Pattern-level glyphs instead.
3. No panic simulation on the player: no tunnel vision, no screen-wide heartbeat or breathing audio, no distortion, no trembling hands. Panic's danger is mechanical and telegraphed.
4. Defeat releases, it doesn't wound: shards of light and grey dust, no blood, no gibs, no screams; the player's damage is a short muted vignette.
5. Death is rest: "You stopped dreaming", the ensō, "Begin again"; the pattern is the agent ("made you stop dreaming").
6. The hexagram is an image, not a fate.
7. Darkness is a mood, not a wall: floor plane ≥ OKL 0.12; the room you are in always has a readable light source (lantern minimum).
8. The HUD stays honest: hearts, counters, threats and crosshair never dissolve, distort or flicker to express a mood. "Fog thickens with Doubt", "HUD fades when you panic", "glitch text for the Critic" are rejected.

**Red lines (never):**
- **Traditions:** no sacred names of God, no Hebrew letters, no labelled sefirot, no classic Tree diagram (places are rooms, never circles); no deities, saints, Buddha images, crosses, pentagrams, the eye in the triangle, rotating hooked-arm sun signs (check every spiral or rotating cross); no decorative yin-yang; never a tradition, figure or practitioner as a projection.
- **Mental health:** no self-harm imagery of any kind (cuts, wrists, ropes, pills, falls as death), no asylums, straitjackets, spiral "crazy" eyes, diagnosis labels; no features coding body type, ethnicity, age, gender or disability (Procrastination must not read as "lazy", Panic not as a person in crisis).
- **Violence and family:** no blood, gore or viscera; parents, family, ancestors and the house are never enemies.
- **Copying:** no palettes, sprites, names, silhouettes or texture layouts lifted from Minecraft, Isaac or Noita; no crying child, no tear projectiles.

### 10.6 Heart kinds (art agent, 2026-11-03, issue #31; OWNER to confirm the looks and the berserker heart)

Six kinds of heart ([issue #31](https://github.com/yeagob/sotano/issues/31)). Drawn in `src/content/heart-art.ts` (`HeartKind`, `HEART_KINDS`, `HEART_HUD`, `HEART_PICKUP`, `HEART_FX`, `BERSERKER_FRAME`, `STAR_GLOW`) and `src/content/hud-icons.ts` (`heartBlue`, `heartStone`, `heartBlood`, `heartStar`, `heartBerserker`). Every HUD glyph is the red heart's 11 × 10 grid with the same outline silhouette, so the HUD's quarter clipping works on all of them; every pickup is a 9 × 8 pixel heart of cubes. The owner's direction is gold on brown with volumetric light: the new hearts sit on the warm side (stone is a warm grey, the star is the light's own ramp, the berserker burns ember on obsidian); the blue heart is blue because the owner named it so.

**Side.** Every heart is the player's: life and the light. None is a projection, so none may use `cold.*`, and no projection may use a `heart.*` token.

| Kind | Look (HUD and pickup) | Meaning (story voice; concept) | Tokens |
|---|---|---|---|
| Red | As built (§10.2) | Life | `life.heart`, `life.dark`, `bone.paper` glint |
| Blue | The red heart's shape in ultramarine, the same paper glint | "Strength you lend yourself: it holds once, then it is gone" (our own concept, no id yet; OWNER to name) | `heart.blue.base` `#4E4CFF`, `heart.blue.dark` `#1D1A80` |
| Black (issue #154, proposed; OWNER to name and confirm the look) | The red heart's shape in soot-black with the same paper glint; a violet-tinged ink, kept off the cold ramp and the obsidian of the berserker heart | Proposed: one more heart, lost for good when spent, as the blue heart (our own concept, no id yet) | `heart.black.base` `#3A3442`, `heart.black.dark` `#16131C`, glint `bone.paper` |
| Stone | Warm grey stone, lit top-left, split by a jagged gold crack from the notch to the tip with a white spark where it forks | The heart that hardened takes the blow at half, and every crack lets the light through: kintsugi (Q7), "the obstacle is the way" (`meditations`), repair | `heart.stone.dark` `#48433D`, `heart.stone.base` `#6E6860`, `heart.stone.hi` `#968E83`; crack `light.gold`, spark `light.core` |
| Blood (working name) | A crimson heart with a smaller red heart inside it, which beats | What keeps living anyway (our own concept): it mends while nothing strikes it | `heart.blood.base` `#9B1236`; inner heart `life.heart`; shade `life.dark` |
| Star | A deep-gold heart (`light.ember`, top-left `light.gold`, shade `light.dusk`) with a filled five-pointed star of `light.core` at its centre | For a moment nothing touches you: transcending limits (`no-impossible`) | `light.ember`, `light.gold`, `light.core`, `light.dusk` (no new token: it is the light) |
| Berserker | An obsidian heart whose outline and veins already burn ember, with a white-hot core (`light.hot`, `light.core`) and one obsidian glint. The only heart whose outline is not `ink.void`: it is the one that glows on the HUD | Anger held in a hard shell; when it breaks, its fire is yours to use for a while: mental transmutation (`kybalion` polarity, `emerald-tablet`). Obsidian is fire that cooled; the berserker heart is that fire still burning inside | `mat.obsidian.dark`, `mat.obsidian.hi`, `mat.obsidian.base` (pickup emissive), `heart.berserker.ember` `#FF8C1A`, `light.hot`, `light.core` |

**Particles and halo (`HEART_FX`):** red and blood `life.heart`, blue `heart.blue.base`, black `heart.black.base`, stone `light.gold` (the light freed from the stone: also the burst of every halved hit), star `light.gold`, berserker `heart.berserker.ember`. They are life and light motes, never an attack's (§7.6). **Pickup (`HEART_PICKUP`):** `emissive` is the whole mesh's emissive (as `life.dark` is for the red heart); `lit` lists the keys that are light and are best drawn unlit at full colour (the stone's crack, the star, the berserker's veins and core).

**Black heart aura (art agent, 2026-11-19, issue #178; the player reads it as the toxic heart; OWNER to confirm the look).** While a black heart is held, a toxic aura of two blocks hurts the hostile projections near the player (rules in [BLACK.md](../design/built/player/hearts/BLACK.md)). Built in `toxicAura` (`src/game/game.ts`) with existing tokens only, no new hue and no new mesh:
- **Edge.** Two motes every 0.2 s at random points of a ring of radius 2 at the player's feet, calm (no gravity), rising at most 0.3 blocks a second, size 0.06. Three in `heart.black.base` to one in `bone.paper`: the heart's own soot and paper glint. The soot alone vanishes on the dark floors (L* about 22 against rock); the paper glint is what reads at a distance and in greyscale, and the soot is what reads on pale ground. The ring is never drawn as a line or a disc: a drawn circle would read as a projection's reach ring (`attack.warn.dim`, §7.6) and as a hostile warning.
- **Touch.** Each projection it touches gives off 6 soot and 2 paper motes (calm, speed 1.2) and its usual cold hit flash. Once a second, so nothing in the aura flashes faster than 1 Hz (the 3 Hz rule).
- **Not red, not yellow, not gold.** The aura's touch is the player's, not an attack on the player, so it takes neither `attack.red.*` nor `attack.warn.*` (§7.6, issue #47); it is not light, so it takes no `light.*`; and it never uses `cold.*` (the player's side). No toxic green: that would be a new hue outside the ledger.
- **Sound.** `sfxHeart.blackAura`: a soft hiss, two band-passed noises (about 380 Hz, Q 1.1, peak 0.12; about 140 Hz, Q 0.8, peak 0.05) that swell in from silence over 0.05 s and 0.08 s and fade by 0.3 s, pitch jittered ±8 %. Once per pulse that touches something; an empty aura is silent, so it never becomes a drone.
- **Meaning test.** (a) What the heart held turned outward: what is dark in you also keeps what hurts you at a distance (our own concept, no id yet; OWNER to name). (b) The player's side. (c) It hurts projections and leaves the world alone: it breaks no block. (d) Rising soot around the feet and a puff on each projection it touches read with no text. (e) No body, no wound, no gore: soot and a hiss.
- **Gate.** Typecheck and tests pass; the aura's rules are tested in `tests/hearts.test.ts`. No `?gallery` section exists for live particle effects, so no deterministic capture was taken: the colour, greyscale, colour-blind and 20-block fog frames are owed to the next art pass (the tokens are the heart's own, already measured above).

**Frames.**
- **Star (`STAR_GLOW` = `light.hot`):** while invulnerable, the hearts keep a steady 1 `--u` outline and a soft drop shadow in `light.hot`, replacing the `bone.paper` outline of §10.2 for this one cause. Steady: no blink, no shimmer.
- **Berserker (`BERSERKER_FRAME`: edge `mat.obsidian.dark`, glow `heart.berserker.ember`):** a thin obsidian line at the screen edge with an ember glow fading inward. It is a rim, not a vignette that closes in: it covers at most 8 % of the screen's width on each side, the centre stays untouched, and its peak opacity is 0.35, so it never reads as tunnel vision (§10.5 rule 3) or as the hurt vignette (`life.dark`). Saturated colour stays under 25 % of the screen (§10.4).

**The 3 Hz rule.** The blood heart's beat and the berserker frame's pulse stay ≤ 3 Hz; the recommended rates are lower: the blood heart beats at 0.625 Hz (a 1.6 s cycle, scale 1 → 1.12 → 1) on the floor, slower than the low-health beat (1.1 Hz) so the two never read alike. **Amendment (issue #498):** the HUD no longer beats for a blood heart. While its charge runs the HUD draws one provisional container: the empty heart outline with the `heart.blood` icon filling from the bottom over thirty seconds, static, so the fill reads as progress. It is not yet reviewed by the art agent or captured in the gallery (sotano-art §0 and §3); the berserker frame breathes at ≤ 1 Hz, glow opacity 0.2 → 0.35, a smooth sine that never jumps. With Flashes Reduced the frame is steady at 0.25; with Flashes Off it is a steady obsidian line with no glow. No heart effect flashes the full screen; a star or berserker pickup uses the practice-pickup flash budget (§7.4).

**Measured** (CIE76 after Machado 2009, the maths of `tests/art.test.ts`; "n" normal vision, "worst" the lowest of the four visions):
- **Blue against the cold and Emotion (§3.12 rule 3):** `heart.blue.base` (L* 44.2) is ≥ 34 from every `cold.*` and `path.emotion.*` token in normal vision, and ≥ 20 in every simulation: `cold.dim` 90.6 n / 24.0 worst (tritan), `cold.rim` 27.5, `cold.deep` 37.9, `cold.body` 38.4, `cold.white` 54.8; `path.emotion.base` 84.3 n / 24.7 worst, `.glow` 33.9, `.dark` 21.1, `.shadow` 27.2 (all worst in tritan); `path.mind.base` 34.1 n / 24.4 worst (protan). A lighter blue collides with Mind or the cold (a search of L* 47–58 found nothing ≥ 21), and a darker one vanished on the floor-1 rock in greyscale; L* 44 is the trade. `heart.blue.dark` is a two-pixel shade: 53 n from `cold.deep` but 12.7 under tritan.
- **Blood against the reds (§3.12 rule 2):** `heart.blood.base` (L* 33.3) is ΔE 20.8 from `life.heart` n (≥ 20.0 in every vision), 39.5 n / 29.6 worst from `attack.red.base`. **Limit:** under protanopia it sits 9.1 from `life.empty`; a blood heart is told from an empty container by its inner `life.heart` heart and, on the floor, its beat, not by its fill alone (the HUD's provisional container carries the same inner heart).
- **Berserker ember:** `heart.berserker.ember` (L* 69.5) is 40.9 n / 22.6 worst from `attack.red.base` (it never reads as an attack), 52.5 / 26.8 from `life.heart`, 69.3 / 38.3 from `life.dark` (never the hurt vignette), 67.1 / 31.9 from `heart.blood.base`. It is in the lava family on purpose (10.0 n from `el.lava.hot`: obsidian's own fire) and close to other warm tokens under colour-blindness: `light.gold` 34.3 n / 13.5, `light.ember` 24.0 n / 8.8, `path.will.glow` 20.5 n / 3.2 (tritan), `attack.warn.base` 54.8 n / 16.5. The orange band is full under CVD (a search found no saturated orange ≥ 8 from all of them), so the berserker heart is told apart by value and shape: the only near-black heart (`mat.obsidian.dark` L* 5.4) with a burning outline.
- **Stone:** `heart.stone.base` (L* 44.3) is 31.4 n / 24.3 worst from `life.empty` (a stone heart never reads as an empty container) and 21.0 n from `cold.dim` (14.4 tritan; it is warm, the cold is blue); the gold crack is 67.7 n / 44.4 worst from the stone.
- **Star:** no new token. Its `light.ember` fill is 58.4 n / 33.7 worst from `life.heart`, and 24.0 n (8.8 protan) from the berserker ember: the star heart is pale with a white star, the berserker black, so value carries them.

**Meaning test.** (a) Above. (b) The player's side: life and the light; no `cold.*`, no attack red, no warning yellow. (c) Hits spend them: the blue is gone for good, the stone halves each hit and its gold crack is the light showing through, a hit empties the blood heart's provisional container (its fill), the star is spent on pickup, the berserker's shell breaks and lets its fire out. (d) Without text: blue reads as another heart, stone as a cracked stone heart, blood as a heart within a heart that beats, star as a star, berserker as a heart on fire. (e) No blood, drops or wounds in the blood heart's look, whatever its working name (§10.5 red lines; the name is the owner's to change); the star is a filled star, never a pentagram and never a copied sprite (the nod to a classic platformer star is in spirit only); no Isaac heart sprites or palettes were looked at or copied.

**Not verified by capture:** the in-game `?gallery=hud` section (which lists every `HUD_ICONS` glyph) and the pickups at 8 and 20 blocks in fog were not captured by the art agent; a scratchpad preview of every glyph and pickup in colour, greyscale and the three CVD simulations was. The owner or the main session captures the gallery before the hearts ship.

### 10.7 Spirit, the outline of the hearts (art, 2026-11-05, package W4-D; the look confirmed by the owner, 2026-11-06: a dark frame)

Spirit is the player's reserve in the sky: the light a special attack can dim without touching life (`docs/design/not-built/sky/README.md` §3.10: "Spirit is the outline of the hearts, not life"). At zero the player is sent underground.

**Side.** The player's light. It uses `light.core` and the `ink.void` keyline and the number in `bone.paper`: no `cold.*`, no `life.*`, no attack red, no warning yellow, no path hue. Nothing in it is a projection's.

**The look (as built, `src/render/spirit-ring.ts`, `index.html` `.spirit-ring`).**
- A **1 `--u` `light.core` line** runs round the hearts row, 3 `--u` outside it, with a **1 `--u` `ink.void` keyline** on each side of it (a 3 `--u` dark band with the light in its centre).
- Its **length is spirit / 100 of the outline**, drawn clockwise from the top left, so a full outline is a whole ring and an empty one is none. The line slides to its new length over **0.3 s**; nothing flashes, pulses or shakes, and the HUD never distorts.
- The **number** beside the row's right end, in Pixelify Sans at 20 px (§10.2), `bone.paper`, `tabular-nums`, with the counters' 1 px `ink.void` outline. It is a whole number out of 100 (owner, 2026-11-05). The face is declared; it falls back to the system sans until the owner's binary font is self-hosted (see [ART-NOT-BUILT](../design/not-built/feel/ART-NOT-BUILT.md)).
- **Shown in the sky**, as a thin light. At zero the number reads **0** through the gate's fade. On genuine depleted arrival in the Roots, the ring and number temporarily return (1.8 s): the reserve fills over 0.65 s, the existing warm light gains a soft gold edge, and the restoration message appears beside it (issue #1359). Reduced motion immediately shows the full ring without animation; the message remains. No effect plays at full spirit or on the crown.

**Measured.** No new token. The outline is value-separated (a light line between two dark keylines), so it reads without hue under the three CVD simulations; it is not measured in ΔE, since it has no colour contrast to hold against red or cold. It is not red (red is life, §3.12 rule 2) and not cold (the projections' side). On the light deck the `light.core` line almost vanishes against the pale ground, so the ring reads there as a dark frame; that is accepted, since it is still not red and not cold. **Owner ruling (2026-11-06): the spirit ring is a dark frame**: the look stands as built. **Not captured:** `?gallery=spirit` (100, 46 and 0, on the light deck and the dark void, in colour, greyscale and the CVD filters) is built but its captures are not in this ledger yet; the owner or the main session captures them before the outline ships to players.

**Art gate passed (Opus art reviewer, 2026-11-05, on `0d3e09a`; the owner still confirms the look).** `?gallery=spirit` at 100, 46 and 0 on both grounds: the outline closes at 100, runs clockwise from the top left at 46, is gone at 0, and the number clears it. Live sky HUD measured: at 1080p (`--u` 2.81 px) the outline's outer edge sits 13 px from the left and 11 px from the top, the number 10 px right of it; at 1440p (`--u` 3.75 px) 14 px and 12 px, the number 13 px clear, the first counter 8 px below the ring. The sky's 5 `--u` padding moves the hearts 5 `--u` right and down and the counters 10 `--u` down; accepted, since it only changes at the realm gate, under full black. CVD captures deferred (owner: not needed for these floors yet).

**Meaning test.** (a) The reserve the patterns cannot take as life: what is left when they only dim the light. (b) The player's side: light, with its keyline. (c) What the intention does to it: a special attack drains it; at zero the player is sent down, and the refill is the player's own return. (d) Without text: a light ring round the hearts that empties clockwise, and a number. (e) It is not mistaken for health: the hearts keep their own red inside, and the light stands outside them, so a drain never reads as the loss of a heart.

---

### 10.8 The Sanctuary: a deliberate exception to the HUD look (build agent, 2026-11-10, issue #35; OWNER to confirm the look)

The Boundary's meditation app (`docs/design/built/presences/MEDITATION-APP.md`) is the one surface of the game that does not follow §10.2. The owner asked for it (2026-11-09): "not a panel like the others", "its own look", breaking the game's usual look on purpose. The exception is bounded here so it cannot spread.

**Side and meaning.** Side: none of the three. It is outside the depths: the space the Boundary keeps (`concept: Boundaries`). The intention does nothing to it; it is a fixed point because it is not in the world. It reads with no text as "somewhere else": round, soft and slow where the depths are square, hard and quick.

**What the exception allows, only inside `#sanctuary`:**

| §10.2 rule | In the Sanctuary |
|---|---|
| No border-radius anywhere; chamfered corners | Round corners and circles everywhere |
| No gradients except the banner glow; no blur | Vertical background gradients and radial glows, drawn on a 2D canvas; still no CSS blur |
| Pixel art, nearest filtering, 16 texels | Smooth vector shapes; the canvas is not pixelated |
| Pixelify Sans / Atkinson, bold display | A light system sans with wide spacing; the instruction in a serif italic (Georgia and its fallbacks). No font file is added |
| `ink.*`, `bone.*` and the reserved colours | Its own tokens, `med.*` (`src/content/palette/meditation.ts`): eight roles for the app and for each of the six meditations |

**Reserved colours.** The `med.*` tokens are used by nothing but the app, and the app uses no other token. Some sit near reserved hues on purpose of mood, not meaning: `med.dusk.accent` and `med.dusk.glow` are warm ambers near `light.ember`, and `med.warm.accent` and `med.dusk.accent2` are pinks. None is `life.heart` or `attack.red.*`. The reserved meanings (gold is the light, red is life, cold is the projections') are meanings of the world and its HUD; the app covers the whole screen, so its colours are never seen beside them. OWNER to confirm that this reading is acceptable, or to ask for the dusk ambers to move away from the light's ramp.

**What still binds it, with no exception:**

- Zero hex outside the palette: the canvas painters and the CSS read `med.*` tokens only (the ratchet in `tests/art.test.ts` stays empty).
- §10.4: nothing alternates faster than 3 Hz (the fastest thing on screen is a star's twinkle at 0.25 Hz); no flashes; every brightness change is a ramp of a second or more; text ≥ 14 px and never below 60 % opacity. Ink and secondary text are ≥ 4.5:1 on all three background stops of every palette (`tests/meditation.test.ts`).
- §10.5 and the red lines: no sacred names or symbols, no figures or bodies, no mental-health imagery, nothing copied. The breath shapes are a seed, a lantern, a moon, a square, an orb and a moon on water. The open ring on the first screen is the Boundary's own ring of pedestals, never an ensō copied from the death screen.
- Meaning never on colour alone: the breath is a word, a shape that grows and a sound.
- Budgets: motes ≤ 160 (≤ 70 on a small screen, 0 with calm visuals); the world is not drawn while the app covers it.
- Reduce motion: "Calm visuals" inside the app, on by default when the system asks for reduced motion.

**The gate, as run (2026-11-10, in the browser, English and Spanish):**

| Checked | Where | Result |
|---|---|---|
| Home, Library (with the live preview of each meditation), Length, the leave sheet, the paused sitting, the shared ending | 1024 × 768 | Pass |
| All 30 parts: five for each of Grounding, Gratitude, Visualization, Box Breathing, Self-Compassion, Listening to the River | 1024 × 768 | Pass after two rounds of fixes: the column and leaves of Grounding lowered out of the clock; lanterns fade before the clock; the moon moved under the clock's block; aurora strips drawn edge to edge on whole pixels (overlap showed as bars, then as steps); the rings of Self-Compassion thinned and shortened; river leaves recoloured |
| Home, Library, Length, a sitting of each meditation, the leave sheet and the ending | 812 × 375 and 667 × 375 (touch emulation, landscape) | Pass after one round: on a short screen the scenes draw their centre smaller and higher, the clock and the line shrink, and the ending's words sit under the seed |
| Calm visuals | 1024 × 768, Box Breathing | Pass: still background, a circle whose light follows the breath, timer and words unchanged |
| The real path: walk up to a Boundary, finish a sitting, Receive | Seed ABCD-EFGH, floor 1 | Pass: the chest opened with a tier 3 practice and the Boundary left |

**Owner update (2026-11-10):** The duration screen is removed. Choosing a meditation starts a seeded 20–40-second sitting; one sampled guidance line appears per part for at most six seconds, then the part is quiet. The breath cue is three times larger. The same Boundary now stands directly above the tutorial treasure chest, without a ring.

**The new tiles of issues #160 and #203 (art gate, Opus art agent, 2026-11-19, on `1dd5c7d`; OWNER to confirm the look).** Every new element reuses the app's existing pieces and `med.*` tokens: no new token, no new font, no hex. They stay inside the exception above (round, soft, the light system sans), so the pixel fonts of §10.2 do not apply here on purpose.

| Element | Look | Why |
|---|---|---|
| **Sit again**, **Choose another meditation** (End screen, beside Receive) | The same `.choice` tile as Receive: a 24 px round tile, `med` deep at 46 %, a 1 px ink ring; the selected one gets the 2 px glow ring, the soft glow and a 2 px lift. The three sit on one row (`.choices.three`, each `min(248px, 86vw)` wide; a long label wraps inside its tile, which keeps its 64 px minimum) | Three equal answers to one question; Receive is told apart by being selected first, not by a different look. A 320 px tile made the row break 2 + 1 at 1024 px, which read as a lone leftover choice |
| **Add time** (session bar; its label names the next step: 30 seconds, 1 minute, 5 minutes, then 10 minutes, up to one hour; owner, 2026-11-19) | The same `.ctl` pill as Pause and Next part. At the hour it reads *No more time to add* and its words turn `med` dim with no fill (`.ctl.spent`); selected, it keeps the glow ring | Spent is said in words first; the dim is a second cue, never the only one. The dim colour is the app's secondary text, ≥ 4.5:1 on every background stop (`tests/meditation.test.ts`) |
| **One reward per visit** (Home, under the choices) | A `.note` line, 14 px, `med` dim, above the existing note; the quick-reward tile and the leave sheet change their words when the reward is earned, not their look | A rule, not a warning: it is said quietly, never as a banner or in a reserved colour |
| **Voice** switch (Home) and tile (session bar), keys V / LB in the hint | The same pill as Sound and Calm visuals, with its words ("Voice: on" / "Voice: off"). **Every switch carries a lamp** before its words: an 8 px round mark in the text's own colour, **filled when the thing named is on, an empty 1.5 px ring when it is off** (`.lamp`, `.lamp.on`). On Home, a switch moved from its default also takes the accent ring and colour (`.sw.set`) | The state is read three ways: the words, the lamp's shape (filled or hollow, which holds in greyscale and every colour-blindness simulation), and only then the colour. The lamp follows the words, not the default: "Sound: off" shows a ring, "Voice: on" a dot. The keys are shown as words in the hint line (`{voice}`), like Sound and Calm visuals |

**The progress of each meditation (#1457, 2027-01-01; OWNER to confirm the look).** The orb of each library card grows brighter with each completed sitting, from dim to full light with a halo, inside a thin ring of three arcs that light one by one. The arcs carry the count by shape, so it does not rest on colour or brightness alone. Only the card's own `med.*` tokens are used, and nothing moves. Captured at 1280 × 720 and on a landscape phone; the greyscale and colour-blindness filters were not run.

Meaning test: (a) more time, another sitting, one reward, a voice to guide; (b) none of the three sides (the Sanctuary); (c) nothing; (d) the lamp and the extra tiles read with no text as switches and choices; (e) no red line touched.

**Not done, and owed:** greyscale and the three colour-blindness filters (the app is not in `?gallery`; its meaning does not rest on hue, but the captures were not taken); a portrait phone (touch is landscape only: the rotate card covers the app, as it covers the game); a real phone and a real gamepad; the sound, which nobody has heard; and the pass by the dedicated art agent that §0 of the art skill asks for (done on paper for the #160 and #203 tiles, 2026-11-19; their browser captures were not taken, since the preview pane never finished loading, so the End row at 812 × 375 and the lamp at both sizes are still to be seen in the browser).

**The three secret sittings of issue #1077 (Opus build agent, 2026-12-19; PROVISIONAL until the gallery gate; OWNER to confirm the look).** Three new token sets inside the exception, eight roles each, none equal to any colour of the six: `med.mula.*` (garnet, a rose ring), `med.sufi.*` (emerald, a gold ring) and `med.fire.*` (charcoal, an orange-white core); ink and mote text ≥ 4.5:1 on all three stops (`tests/secret-meditations.test.ts`). Breath shapes: a tightening ring at the base of a column of light, a light tracing a ring with whirling motes, and a core that swells with the quick breath. The Breath of fire's core changes **size** at about 1 Hz with the breath (under the 3 Hz limit) while its light ramps slowly, so the quick breath is not a flash; its sparks are small motes. No figure, body or symbol: the "chest" of the Sufi circle is a light, and no chakra or lotus is drawn. In the library the three cards carry a ring of their own accent (`--s-ring`, from the token). Checked in the browser at 1400 × 800 and 812 × 375 with the clock moved by hand. **Owed:** greyscale and the three colour-blindness captures (the app is not in `?gallery`), a real phone, and the owner's eye. `med.mula.accent` and `med.fire.accent` sit near warm reserved hues by mood, as `med.dusk.*` and `med.warm.*` do; none is `life.heart` or `attack.red.*`.

### 10.9 The dimension keeps its own look; the spinner (2026-11-28; OWNER to confirm)

- **The dimension** (DIMENSION.md) is the owner's statue game brought in as a realm. Like the Sanctuary (§10.8), it is a deliberate exception: its sky, colours, models, sounds and cards are its own world's, written as hex inside `src/dimension/game.js` and `dimension.html` (outside the palette ratchet, which reads `src` TypeScript and `index.html`). What still binds it: no outside font (it uses Pixelify Sans, self-hosted), every word through the catalogs, and nothing flashing faster than 3 Hz in what was added (the portals' light breathes at 0.5 Hz). Kept as the original had them, for the owner to rule against ART-GUIDE §11: the blood on the completed post-it, and the player's winged, horned figure.
- **The secret room's frame** shows its opening as a `light.core` pane, additive, 0.32 to 0.42 opacity at 0.5 Hz. The room's own palette, decoration and ambience are not chosen (a proposal waits for the owner).
- **The spinner** (`#loading`): a 48 px ring, 4 px thick, `light.core` at 18 % with a full `light.core` arc, turning once in 1.1 s (3 s with reduced motion). Before the palette is written it falls back to the text colour, so it never shows as nothing. No words.
- **Gate status.** Not captured in `?gallery`; seen in the browser only (the spinner, the frame's light, the dimension and its phrase).

## 11. Iconographic motifs and the meaning test

Mea's vocabulary, adopted by all. Repetition makes a language; a motif out of place breaks it.

| # | Motif | Meaning | Use for | Never |
|---|---|---|---|---|
| 1 | **Crack of light** | the limit is already giving way | damaged blocks (gold cores), captive light in projections, the boss frame, the bottom of the world | the player's body or hearts; random texture noise |
| 2 | **Shard** | freed light carrying an intent; material for repair | loose and held blocks, the release shard, building | weapons or blades; enemy projectiles |
| 3 | **Gold seam** | what was broken and rebuilt is stronger | placed blocks, Perfectionism's release, Open-hearted's cuff, rebuilt rooms on the map | pre-placed world blocks; treasure decoration |
| 4 | **Seed** | potential, a bomb waiting to open | bombs (world and HUD), the start of a run, a state of being unlocking | skulls, fuses, cartoon bombs |
| 5 | **Eye** | insight | keys (a key with an eye), Lucid, revealed pockets; the open eye *icon* belongs to the player's side | projections' eyes are lights in sockets, not this motif; never the eye in a triangle |
| 6 | **Hand** | agency | first-person hands, open palms for receiving and casting | a fist striking a figure. **Pointing** belongs only to the Inner Critic (its quill) |
| 7 | **Six lines** | the reading of this moment | only the run's hexagram (§10.3) | borders, decorative line patterns, random hexagrams |
| 8 | **Ensō** | wholeness that accepts imperfection; beginning again | Satori's icon, the death screen, the loading indicator | closed perfect rings, buttons, reticles, frequent UI |
| — | Root / thread (secondary) | connection | Tree-map connections, root tunnels | — |
| — | Mirror line (secondary) | above and below | the floor slab, the surface horizon, Comparison's face | — |

**The meaning test** (Mea; every new asset, in the art skill's checklist and partly in CI):
1. **What does it stand for?** One sentence in the story's voice and a `concept:` id in `docs/lore/CONCEPTS.md`. None → it is decoration: cut it or find its meaning.
2. **Which side is it on**, and do its colours obey that side (§2, §3.12)?
3. **What does the player's intention do to it?** It must change (break, crack, free, light, repair) or be a fixed point with a stated reason (bedrock, the house).
4. **Does it read with all text removed?** Silhouette, posture, colour and behaviour carry it.
5. **Would someone who lives this pattern, or belongs to this tradition, feel seen rather than mocked?**

Plus the two guarantees: does it pass G1 (readable) and G2 (gentle)?

---

## 12. Technical pipeline

Tech's principle, adopted by all: **one grid, one light, one palette, one review screen. Every rule has a test or a gallery view.**

### 12.1 `src/content/palette.ts`

DOM-free (importable by the mesher worker and tests). Exports `PALETTE` (named tokens → hex as in §3), the derived skin ramps, `type PalToken = keyof typeof PALETTE`, `pal(t): number` (throws on unknown), `palCss(t): string`, `UI` (§3.10), and `applyPaletteCss()` (in `hud.ts`) writing `--pal-*`/`--ui-*` on `:root`; `index.html` uses only `var(--…)`. Migration: `materials.ts` (`colors: [PalToken ×4]`, `accent?`, `emit?`, `concept`), atlas door/crack colours, `items/types.ts` (`color: PalToken`, `icon.palette: Record<string, PalToken>`), creature palettes, `particles.burst(…, PalToken)`, `hud.ts` (`ROOM_COLORS`, `PATH_COLORS` → tokens), HUD SVG data URIs → `hud-icons.ts`. Named tokens (`'light.gold'`) instead of Tech's indexed `ramp.N`: same type safety, readable in content and in the guide.

### 12.2 `FloorLook` data (`src/content/tables/floor-looks.ts`)

```ts
export interface FloorLook {
  id: 'f1' | 'f2' | 'f3' | 'f4' | 'source' | 'surface';
  element: 'earth' | 'water' | 'air' | 'fire' | 'all' | 'sky';
  stage: 'nigredo' | 'albedo' | 'citrinitas' | 'rubedo';
  rock: [PalToken, PalToken, PalToken, PalToken]; // recolours brick and frame
  fog: PalToken; fogNear: number; fogFar: number;  // uncleared (§4)
  fogNearCleared: number; fogFarCleared: number;
  ambient: [number, number, number];               // RGB multipliers
  shadeK: number;                                  // 0.8–1.2 face-shade contrast (default 1.0)
  accent: PalToken;                                // element accent: motes, glints
  motes?: { token: PalToken; density: number };    // capped ambient particles
}
```

Fixed by depth (the Tree-of-Life map will later assign places; `ROCK_THEME` keeps densities). Transitions lerp over 1.5 s.

### 12.3 Creature format (`src/render/creature/types.ts`; content in `src/content/enemies/*.ts`)

Tech's cube-puppet format, extended with the art method fields:

```ts
export type FaceKey = 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz';
export type FaceArt = { rows: string[] }                               // palette keys; '.' = fill; UPPERCASE = emissive
  | { fill: 'host' | 'flat' | 'noise' | 'speckle' | 'stripes' | 'cracked'; seed?: number };

export interface CreaturePart {
  id: string; parent?: string;                 // bone tree; ids legL/legR/armL/armR keep the generic walk
  pivot: [number, number, number];             // joint, texels, relative to parent's pivot
  box: [number, number, number];               // integer texels ≥ 1
  offset: [number, number, number];            // box min corner from pivot, texels
  rest?: [number, number, number];             // rest rotation (radians); replaces `tilt`
  fill: FaceArt; faces?: Partial<Record<FaceKey, FaceArt>>;
  cutout?: boolean;                            // alphaTest cracks (Panic)
}
export interface CreatureClip { length: number; loop: boolean; fps?: 12;
  keys: Record<string, { t: number; rot: [number, number, number]; pos?: [number, number, number]; scale?: number }[]> }

export interface CreatureModel {
  palette: Record<string, PalToken>;           // ≤ 8 keys
  parts: CreaturePart[];                       // ≤ class cap, ≤ 24
  clips: Record<'idle' | 'walk' | 'telegraph' | 'hurt' | 'release' | string, CreatureClip>;
}

export interface ProjectionArt {
  concept: string;                             // id in docs/lore/CONCEPTS.md
  need: string;                                // "it wants you to …"
  touching: string;                            // the touching moment, one sentence
  glyph: string;                               // '?', 'Γ', '✳' …
  path: 'body' | 'mind' | 'emotion' | 'will' | 'all';
  sizeClass: 'small' | 'medium' | 'tall' | 'boss';
  valueClass: 'dark' | 'pale';
  skinBias?: string;                           // material key
  body: CreatureModel;
  face: { part: string; size: [number, number];
          frames: Record<'idle' | 'telegraph' | 'hurt' | 'release', string[]> };
  rhythm: { breathHz: number; ticEvery: [number, number] };
  telegraph: number;                           // seconds, ≥ 0.4
  projectile?: 'cube' | 'cross';
  motif: { idle: number[]; resolve: number[] }; // semitones from the root
}
```

`EnemyDef.model: ModelPart[]` becomes `EnemyDef.art: ProjectionArt`. Build (`src/render/creature/build.ts`, pure, Node-testable): shelf-pack face rectangles + 1 px gutter into ≤ 128 × 128 per (type, host), paint faces from rows or fills, write the emissive mask, bake face shade and contact AO; one `BufferGeometry` per type with `skinIndex = part`; at spawn a `SkinnedMesh` + `Skeleton` (one bone per part): **1 draw call per enemy**; per-instance material clones share program and texture (`uFlash`, `uHeat`, `uTint`, face-frame UV offset). `dispose()` on kill and on the last instance of a type.

### 12.4 Glow

In order of preference (Tech): (1) emissive texels (same draw call); (2) halos: one instanced additive camera-facing quad mesh (`src/render/halos.ts`, `fog: false`, cap 128 / 64) for pedestals, eyes, seeds, intentions, the 64 nearest shards; (3) the additive light-particle pool; (4) no default bloom.

### 12.5 `?gallery`

`src/debug/gallery.ts`, code-split, booted by `main.ts` before `Game`. Same renderer, atlas, shading chunk, palette and `FloorLook` uniforms; no physics or world generation. Sections `?gallery=materials|enemies|items|pickups|chests|hud|palette|room|touch|all` (`touch`: the touch layout at phone size, §14.11): material swatches 3 × 3 with 4 crack stages, loose vs placed vs mended side by side; every projection on a turntable × every host material × floors 1 and 4, with clip buttons (idle, walk, telegraph, hurt, spawn, release), counts and a hitbox toggle; icons on pedestals and at ×2/×3/×5/×6 on panel, black and white; hearts in all quarter states, banners, minimap; palette with tokens, L*, the contrast matrix and the CVD matrix; `room` with `cleared=0|1`. Filters: greyscale, deutan, protan, tritan, solid-black silhouette, 20-blocks-in-fog. Controls: drag orbit, `F` cycles FloorLooks, `B` background, `Space` pause, `P` PNG. **Deterministic captures** (`?gallery=enemies&id=critic&t=0.4&angle=35&floor=f4&filter=deutan`) feed the PDF and every before/after review.

### 12.6 Tests (`tests/art.test.ts`, Vitest, Node)

Prerequisite: pure painters writing into `PixelBuf` (`src/render/pixels.ts`); `atlas.ts` only uploads.

- **Palette:** every content colour resolves via `pal()`; source scan finds no `0x…`/`#…` hex in `src/**` or `index.html` outside `palette.ts` (allow-list file, shrinking to empty).
- **Namespace:** `light.*`, `life.*`, `cold.*` and true path hues only from their allow-listed modules; enemy content never references `light.*`/`life.*`/path base or glow.
- **Ramps:** within a material, L* strictly outline < dark < base < hi, neighbours ΔL* ≥ 8.
- **Husk/light (pillar 1):** tile pixel scan per material (OKL/chroma limits, exceptions list), glow budgets.
- **Paths:** pairwise ΔE ≥ 20 under the 4 simulations; ≥ 15 vs reserved; ≥ 4.5:1 on panel.
- **Skin band:** no creature palette token inside it.
- **Icons:** 12 × 12, ≤ 4 colours + outline, fill ≥ 40, IoU < 0.8, border rule, dominant ≥ 3:1.
- **Creatures:** ≤ class cap and ≤ 24 parts, integer texels, acyclic bone tree, face rows match face sizes, bounds within ±25 % of the hitbox, a ≥ 2 × 2 emissive tell on the front, ≤ 8 palette keys, packed atlas ≤ 128², `need`/`glyph`/`touching`/`concept` present, glyph unique, value class satisfied against every floor rock ramp (ΔL* ≥ 20 body or rim).
- **Atlas:** every tile index in range, no material id collides with a special tile (named tile table).
- **UI contrast:** text tokens ≥ 4.5:1 on panel.
- **Golden hashes** of the built atlas and each creature atlas in `tests/art.snap`: art never changes by accident.
- **Budgets:** literal `burst()` sizes ≤ 60; flash budget unit test (no full-screen retrigger within 333 ms).
- **Concepts:** every `concept:` id exists in `CONCEPTS.md`.

Non-unit-testable pillars (frame histogram, room +20 %) are judged on deterministic gallery captures (by hand or a 1-day Playwright script).

### 12.7 Budgets

| Item | Today | PC | Mobile |
|---|---|---|---|
| Draw calls per frame | ~60 chunks + 10/enemy + misc | ≤ 150 (busy room ≈ 100) | ≤ 90 |
| Draw calls per enemy | 9–10 | 1 (+1 with high-contrast hull) | 1 |
| Creature parts / bones | 9–10 / 4 implicit | class cap (≤ 24) / ≤ 12 | same |
| Creature texture | none | ≤ 128 × 128 per (type, host) | same |
| Colours per creature / icon | — | ≤ 8 / ≤ 4 + outline | same |
| Atlas | 128 × 64, 32 tiles | `DataArrayTexture`, 16 × 16 layers, ≤ 256 layers, mipmaps | same |
| Particles matter / light | 900 / 0 | 900 / 300 | 400 / 150 |
| Halos | sprite per object | 128 instanced | 64 |
| Burst per event | up to 50 | ≤ 60 | ≤ 30 (`fxScale`) |
| Intention mesh | 80 tris × 200 | 20 tris × 200 (3 draws) | same |
| Cracks | 4 draws | 2 draws | 2 |
| Block light | — | BFS ≤ 2 ms per chunk relight, worker; grid ≈ 2 MB | same |
| Scene lights | 2 + 2 (hands) | 0 | 0 |
| Bloom | — | off (opt-in High only) | never |

### 12.8 Known bugs and debts found in the debate

1. **Enemy GPU leak:** `kill()` removes the group without `dispose()`; a new geometry and material per part per spawn (Tech).
2. 9–10 draw calls per enemy; pickups are 3–20 meshes each with hardcoded hex.
3. **Atlas full:** a 16th material (id 16) collides with `TILE_GRASS_TOP`; "tile = material id"; 32 tiles cannot hold elements, variants or mended layers.
4. **Icon scaling:** inventory shows icons at ×2.86 (40 px box): uneven pixels.
5. Limbs rotate around their box centres, not joints.
6. Vertex colours are linear in three r186: authored shade 0.5 displays ~0.73.
7. Three lighting models (unlit chunks, Lambert + scene lights, hands' own lights): the Critic's bone `#d8d0c4` renders salmon; a loose block looks different from the same block in the wall.
8. Three texel densities (door texture 32 px stretched).
9. Loose cubes show the +Y tile on all six faces.
10. Particles use `shift()` (O(n²)), unlit opaque only, raw hex at call sites.
11. Right first-person hand covers the minimap.
12. Debug readout on by default.
13. Invulnerability blink at ~5.5 Hz (photosensitivity).
14. Item flash 0.75 and hurt vignette 0.9 saturated red, stackable with shake.
15. Toast at `bottom: 100px` collides with hand slots.
16. Text at 10–11 px; system monospace.
17. Critic projectile `#e9e2d6` has the value of the mortar.
18. Panic red body + green eyes (CVD failure, invisible in fog).
19. Doubt's eyes are 0.04 units (1 px at 20 blocks).
20. Path colours: Body/Will near-identical; Emotion pink collides with hearts.
21. HUD bomb is a cartoon bomb (lore says seed).
22. Grass-side painter reads `MATERIALS[1]` by index.
23. ~140 hex literals in `src/` + 32 in CSS, no shared source.
24. Satori icon is a 1-px ring.

**Status (art pass, 2026-10-26):** fixed: 1 (GPU leak), 4 (icons at integer scales), 8 (door leaves at 16 px per block), 11 (minimap top-right), 12 (debug readout off, F3), 13 (no blink), 14 (flash 0.45 with a budget, hurt vignette `life.dark` 0.35), 15 (toasts at 22 %), 17 (hostile projectiles `cold.body`), 18 (Panic near-black with cold eyes), 19 (Doubt's eyes are 2 × 2 texel lights), 20 (path chips and colours from tokens, with glyphs), 21 (the seed), 22 (the grass painter takes dirt by key), 23 (**zero** hex literals outside `palette.ts`), 24 (Satori's ensō). Open, with their phase: 2, 3, 5, 6, 7, 9, 10, 16. See ART-GUIDE §15.

### 12.9 Phased plan (engineering days, art included where noted)

Key architecture decisions (unified shading model, creature pipeline on `SkinnedMesh`, `DataArrayTexture` + `placed` flag, block light in the worker) go through the **three-party review** (engineer, architect, mediator) before Phase A starts, per CLAUDE.md.

| Phase | Work | Days |
|---|---|---|
| **0 · Before the guide PDF** | `palette.ts` + source-scan test with allow-list + `pixels.ts` pure painters (1.5); `?gallery` v1: materials, items, current enemies, palette (2). Produces the real "before" plates | **3.5** |
| **A · Foundation** | unified shading, sRGB fix, steeper shade, `FloorLook` + fog table (1.5); `DataArrayTexture`, named tile table, per-floor repaint (1.5); creature pipeline, leak fix, host skins, face frames (4); art tests: creatures, contrast, CVD, ramps, namespace, golden hashes (1.5); halos, light-particle pool, ring buffer, blob shadows (1) | **9.5** |
| **B · The look** | texture grammar + all 15 materials repainted (2, art); cracks of light (0.5); shards on loose/held + held light (1); `placed` flag + mended layers (1.5); block light BFS (3.5); clear wave, `clearT`, lantern, virtual lights (1.5); intentions + hostile projectiles (1); Doubt, Lectern, Panic: art, clips, motifs (2.5, art); hands + skin setting (1.5) | **15** |
| **C · HUD and accessibility** | HUD restyle, `--u`, slate panels, fonts (2); HUD icons via pipeline: hearts, seed, key (0.5); settings page (1.5); flash budget + shake rules (0.5); hexagram on start/pause/death + death screen (1) | **5.5** |
| **D · Own milestones** | bosses (6); water (2.5); electricity (1); surface tree, root tunnels, side-view map (3); hexagram floor inlay (0.5); sky dome (0.5); moss creep (0.5); Lucid glimmer (1); Procrastination, Distraction, Perfectionism, Comparison (1.5 each = 6) | **≈ 21** |

A–C ≈ 33.5 days (Tech's 27 excluded the art itself). Order rule: nothing new that the player sees ships between Phase 0 and B without passing the gallery gate and the meaning test ("nothing must be added again without this finish"). The art skill (`.claude/skills/sotano-art/`) makes that gate mandatory for every proposal that generates art: it links this ledger's guide, the gallery captures, the tests and the checklist (pillars, guarantees, meaning test, §8.1 method for creatures).

---

## 13. Open questions for the owner

Only decisions that are the owner's (taste, story, scope). Each has the debate's recommendation.

| # | Question | Recommendation |
|---|---|---|
| Q1 | **Style name:** "Vessel Light" or "Lantern Clay"? | **Vessel Light** (5 of 6 roles; it names the cosmology) |
| Q2 | **Fonts** are binary OFL files (~80 KB): allowed despite "no image files"? | **Yes**: Pixelify Sans + Atkinson Hyperlegible Next; fallback a generated pixel font |
| Q3 | **Rename materials:** "Bone frame" → "Obsidian frame", "Gilded frame" → "Brass frame"? | **Yes** (bone is gore-adjacent; gold is reserved for the light) |
| Q4 | **Behaviour changes the art proposes:** Doubt's hesitation stop (escape window) and a reach telegraph before contact; Procrastination splitting and leaving a crate; Critic's ✗ decals; Comparison copying shots | Doubt's stop + telegraph **now** (readability, fairness); the rest with each projection's milestone |
| Q5 | **Shards:** stay cosmetic, or become a pickup/currency (the release shard, block shards)? | Cosmetic now; design a use with the Tree-map milestone |
| Q6 | **Tao Te Ching icon:** keep the yin-yang or replace it? | **Replace** with water flowing around a stone (from the text, not a symbol) |
| Q7 | **Add kintsugi** to the lore library as the source of the gold seams? | **Yes** (a craft, not a sacred practice) |
| Q8 | **Hexagram:** show hexagram names (our own gentle wording)? Six lines = six stations? Do changing lines change the run? | Names on start/pause only; stations **yes**; changing-line mechanics designed later with the Tree map |
| Q9 | **Projection → path mapping:** Doubt Mind, Critic Mind, Panic Will, Procrastination Will, Distraction Mind, Perfectionism Body, Comparison Emotion, Resistance Will, Impostor Emotion, Shadow all. Three are Mind | Keep (Mea's reasoning); if variety is wanted, move Doubt to Emotion |
| Q10 | **The Shadow** as your own blocky silhouette with your hands | **Yes** (it is you, not another person; no features but eyes) |
| Q11 | **Skin tone:** ask once at the first start, or only in settings? | Ask once on first start (default `t3` preselected), changeable in settings |
| Q12 | **Floor ↔ element order** (F1 earth, F2 water, F3 air, F4 fire) and **floor-1 lamps unlit until cleared** | **Yes** to both |
| Q13 | **Scope of Phase D** world motifs: the surface tree whose roots are the dungeon's tunnels, and a side-view Tree map | With the Tree-of-Life map milestone, not the art pass |
| Q14 | **Optional bloom** as a "High" quality setting | Later, opt-in; never in review captures |

---

## 14. Owner rulings (accepted)

On 2026-10-26 the owner accepted **every recommendation in §13** without changes. These rulings are binding and supersede any "OWNER" marker above.

| # | Ruling |
|---|---|
| Q1 | Style name: **Vessel Light** |
| Q2 | Fonts: **Pixelify Sans** and **Atkinson Hyperlegible Next** (OFL, self-hosted). Fallback: a generated pixel font |
| Q3 | Renames: "Bone frame" → **Obsidian frame**; "Gilded frame" → **Brass frame** |
| Q4 | Doubt's pause and reach telegraph **now**; other behaviour changes with each projection's milestone |
| Q5 | Shards stay **cosmetic** for now; a use is designed with the Tree-of-Life milestone |
| Q6 | The Tao Te Ching icon is **replaced** with water flowing around a stone |
| Q7 | **Kintsugi** is added to the source library as the origin of the gold seams |
| Q8 | Hexagram names shown on **start and pause** only; six lines = six stations **yes**; changing-line mechanics later |
| Q9 | Projection → path mapping **kept** (Doubt, Lectern and Distraction stay Mind) |
| Q10 | The Shadow is **your own silhouette**, with your hands |
| Q11 | Skin tone asked **once on first start** (t3 preselected), changeable in settings |
| Q12 | Floor order earth, water, air, fire **yes**; floor-1 lamps unlit until the room is cleared **yes** |
| Q13 | Phase D world motifs (surface tree, side-view map) **with the Tree-of-Life milestone** |
| Q14 | Optional bloom as a High setting: **later**; never in review captures |

**Done:** phase 0 (palette, source-scan test at zero, gallery v1) and every phase B/C item that fits today's renderer (ART-GUIDE §15). **Next:** phase A, after the three-party review of its architecture decisions.

### 14.1 Intention polarity (art ruling, 2026-10-27; OWNER to confirm the colour)

Set by the dedicated art agent (Opus 5.5) for [BESTIARY §1.1](../design/built/intentions/POLARITY.md), built in [reviews/polarity.md](../reviews/polarity.md). The owner confirms or changes the colours.

- **Both polarities are round and warm.** No `cold.*` on any player intention, mark or trail: cold is the projections' (§3.12.3).
- **Positive:** unchanged (`light.gold` shell, `light.core` core).
- **Negative:** shell `ink.ash` (your light charred), core `light.ember` (banked, not white-hot), halo `light.ember` at 0.6 of the positive strength. Its impacts throw ash chips. The core and halo carry the polarity, so a shell tint from an item never hides it. This is the one allowed exception to "the core never changes".
- **HUD mark:** positive is a filled `light.gold` disc; negative is a 2 px `light.ember` ring round an `ink.void` centre. Both are 14 px with a 1 px `ink.void` outline and never animate.
- **Warming a projection:** its warmth is captive light, `captive.ember` × 0.35 × warmth on the body's emissive. Never `light.*` (gold on a living projection would read as an ally). At the highest warmth a hostile can show (0.8), it stays under half the dimmest ally glow.
- **Allies:** a steady `light.ember` glow × 0.25 × (0.5 + 0.5 × hp/maxHp).

Not verified by capture: an intention in flight (the pane does not take pointer lock, and `?gallery` has no intention section), the warming tint, the ally glow, and CVD captures. Values come from the palette and the Machado script.

**Amendment (owner, issue #105, 2026-11-08): no green or red for intentions.** The phone fire button shows its polarity with the same two colours as the intention: `light.gold` for positive, `light.ember` for negative (`castPolarityToken` in `src/input/touch.ts`). The issue's original green and red are withdrawn; no new token is added, and the intention colours, the projection, the halo, the HUD mark and the polarity hint are unchanged. For visibility on a phone the ring is 6 px (was 3 px) and the button panel is 92 % opaque (was 70 % positive and 85 % negative), so the ring holds against any scene behind the button. Measured (WCAG 2.x, against six backdrops: void, grey floor, grass, day sky, albedo sky, dawn): positive gold 9.2 to 11.1 : 1, negative ember 7.9 to 9.3 : 1; before, 4.4 to 11.3 and 6.5 to 9.3. **Open:** gold and ember differ by hue, not brightness (1.25 : 1 against each other), so on the button alone a colour-blind player may not tell them apart; the brightness and shape cues of §14.1 are on the intention itself, not on the button. Any extra cue there needs its own ruling.

**Amendment (the polarity look, 2026-11-23, requested by the owner; the art gate is pending).** The HUD mark is no longer a disc or a ring. It is a 10 × 10 pixel miniature of the intention, in a 2 px square frame of the polarity colour (`light.gold` or `light.ember`), drawn at 2 ×: `intentPositive` is a `light.gold` shell round a `light.core` core in a `light.ember` halo; `intentNegative` is an `ink.ash` shell round a `light.ember` core in a `light.dusk` halo. The dusk halo is deliberate: it is the dying light of a bad intention, not the world's ember halo (`light.dusk` is 6.0 to 6.5 ΔE00 from `life.heart` under deuteranopia and tritanopia, and 3.0 from `attack.red.base` under protanopia, so the owner rules on it). Both marks share one silhouette, so the value of the bead (light against charred) carries the polarity; the frame's hue only confirms it (gold and ember are ΔE00 8.6 apart, 4.9 under deuteranopia). The bomb follows the polarity: a good intention's bomb is the white seed (`seedLove`, the seed's silhouette in `bone.paper` and `light.core`, seams in `light.hot`, no gold, as in §7.8), counted in `light.hot`; a bad intention's bomb is the black seed, counted in `light.ember`. On a phone, the fire button's panel is tinted by its polarity (`light.gold` at 24 % over the panel, `light.ember` at 16 % over the void, 40 % while pressed), and the bomb button takes a 4 px frame of the polarity colour, the same seed and a count in the polarity colour. No new token is added, and nothing animates. **Measured by the Opus art reviewer (2026-11-23, from the palette token values; colour-blindness is Machado 2009 at severity 1.0):** ΔE00 between the two marks 27.7 to 33.9 under normal vision and the three simulations; greyscale L* 78 against 45; the bomb seeds ΔE00 30.3 to 32.9 with L* 89 against 49; the count text against its 1 px outline 14.2 (`light.hot`) and 9.3 (`light.ember`); the desktop frames against `ink.panel` 11.1 (gold) and 8.9 (ember); the fire ring against its panel 6.4 (gold) and 7.2 (ember) at rest, and 4.0 and 3.7 while pressed at 40 %. **Still not measured:** rendered captures (desktop HUD, phone buttons, `?gallery`), the marks on the world floor, and the phone's fog and lighting. The art gate needs those captures before this counts as passed. **Open on the fire button:** gold and ember are ΔE00 8.6 apart (4.9 under deuteranopia), and the two panels at rest differ by ΔE00 10.5, so the colour-blind cue of amendment #105 is still open there. The open point above (gold and ember differ by hue, not brightness) is narrowed on the desktop and the bomb, where the marks and the counts also differ by value.
**Amendment (owner, 2026-11-28, the phone's fire button: "negative intention: RED"; reverses the #105 colour for the bad intention on the button only).** The fire button's panel and ring take `attack.red.base` `#F23D33` for a negative intention (`fireColourToken` in `src/input/touch.ts`); the positive one stays `light.gold` `#F2C14E`, unchanged. Red is what hurts, and a negative intention hurts projections, allies and presences, so it reuses the attack red and adds no hue. Measured (CIE76 ΔE, from the palette values; Machado 2009 at severity 1.0): red against gold 68.2 normal, 23.7 deutan, 45.5 protan, 65.3 tritan (all ≥ 20, enforced by `tests/touch-cast.test.ts`); red against `life.heart` 22.8 normal, 21.3 deutan, 19.4 protan, **12.5 tritan**; red on `ink.panel` 4.86 : 1 (≥ 4.5). The old pair, gold against ember, was 12.8 normal and 7.0 deutan: the change was too faint to read, which is why the owner could not see it change. **Open:** under tritanopia the red sits 12.5 from `life.heart`, and the button's glyph (the cast icon) keeps its own gold pixels in both states; the owner rules on both. The bomb is unchanged (gold for good, ember for bad): the owner asked for the fire button only.

**Amendment (owner, 2026-11-28, second ruling of the day: the phone's cast glyph follows the polarity, and the bomb has its own palette).** Closes the open glyph point above and replaces the bomb's gold and ember.

- **The fire button's glyph is the PC mark's bead.** The PC mark (`#polarity`) has drawn the intention since the 2026-11-23 amendment: `intentPositive` (gold bead) or `intentNegative` (charred bead). The phone's fire button had its own gold icon (`touchCast`) in both states. Both now read one mapping, `intentGlyph` in `src/content/hud-icons.ts`: the PC mark through `--intent` (`Hud.renderPolarity`), the fire button through `castGlyph` (`src/input/touch.ts`), so the two show the same pixels for each polarity (`tests/touch-cast.test.ts`). `touchCast` is withdrawn; the cast binding rests on `intentPositive` until the first paint. No new pixel art. The red ring of the amendment above and the gold of the positive one are unchanged. Measured (WCAG 2.x) against the fire button's panels: positive gold shell on its tinted panel 6.34 : 1, ember halo 5.08 : 1; negative bead on the red-tinted panel: ember core 8.08 : 1, dusk halo 3.40 : 1, the `ink.ash` shell only 1.36 : 1 and the `ink.void` outline 1.15 : 1. The charred bead reads by its core and halo on the red panel, as it does on the PC mark; its shell is meant to read as charred, not to stand out.
- **The bomb's own palette: black for a negative intention, light for a positive one** ("negra para negativas y más clarita para positivas"). `bombColourToken`: `ink.void` `#0E0B10` (negative) and `bone.paper` `#EDE4D0` (positive), neither the light's gold nor the fire button's red; the seeds were already the black seed and the white seed (§7.8), so the frame and the count now match the seed. Applied to the phone's bomb button (4 px frame and count) and to the PC count (`#bombs`). The count's outline is the other value (`bombOutlineToken`): the light digit outlined in `ink.void`, the black digit outlined in `bone.dim` `#C4B8A3`. Measured (WCAG 2.x): `bone.paper` frame on `ink.panel` 14.70 : 1; **`ink.void` on `ink.panel` 1.05 : 1, so a black frame on the bare panel would vanish**: the negative bomb button's face is lifted to a stone grey, `bone.faded` 60 % mixed into `ink.panel` (`#665D55`, existing tokens only, no new token), with a `bone.dim` outer line. On that face the black frame reads at 3.04 : 1, the black seed's body (`mat.seed.base`) at 2.37 : 1 (its `ink.void` outline at 3.04 : 1), and the `bone.dim` outer line at 3.29 : 1. Count digits against their outlines: `bone.paper` on `ink.void` 15.46 : 1, `ink.void` on `bone.dim` 9.99 : 1. The positive bomb is told from the negative by value (white seed, light frame, dark face against black seed, black frame, grey face), not by hue, so it holds for colour-blind players.
- **Not verified by eye:** the buttons on a real phone (touch, glare, small screen, the world behind the 70 % panel), the PC count over the running game's floors and sky, and the grey face's look under the owner's taste. Checked only as a desktop capture of `?gallery=touch` (the new "Polarity on the phone beside the PC mark" row: PC mark, fire button and bomb for each polarity) and by the contrast tests. No colour-blindness or greyscale captures were taken.

### 14.2 The Covenant's labels and seams, and the presences' owed bodies (art agent, Opus 5.5, 2026-11-19, issue #149; OWNER to confirm)

Decided by agent, pending owner ruling.

- **The Covenant in the inventory.** Each piece held is a text tile in the inventory's left column, under the synergies, titled "The Covenant n/4". Name in `--ui-gold`, the presence it came from in `--ui-text`, "promised" in `--ui-faded` (GIFTS.md: the label says "promised" in small type). Nothing shows before the first piece. No icon: a piece is a record, not an item, so it gets no voxel icon of its own.
- **The seam.** A 1 px broken gold line (`--ui-gold`, two dashes, 80 % opacity) along the tile's bottom edge, never across the text. Meaning: kintsugi, what was mended is stronger (`concept:` repair); side: the player's light; gold here is repair, its reserved use (§1 of the skill). The seam is still, so it adds nothing to the flash budget.
- **Gate.** Captured headless (Chromium) in colour and greyscale at 1280 and 375 px, English and Spanish: the labels read in greyscale (the seam is the only gold not carried by text weight, and the names stay bold). Not done: the three colour-blindness filters and a `?gallery` section (the gallery has no HUD section). Exact check owed: open the inventory with four pieces held, apply the Machado deuteranopia, protanopia and tritanopia filters, and confirm the name stays readable against `--ui-line` (it is text, so the contrast is the gold token's, already measured for the HUD).

**Owed bodies (not drawn in this pass; each needs the gate of the skill §3 and a `?gallery` capture).** The built presences that borrow the Listener's model (the Elder and others) keep it until their own body passes the gate. The needs, with the meaning each must carry:

| Presence | Need | Side and meaning | Exact check owed |
|---|---|---|---|
| Every presence | A small portrait for the codex list | World; who the player met | A 32 px icon per presence from its model, captured in colour, greyscale and CVD; the codex is text-only until then |
| The Mender | Gold seams on its body | Repair (gold's reserved use) | Seams on a pale bone body, readable at 20 blocks in fog |
| The Star-reader (removed by the owner, 2026-12-02) | An abstract star-shaped body | World; what the sky shows | Not a person, not a sacred symbol (ART-GUIDE §11) |
| The Witness (removed by the owner, 2026-12-02) | A non-human shape | World; seeing and keeping | Must not read as a human, a god or an eye of judgement |
| The Boatman (removed by the owner, 2026-12-02) | A ferryman's body, by the water | World; the crossing | No skull, no death imagery (§11 red lines) |
| The Child | Its own body of loose cubes, joyful, never crying | World; play and building | Never a real child's likeness, never distress |

### 14.3 The Leaves and the star map (lead agent, Opus 5.5, 2026-11-19, issue #149 decisions D14 and D15; OWNER to confirm)

Decided by agent after the owner's rulings (the Leaves are a room; the star map goes in the crown and Opus designs it). No new colour, no new material and no new texture: every piece is an existing block or a palette token.

**The Leaves (world side).** Meaning: seeing the whole (`concept:` what grows when you rise, the leaves' own). The room is built of the crown's own blocks: walls and a dome of leaves and young leaves (the young share rises with height, as in the crown), a floor and corner terraces of bough, and a ring of seven starstone blocks round the centre, the tree's fixed point (§6, `starstone`: the pads' stone). The dome is open three by three over the ring, up through the crown, so the sky (and at night its stars) is the room's only light from above; no light source is added (§5: unlit, baked). What the intention does to it: leaves break and burn, the bough breaks; the starstone holds (tier 3), as a fixed point should.

**The star map (HUD side).** A tab of the screen in the slate finish of the practices tab (§10.2): title 28 px Pixelify Sans, the line under it 14 px, the ✕ cut by the 1 `--u` chamfer. The map is pixel art at an integer scale (one map pixel = 4 screen pixels; `shape-rendering: crispEdges`), on `ui.night` with a fixed field of faint `bone.faded` points (a hash of the position, never the seed).

| Glyph | Shape (5 × 5 or smaller unless said) | Token |
|---|---|---|
| A room you have been in | a four-point star, a 3 × 3 cross core and dim tips | `bone.paper`, tips `bone.dim` |
| A room whose door you have seen | a 3 × 3 cross | `bone.faded` at 60 % |
| A room a presence told you of, unseen | one point | `bone.faded` at 60 % |
| You (floor) | your room's glyph in the light, with a 5 × 1 bar under it | `light.core` / `light.gold` (gold is the player's light, its reserved use) |
| Start, treasure, vault, boss | the minimap's marks (§10.2): house, hollow ◇, ▭, ▣ | as the minimap |
| A door seen | a dotted line, one pixel in two | `bone.faded` at 60 % |
| The Cartographer's mark | four brass corners, 9 × 9 | `brass.hi` |
| The Star-reader's room (removed by the owner, 2026-12-02) | a ring of eight points, 9 × 9 | `bone.paper` at 80 % |
| The crown, the trunk | a dotted ellipse of leaves, a dotted ring of bough | `mat.leaf.hi`, `mat.bough.base` |
| The Leaves | a 13 × 7 room of `mat.leaf.dark` framed in `mat.youngleaf.hi`, its 3 × 3 ring at the centre | ring `bone.paper` |
| The last stair | a 5 × 5 ring | `mat.bough.hi` |
| A star pad; the last one | a 3 × 3 cross; the cross with a point above it | `bone.paper` |
| The chain of the stars (after the Star-reader's reading, removed by the owner, 2026-12-02) | dotted lines, one pixel in three | `bone.dim` at 70 % |
| You (crown) | a 3 × 3 cross with the bar under it | `light.gold` |

Rules kept: shape before colour (every state differs in shape, not only in tone; the player's place carries the bar), no ✗ anywhere (crosses are upright), cold only on the boss's ▣ (a projection's, as on the minimap), gold only on the player, nothing animates. Every glyph is named in a legend under the map with its words.

**Gate.** Captured headless (Chromium) in colour and greyscale: the floor map and the crown map, in English and Spanish, at 1280 × 720 and 812 × 375 (no horizontal scroll), and the Leaves in play (the hall from the doorway, the eye from the ring, the doorway from the stair). In greyscale every state still reads by its shape. Not done: the three colour-blindness filters and a `?gallery` section (the gallery has no HUD or tree section); the exact check owed is the Machado filters on the two maps with every glyph present, and the Leaves at 20 blocks in the night fog.

### 14.4 The Mender's Thread, the mended ally and the gold of repair (build agent, 2026-11-19, issue #228 rulings D9, D10, D16; issue #236; OWNER to confirm)

Decided by agent, pending owner ruling. Nothing here adds a colour: every token is in `palette.ts`.

- **Gold in an item icon means repair.** Gold is reserved for the light and for repair (skill §1). An icon whose concept is repair (kintsugi) may use `light.gold`, and only that light token; today that is the Mender's Thread alone (`REPAIR_CONCEPT` in `tests/art-content.test.ts`, beside the light-concept exception). Meaning: what was mended is stronger (`concept:` repair); side: the player's light.
- **The Mender's Thread icon (12 × 12).** A bone needle on the diagonal (`bone.paper`, its shadow side `bone.faded`), its eye at the top right, and a gold thread (`light.gold`) running beside it and curling off at the bottom left, ending in one `path.emotion.base` texel (the Emotion path). Four colours. The item's colour is `path.emotion.glow`, as every practice's. Reads with no text: a needle and a gold thread, the tool of mending. Red lines: no sacred symbol, no wound, no blood.
- **The mended ally.** A projection the Mender brings back is part of the self, so it keeps the ally's dim glow, in repair's gold (`light.gold` × 0.25, scaled by its health as the ally's ember is) instead of the ember. One gold mote (`light.gold`) rises from its body every 0.6 s: under 2 Hz, inside the 3 Hz rule, and a single particle, so nothing is added to the flash budget. Meaning: the seam shows (kintsugi). Side: the player's light, on a body that was a projection; gold on a living hostile projection stays forbidden (the warmth ramp of `enemies.ts` never reaches gold), so a gold body always reads as mended and on the player's side. If it relapses (a bad intention at zero), it is a projection again and loses the gold at once.
- **Gate.** `npm run typecheck && npm test` green, `tests/art-content.test.ts` included (palette tokens, four colours, the silhouette check against every other icon). Not done in this pass: the `?gallery` captures in colour, greyscale and the three colour-blindness filters, and at 20 blocks in fog. Exact checks owed: (1) `?gallery`, the items section: the Thread's icon at 24 px reads as a needle and a thread in greyscale; (2) a mended ally beside a converted (ember) ally in a grey-floored room, 20 blocks away in fog, under deuteranopia, protanopia and tritanopia: the gold glow must still differ from the ember by brightness or the motes, since gold and ember differ mostly by hue (§14.1 amendment).

### 14.5 The Recipe Book and the Book of Secrets (build agent, 2026-11-22; OWNER to confirm the look)

Meaning: knowledge kept (`concept:` none yet; the source is `books-of-secrets` in SOURCES). Side: the player's (a practice and the HUD). No new colour, no new font size.

**The practice's icon** (12 × 12, `src/content/items/bookofsecrets.ts`): a flask standing on a closed book, off-centre to the right, in the mind ramp (`path.mind.dark` cover edge, `path.mind.base` cover and flask glass, `path.mind.glow` the potion, `bone.paper` the pages and the stopper). Four colours; 64 of 144 pixels; IoU under 0.8 against every icon (the first two drafts, an open book and a tome, read 0.89 and 0.91 against Meditations and Exposure, and a centred flask read 0.82 against Controlled Burn).

**The Recipes tab** (a tab of the screen, not a new window type): the star map's card finish (title 28 px Pixelify Sans, the line under it 14 px, the ✕ cut by the 1 `--u` chamfer), with the practice's book drawn at 4× beside the title. Three chapters under ◆ headings in `light.gold` 20 px Pixelify Sans. Each page is an `ink.void` block cut by the chamfer with the 2 px `ink.bevel` bevel and a 2 `--u` bar on its left in the potion's path colour (`path.*.base`; never the liquid, since some liquids are `heart.*` tokens, reserved for hearts); the flask is the game's own flask icon at 3×; the name 20 px Pixelify Sans; the path chip with its glyph and word. What a recipe asks is a row of chips on `ink.panel` (blocks carry their texture at 16 px), joined by a gold +; alternatives are split by an uppercase "or" in `bone.faded`. The tab carries a gold ◆ until the book is first opened. Nothing animates.

**Gate.** Seen in the browser (Chromium, the game's own page) in English and Spanish at the desktop size and at 844 × 390 (no horizontal scroll). Not done: greyscale, the three colour-blindness filters and a `?gallery` section (the gallery has no HUD section).

### 14.6 The colour tiers: the body is the colour, horns and crown are the shape, an ally is the inversion (owner, 2026-11-26, issue #338; build agent; amended)

**Owner rulings (2026-11-26, in order; the last wins):** the tier is in the **body colour**, not only a mark: a Yellow projection or boss has a **loud, bright yellow** body ("amarillo chillón") with the two horns, a Red one a **red** body with the crown of three; the horns are kept ("very good"). The **ally** rule went through three versions the same day (a white body; then a plain yellow `ally.body`; then this one) and the final one is: **an ally of any tier, converted or mended, is drawn in the full inversion of its colours, 100 %, and nothing else**: every channel of every part becomes 255 minus itself (body, eye, tells, sockets, thorns), with no glow tinted on top. No ally token exists. This replaces the agent's first version of this section (thorns only, the body kept its husk). The Shadow (#339) never takes a tier. The owner can revisit any of it.

- **Tokens** (`palette.ts`, a `tier.*` namespace, never `light.*`): Yellow `tier.yellow.dark` #8C8800, `tier.yellow.base` #F5F000 (the loud yellow), `tier.yellow.hi` #FFFA70; Red `tier.red.dark` #7A1010, `tier.red.base` #E01E1E, `tier.red.hi` #FF3B1F.
- **How a hostile tier's body is painted** (`paintBody`, `src/enemies/tiers.ts`): the model's body colours are ranked by brightness; the darkest third takes the ramp's `dark`, the lightest third `hi`, the rest `base`, so the model keeps its own modelling of light. Eyes, tells (`glow` parts) and sockets (`inlay` parts) keep their colours. Black keeps the file's husk.
- **The shape cue.** Black has none. Yellow has **two** upright horns (2 × 4 × 2 texels, 6 texels apart) on the head; Red a **crown of three** (2 × 4 × 2, 2 × 7 × 2, 2 × 4 × 2), the middle one the tallest. Each is turned 45° about the vertical so an edge faces the player: straight-edged and pointed, a hostile shape (§2). They are lit (not glowing) in the tier's `dark` token, and ride on the part named `head`, else on the highest part over the body's middle line. An ally keeps them (shape and size cues are unchanged by the ally rule), in their inverted colour.
- **The ally rule, in one place:** `allyColor(hex)` in `src/enemies/tiers.ts` (`0xFFFFFF XOR hex`), applied to every part only through `paintAllied(view, allied)` in `src/entities/enemies.ts`; the tells invert after their wind-up. The ally's ember glow (§14.1) and the mended ally's gold glow (§14.4) are withdrawn; the mended ally's gold motes are particles and stay. A relapse restores the hostile colours at once.
- **What the inversion gives:** a Black dark husk (e.g. `husk.doubt.base` #262030) turns pale (#D9DFCF) with dark eyes (`cold.white` → #110D0D); the loud yellow turns a deep blue (#0A0FFF); the red turns cyan (#1FE1E1); a pale husk (the Inner Critic, the Lectern) turns dark.
- **Amendments.** (1) §3.4: the warning yellow "must never be used for a projection's body" stands; the tier yellow is its own token and only a tier's body uses it. (2) §3.12 rule 2 (red is life): a hostile Red tier's body may be red, in `tier.red.*` only, kept ΔE ≥ 20 from `life.heart` under every simulation. (3) The projections' husk rule (dark husk L* ≤ 14 or pale husk) applies to hostile Black only; a tier's body is its ramp and an ally is its inversion. (4) §14.1 and §14.4: allies no longer glow; the inversion is their sign. (5) The rule "colours only from `palette.ts`" holds for every hostile draw; an ally's colours are computed from those tokens by the one function, not new hex.
- **Measured** (ΔE76 after Machado simulation, `tests/art.test.ts` method, normal / deutan / protan / tritan; contrast is WCAG luminance). Hostile `tier.yellow.base`: vs `light.gold` 39 / 26 / 29 / 23; vs `attack.warn.base` 15 / 12 / 6 / 6; vs `tier.red.base` 106 / 49 / 76 / 90 and 3.97 : 1; on `rock.f1.base` 5.8 : 1. Hostile `tier.red.base`: vs `life.heart` 27 / 23 / 23 / 23; on `rock.f1.base` 1.47 : 1, on `mat.deepstone.base` 2.65 : 1. **Allied yellow** #0A0FFF vs the hostile yellow 227 / 199 / 189 / 67 and 6.9 : 1 (they differ in hue and value under every simulation); vs `heart.blue.base` 30 / 24 / 18 / 9; on `rock.f1.base` 1.18 : 1, on `mat.deepstone.base` 1.53 : 1. **Allied red** #1FE1E1 vs the hostile red 133 / 78 / 64 / 144 and 2.95 : 1; vs `cold.body` 45 / **1** / 12 / 38. **Allied Black** #D9DFCF vs the hostile yellow 85 / 79 / 83 / 16 and only 1.13 : 1; vs `cold.white` 15 / 14 / 14 / 8.
- **Gate.** Passes: hostile draws use palette tokens only and are unchanged by the ally rule (test `an allied draw is the inverse of the hostile draw for every part, with no glow; the hostile draw is unchanged`, `tests/tiers.test.ts`); whole-texel horns and crown; the shape cue is independent of hue. Seen in `?gallery=enemies&tier=all&ally=1` (Doubt; colour and greyscale; earlier passes of the hostile tiers also in deuteranopia and tritanopia) on the floor-1 and deepstone backgrounds. **Reads:** hostile Yellow and Red by colour and by horns or crown; allied Yellow (blue) and allied Red (cyan) are far from their hostile selves in hue and value. **Does not read, for the owner:** (1) the inversion swaps the husks: an allied Black dark-husk projection turns pale and looks like a hostile pale-husk projection (Inner Critic, Lectern), and an allied pale-husk one turns dark like a hostile Black, so with the glow gone nothing but the inverted eye tells an ally from a Black hostile; (2) the allied Black is as light as the hostile Yellow (1.13 : 1): in greyscale only the horns part them; (3) the allied yellow (deep blue) is almost invisible against the floors (1.18 to 1.53 : 1) and sits near the blue heart; (4) under deuteranopia the allied red (cyan) is ΔE 1 from `cold.body`, the projections' own cold; (5) the family eye inverts to near-black, so an ally loses its cold eye; (6) the hostile red body is weak against floor 1's rock (1.47 : 1), though Red does not appear before floor 4. Not done: protanopia captures, a `?gallery` section for bosses (there is none), the view at 20 blocks in fog and in a running room.
### 14.7 The tree's climb: the broken stairs and the seven limbs (build agent, 2026-11-25, issues #317 and #328, the owner's seven branches; OWNER to confirm the look)

No new colour, no new material, no new texture and no new particle: every piece is an existing block in its existing place.

**The broken stairs (world side).** Meaning: the climb is earned (`concept:` none new; the building verb of the levels, `sotano-levels` §5b). A run of the living-wood stair is simply missing, the same wood either side, so the break reads by shape (the spiral stops and starts again higher) and the hole below it is the hall's own dark. What the intention does to it: the stair's wood breaks as before; blocks laid in the gap mend it in whatever the player carries.

**The seven limbs (world side).** Meaning: what you reach out with, toward the others (the bough's own, §6.2). Bough on every face, as before; only the shape changes: five wide and three deep at the trunk, three by two at the tip, curving toward the long side of the world. The obstacles are the limb's own blocks: a knot is bough grown two blocks over the limb, a tuft is the crown's leaves (old and young, `leafAt`), a break and a narrows are the limb with bough taken away. The balls of leaves are unchanged. Rule 9 of §6.1 holds unchanged: bough meets old bark at the tunnel and leaves at the ball, the pairs already measured (`tests/tree-textures.test.ts`).

**Gate.** Checked by data, not by eye: no material, token or tile was added, and the tree-texture tests pass. Not done: captures in colour and greyscale of a broken stair from below and from the step under it, a limb of each course from the hall's tunnel and from its tip, and the whole branch story at 20 blocks in the night fog; the three colour-blindness filters are owed with them, though nothing new is coloured.


**Superseded in part (2026-11-26, issues #328 and #329).** The seven limbs and their obstacles are gone: six main branches with platform courses replace them (§14.8). The broken stairs stay, with more works on them (§14.8).

### 14.8 The broken climb and the six branch courses (build agent, 2026-11-26, issues #328, #317 and #329; OWNER to confirm the look)

**The broken climb (world side).** The stairs keep their living wood. A broken tread is the same wood with part of the step missing, so it reads by shape. A plug is dirt filling the headroom over two steps. It reads as earth fallen into the stair, and it is the softest block in the trunk, so it says "dig". The galleries' waterfall is water as the floors' pools are: falling water beside the stair from the ceiling to the floor. It does not glow (§5), and its foot spreads a few blocks over the floor by the fluid rules. No new token.

**The six branch courses (world side).** Each mechanic has its own block, so a platform says what it does before you step on it (Isaac readability). All of them are world matter: unlit, low chroma, never warm light, life, the attack's red or a path hue. They are tier 3 like starstone (a course is crossed, not dug). Palette part `tree-course` (`src/content/palette/tree-course.ts`):

| Block | Meaning (`concept`) | Ramp (outline / dark / base / hi) | Pattern | Mechanic |
|---|---|---|---|---|
| Raft wood `raftwood` | what carries you, if you go with it | `#1A1814 / #47423A / #857C6C / #AFA591` (grey weathered wood) | `planks` | moving sideways and up and down ("like a boat") |
| Dry leaves `dryleaf` | a hold that is already letting go | `#1C140C / #3F2D1A / #7A5A34 / #A0804F` (brown) | `leaves` | gives way a while after you step on it |
| Pale bough `palebough` | the side you lean on now | `#2A261E / #6E6550 / #B5A988 / #D9CFB2` | `platebark` | alternating pairs, the first group |
| Shade bough `shadebough` | the side that waits for its turn | `#0D0B0E / #211C24 / #3E3444 / #5E5266` | `platebark` | alternating pairs, the second group |
| Breath leaves `breathleaf` | what comes and goes with the breath | `#121A16 / #34473C / #6F8C78 / #A3BCA6` (pale sage) | `leaves` | appears and disappears on a rhythm |

The beams and single cubes are the branch's own bough. The pale and shade boughs differ in value (L* about 70 against 23), so the pair reads in greyscale too. The balls of leaves are as before, with a hollow at the centre, a hole on the course's side and a three-by-three eye on top. The practice floats there, lit only by the sky through the eye.

**Gate.** Checked by data only: the ramps go dark to light (`tests/art-content.test.ts`), every block has a concept, and the patterns are existing ones. Not done: captures in colour and greyscale of each course from its ledge and from its perch, the waterfall from the galleries' floor, and the three colour-blindness filters. Moving pieces move a whole block at a time. A smooth or telegraphed look (a crack before dry leaves go, a ghost before a pulse comes back) is not built.
### 14.9 The ending of illumination (build agent, 2026-11-26, issue #351; the owner's rulings on the friends' colour)

- **The light.** The screen whitens to `light.core`, the core of the player's own light, through the Fade's light tone (`Hud.lightLevel`): six steps over eight seconds, each easing in over 0.8 s, so nothing changes faster than one step every 1.33 s (far under 3 Hz, and not a flash: the flash budget is untouched). The card is drawn over it; the HUD goes under it. Meaning: the player becomes the light their intentions were made of.
- **The rising platform** is the last checkpoint itself, its solar glass in a box with the chunk mesher's baked face shading (1, 0.82, 0.6), unlit. No new colour.
- **The deities keep their colours** (owner, 2026-12-28, #1318): beside the Sun they wear their new models as on their floors, with their material's colour × 1.2 and no emissive. This replaces the white for the deities only.
- **The other friends are white** (owner, 2026-11-26): every other friend round the player is drawn wholly in `light.core` and glows with it (`FRIEND_WHITE`, `src/render/companion-view.ts`). The ally yellow of the tier work (port/338-projections, `ally.body`) is for the allies in play and is not used in the ending. No tier, no cold, no red. Read: they are turning into the same light as the screen.
- Not gated in `?gallery` in this change: the friends and the light were not captured; the browser check is owed.

### 14.10 The bar: converting and killing are one value (build agent, Opus 5.5, 2026-11-26, the owner's ruling in [reviews/polarity.md](../reviews/polarity.md) §5; OWNER to confirm the look)

- **Meaning.** The bar is where a pattern stands between being released and turning to your side. Its left end is release, its right end is conversion, and it starts at the centre mark. The cold part is what is left of the pattern's hold (the projections' own `cold.body`); the warm part past the middle is your light held captive inside it (`captive.ember`, §3.6 and §14.1: never `light.*`, which would read as an ally). Side: the projections'. The intention fills it or empties it; nothing else does but harm.
- **Over a hostile projection** (`buildBar`, `setBar` in `src/entities/enemies.ts`): a track 12 × 2 texels inside a 1-texel `ink.void` frame (14 × 4 in all), the `cold.body` fill from the left end up to the middle, the `captive.ember` fill from the middle on, and a `cold.white` centre mark 1 texel wide that stands 1 texel out of the frame above and below. Unlit, in the fog like the body, 0.3 blocks over the head, turned to face the player, never scaled by the body's pulse. The fill is continuous, not snapped to texels, so a small hit on a large being still moves it. Shown only while the projection is hostile, formed and not hidden: an ally carries none (its inversion is its sign, §14.6), a creature has no side, and a boss shows the HUD bar instead. Nothing blinks.
- **The boss bar** (`#boss` in `index.html`, `Hud.bossBar` with `turn`): the same reading across the top of the screen: the `cold.body` fill up to the middle, the `captive.ember` fill past it, and a 2 px `cold.white` mark at the middle standing 2 px out of the bar. The sky's presences keep their plain fill.
- **The captive glow** on the body (§14.1) now follows the bar: `captive.ember` × 0.35 × the share of the upper half filled; it is 0 at or below the middle and gone the moment the being turns.
- **Measured** (WCAG luminance, from the token values): `cold.body` on `ink.void` 11.4 : 1; `captive.ember` on `ink.void` 2.6 : 1; `cold.body` against `captive.ember` 4.4 : 1, so the two parts differ by value, not hue only, and hold in greyscale and under the colour-blindness simulations; the `cold.white` mark against `captive.ember` 6.7 : 1, against `cold.body` only 1.5 : 1, so beside the cold fill the mark reads by its shape (it stands out of the frame), not its value.
- **Gate.** Seen in `?gallery=enemies&id=doubt&tier=all` (the new row: 10 %, 50 %, 75 %, 95 %, on the floor-1 and deepstone backgrounds, every tier): at 10 % a short cold stub left of the mark, at 95 % the cold half and an ember half almost to the right end; both read on both backgrounds. **Open for the owner:** (1) the ember part on its dark track is weak (2.6 : 1); a brighter captive token would need its own ruling; (2) not captured: greyscale and CVD filters of the row, the bar at 20 blocks in fog, a room full of bars in play, and the HUD boss bar in a fight.

### 14.11 Contextual touch controls (build agent, 2026-11-26, issue #376; OWNER to confirm the feel on a phone)

- **Meaning.** The screen belongs to the world, not to the controls: a button is seen when the hand needs it. Side: the HUD (the player's tools), no new colour, glyph or token; the buttons keep their look (§10.2, §14.1).
- **Presence.** At rest only the tab button (and fullscreen while out of it) shows. A touch brings the stick's ring and the play buttons up at once; 3 s after the last touch they fade out over 0.3 s (an ease, not a blink; nothing changes faster than 3 Hz; no fade with reduced motion). A faded button still answers where it sits. Contextual buttons (the use button, which throws or drinks what the active hand holds; bomb; miracle; the body button) are hidden when they cannot act, no longer dimmed.
- **Size and place.** Every target is at least 48 CSS px, jump and the bead of light at least 64 px (the bead 72 px). The right thumb's arc round the bead, nothing in the stick's left 42 %, nothing on the minimap. The numbers live in `src/input/touch-layout.ts` (the one place), the reasons in [TOUCH.md](../architecture/input/TOUCH.md) §1.1.
- **Gate.** `?gallery=touch` draws the layout at 568 × 320, 640 × 360, 844 × 390 and 915 × 412, at rest and awake. Checked in the browser: the 568 × 320 frames (rest shows only the top bar; awake shows the arc clear of the minimap and the stick zone). Not captured: greyscale and the colour-blindness filters (no colour changed), the fade in motion, and the feel on a real phone.

### 14.12 The wind above the crown (build agent, 2026-11-26, issue #373; OWNER to confirm the look)

- **Meaning.** The wind is the open air over the crown: the place past the tree's shelter, where nothing holds you but what you stand on (`concept:` none new). Side: the world's (decoration, like the drifting motes of §7.3), not the player's light and not a projection. What the intention does to it: nothing; a practice can shield against it (the Lion's, not built).
- **The streaks** (`src/render/wind-view.ts`): thin boxes `MOTE_LENGTH` 0.55 × `MOTE_THICK` 0.035 × 0.035 blocks, laid along the wind, in **`cold.white`**, the ledger's white for particles and decoration (§7.6: "particles use `cold.white` and `cold.body` only"), unlit (`MeshBasicMaterial`, no scene light), 70 % opacity, no depth write, in the fog. No new token and no hex. They drift at 8 blocks/s along the wind's drawn direction, which swings to a new wind in about 0.3 s (an ease, not a snap).
- **Budget.** Their own pool, one `InstancedMesh`, one draw call: at most **48** motes alive and at most **3** born per frame, born in a box 18 × 10 × 18 blocks round the eye, only above the wind's floor; none while the eye is more than 5 blocks under it. The shared particle pools (§7.3, §12.7) are untouched.
- **Gentle.** Each mote lives 0.8 to 1.6 s (≥ 0.3 s, §7.3), grows in over 0.2 s and shrinks out over 0.3 s; it shrinks away between 2 blocks and 1 block from the eye (none is drawn closer than 1 block, and none is born closer than 2), and over its last half block above the wind's floor. Nothing blinks; nothing alternates at all, so the 3 Hz rule holds.
- **Measured** (WCAG luminance, from the token values). The background above the crown is the night (`ui.night`, the fog is fully night from 146 blocks over the base). `cold.white` on `ui.night` 16.8 : 1; the drawn mote (70 % `cold.white` over `ui.night`, about `#ABAEB9`) 8.5 : 1, L* 71 against 5: it reads in greyscale by value alone. Against the sky's stars (`bone.dim` points) the value is close: they are told apart by shape (a streak, not a point) and by motion. **Weak:** against the cloud layer (`mat.cloud.base`) the white is 1.19 : 1 and nearly vanishes; the cloud lies at the top of the route, so the wind is unseen exactly there. Against the day sky (`sky.day`, never the background at this height) it would be 1.4 to 1.7 : 1.
- **Gate.** Passes by data: palette token only, the budget and the clearance of the eye tested (`tests/wind.test.ts`: motes only above the floor, none drawn within 1 block of the eye, at most 48, at most 3 a frame, thin, `cold.white`). **Not done:** no capture in the browser in colour, greyscale or the three colour-blindness filters; no `?gallery` section; not seen at 20 blocks in the night fog or in a running climb. How the streaks read on the night sky and how the push feels are for the owner to confirm.

### 14.13 The mastery stone (art agent, 2026-11-27, issue #397; OWNER to confirm the look and the zero)

The Roots' mastery level, cut in Roman numerals on a limestone tablet in the way-down room's south wall ([MASTERY-STONE](../design/built/levels/roots/MASTERY-STONE.md)).

- **Meaning (`concept: war-of-art`).** The work you have done stays: each achievement is a stroke the Roots keep, and the stone says how far you have come before you go down. **Side:** the world, holding a mark of the player's light. **What the intention does to it:** a fixed point of the floor; a bad intention that breaks a block behind it takes the stone with it until the next run.
- **Material.** The same limestone slab as the wall panels and the page stone (`carveSlab`: `limestone.*`, `ink.bevel`), so every word the Roots carry is cut in one stone. A tablet rather than a texture on the wall: the walls of floor 0 are packed earth, which does not take a cut letter, and the numeral must read from 12.5 blocks.
- **The numeral.** Bold serif capitals, 176 px on a 256 px-per-block canvas (letters about 0.48 blocks high), tracked at 0.06 em, `ink.line` with a `limestone.hi` lip 3 px right and 4 px down at 0.55 (the panels' cut). Zero is `N` (*nulla*). No other word. **Amendment (owner, bug report, 2026-11-28): level 0 has no stone at all** (`masteryStoneShows`); no `N` is cut in a first game. The zero is withdrawn, not redrawn.
- **The numeral.** Bold serif capitals, 176 px on a 256 px-per-block canvas (letters about 0.48 blocks high), tracked at 0.06 em, `ink.line` with a `limestone.hi` lip 3 px right and 4 px down at 0.55 (the panels' cut). Zero is `N` (*nulla*) in the gallery only; in the game nothing is cut at level 0 (see Zero below). No other word.
- **Zero (owner, 2026-11-29, hotfix).** At mastery level 0 the stone is not cut: the wall of the way-down room stays bare. The `N` read as a stray letter on the player's first screen. The stone appears from level 1 (`masteryStoneShown`, `src/render/mastery-layout.ts`).
- **Gold.** Two `light.gold` diamonds with a `light.dusk` lower half (the page stone's diamond), radius 16 px, one each side of the numeral: the Roman interpunct. Gold here is the player's light earned, the panels' only accent; it carries no meaning on its own and fades in greyscale, where the ink still reads (ink on limestone 6.8 : 1, as the panels).
- **Size.** 1.5 blocks high; as wide as its numeral, 2 to 4.75 blocks in steps of 1/8 block, centred on column 6.5 at `y0 + 3.6`. The width table (`ADVANCE`) is set for Georgia Bold; a font that runs wider is shrunk to fit, never cut.
- **Gentle.** Unlit, baked, no animation, no glow.
- **Gate.** Tests: `tests/mastery-stone.test.ts` (the numerals, the size and place, the sight line from the spawn on the carved floor). Captured in the running game from the spawn at levels 0, 40, 88 and 100 (Chromium, 1366 × 768, device scale 2) and in `?gallery=book` (levels 0, 4, 9, 40, 88, 100). Not captured: greyscale, the three colour-blindness filters and the 20-block fog view; the tablet reuses the panels' measured ink and limestone, and its gold is decorative.

### 14.14 The Outer Void's biomes (art agent, Opus 5.5, 2026-11-27; OWNER to confirm the look)

- **Meaning.** Far from the tree the world is wider than any one pattern: a sea, a desert, mountains, a frozen land. Side: the world's (the vessel), never the player's light and never a projection. What the intention does to them: it digs them like the rest of the Void's soil.
- **Blocks.** One new block, **sand** (the row in §6.2), on an existing ramp (`mat.palestone`), so no new token. Everything else is a block the game had: ice (the water's ramp, as §6.2 rules: "water held still") for the north and the summits, stone for the high slopes and the northern rock, crate and living wood for the stilt village and its boat, flagstone and stone for its roofs, ashlar, flagstone, the brass frame (as a pillar) and star stone (as an altar) for the temple.
- **Reading by value** (greyscale captures, 2026-11-27): sand is the palest ground, ice the middle, stone and ashlar darker; the village's crate and living wood read mid-dark against the water, its flagstone roofs darker still. Brass is kept to the temple's four pillars and its finial, the only warm accents on the summit (brass is a bridge material, never emissive: it is not the player's gold).
- **Fog.** The Void's warm haze (`fog.warm`) is reused in every biome. A haze per biome (paler over the desert and the ice, bluer over the sea) is not made: owner to say whether it is wanted.
- **Gate.** Tests pass (`tests/outer-biomes.test.ts`, `tests/art-content.test.ts`); captures in colour and greyscale were taken in the browser with the dev server. **Not done:** the colour-blind filters and a `?gallery` section.

### 14.15 The Cartographer's silk and shells: names only, no icon change (build agent, 2026-11-30; OWNER to confirm)

- **What changed.** Only names: the Lectern's mind part (`critic.mind`) is now *The Lectern's silk* (*El hilo de seda del Atril*), the Cartographer's silk; Alarm's cracked shell is *Caparazón roto de Alarma* in Spanish. No icon, mesh, colour or token changed: the silk keeps the gated `critic.mind` icon of `src/content/part-icons.ts` (a quill trailing a long, winding ink line), and the three shells keep their generated fallback icons (`bestiaryPartIcon`), still owed to the gate as [PARTS](../design/built/projections/PARTS.md#icons) says.
- **Meaning test, owed.** (a) the silk stands for the thread that finds a way no map has drawn, (b) the projection's side, (d) the icon was drawn as a quill, not as silk: whether it reads as a silk thread with no text is for the owner, who chose this drop because it looks long, like a serpent. If not, a silk icon is an art agent's task. The shells have no shell icon of their own (fallback shapes by kind).

### 14.16 The seven paths (chakras): colours, glyphs and the map on the back wall (build agent, 2026-12-03, issue #362; OWNER to confirm the colours; the place and the progressive reveal are the owner's)

- **Meaning (`concept: chakras`).** The practice tree is seven chakras from the root to the crown. **Side:** the player's (what they become), so the colours are the warm path tokens, never a projection's.
- **Colours.** Five chakras reuse the path tokens they grew from: root `path.body`, sacral `path.emotion`, solar `path.will`, heart `path.mind`, crown `path.milagros`. Two new tokens (`src/content/palette/chakras.ts`): `chakra.throat` (base `#D0B0B8`, glow `#EBD3DA`, dark `#6B4E57`) and `chakra.brow` (base `#C0F880`, glow `#E0FFC0`, dark `#5C7A2E`). Measured with the art test's maths: the new bases keep ΔE ≥ 21 from every path base under the three colour-blindness simulations; from the reserved colours they keep about 16 (brow 15.8, throat 16.7). The traditional rainbow (red to violet) was not used: red is life and violet is close to the projections' side. Settled by the owner: the path colours (#362).
- **Glyphs.** Root ■, sacral ●, solar ▲, heart ◆, throat ⬡, third eye ◉, crown ⬟: every chakra keeps a shape, so colour is never the only cue.
- **The map.** A carved limestone slab (`carveSlab`, as the wall panels), 5.2 by 2.8 blocks, on the north wall of the Roots' start room: the wall behind the player at the start, in the free gap east of the page number (x0 + 7.4 to x0 + 12.6, y0 + 1.35 to y0 + 4.15; the north panel ends at x0 + 3.85 and the page stone at x0 + 6.92), `src/render/chakra-wall.ts`. One seated body in `limestone.dark`, an `ink.line` spine, crown at the top and root at the bottom. A path the player has opened is a disc in its base and dark tokens, with its glyph and name cut in `ink.line` with a `limestone.hi` lip, alternating left and right; a path not yet found is a faint `ink.line` ring at 35 % with no colour and no name. Unlit, baked, no glow, no animation.
- **When it shows (the owner's).** Progressive: bare wall before any path achievement; the first path achievement makes the map appear with that path; each further one reveals its path; with all seven the map is whole. It redraws when an achievement unlocks and when the language changes. The photo wall stays on the south wall.
- **Gate.** Tests: `tests/chakras.test.ts` (the marks' order, the mount east of the page stone and the north panel, the reveal), `tests/art-content.test.ts` (tokens). Captured in the running game from the spawn, turned round: bare, after one path, after all seven.

### 14.17 Irimi's speed streaks, aura and camera push (designer, Opus 5.5, 2026-12-05, issue #306; OWNER to confirm the look and the feel)

The numbers and where they live are in [DASH.md §4](../design/built/practices/DASH.md#4-feedback) (`src/game/dash-feel.ts`). The trail of §4 is unchanged.

- **Meaning (`concept:` none new; aikido's *irimi*, entering).** Stepping into the movement carries force: the air parts ahead of you (streaks), your own light pushes out round you and strikes what it meets (aura), and the world opens as you enter it (the view widens). **Sides:** the streaks are the world's air (decoration, as the wind of §14.12); the aura is the player's light (the body path, as the trail); the push is the view. **What the intention does to it:** nothing; it is the practice's feedback, not a target.
- **Streaks.** The wind's shape (§14.12): thin unlit boxes, `cold.white`, laid along the dash, in the shared light pool (`Particles.mote`, a box stretched along its direction; no new mesh, no new draw call). Forward only: on a side or back dash the eye does not run into the air it faces. Born at least 0.8 blocks off the line of the dash and 2 blocks ahead, so none crosses the reticle (≥ 9°, §7.3's 8° zone) or comes within 0.8 blocks of the eye. Life 0.3 s, the light floor of §7.3; they shorten as they fade, nothing blinks. Shape before colour: a line reads as speed, not as a shot (player shots are round, hostile ones cubes).
- **Aura.** Cubes of `path.body.glow` and `path.body.base` (the practice's own, the trail's tokens), 0.07, on a level ring round the body. Its radius is honest: 0.95 blocks, the body's half width plus the dash's reach plus a typical projection's half width, so the ring shows what the dash strikes. Every side gets a mote each frame (ten equal slices of the circle); the motes are pushed outwards (force going out, unlike the omen's motes, which gather in) and stay where they are born, so the ring is left to the sides and behind as the body runs. All between 10 % and 80 % of the body's height (the top 0.18 blocks under the eye, so the front of the ring shows in the lower view): never in front of the eye. Not gold (the light and repair only), not red (life), not yellow (a warning of a hurting attack): the aura hurts projections, not the player, as the black heart's aura (§10.6, #178).
- **Camera push.** A widening of the field of view only (no shake, no roll, §7.4): 8° on a forward dash, 4° on the others, one smooth pulse of 0.34 s (ease-out rise through the 0.18 s dash, ease-in-out settle over 0.16 s); for sustained airborne Irimi, hold the peak until travel ends, then settle over 0.16 s. One pulse per dash; ordinary dashes are 0.8 s apart, while fresh airborne wall contacts with Wall Jump can restore the cooldown sooner. A wider view reads as running into it; a side dash gets half, because the eye does not run into what it faces. The push never outlives the world: a pause, a death or a screen mid-dash returns the view to its own value at once (a held view behind a menu or the death card would read as a fault).
- **Reduced motion.** No motion setting exists in the game yet (§10.4 plans "Reduce motion"), so the system's `prefers-reduced-motion` is read: the push is off and the streaks drop from 3 a frame to 1. The aura stays: it is in the world, not on the view.
- **Budget.** At 60 fps a dash lays about 11 frames × (10 aura + 3 streaks) ≈ 143 motes over 0.18 s, on top of the trail's 12 a frame; the shared pool holds 600.
- **Gate.** Tests: `tests/irimi-feel.test.ts` (streaks only forward and off the reticle; the aura on every side, at its radius, under the eye; the push active through sustained travel and gone 0.16 s after it, never with reduced motion, and back at once on a pause, a death or a screen mid-dash). Palette tokens only. **Not captured:** no `?gallery` section exists for live particle effects, so no greyscale, colour-blind or 20-block fog frames; `cold.white` and the body path tokens are already measured (§14.12, §3).

### Game screens and the bomb glyph (owner, 2026-12-03, #484 and #304)

The Practices slate sets the measure for the pause menu, journal tabs and overlays. On first entry the room itself fills the frame. A compact wordmark, two actions and the build sit at the edge, with the globe and speaker in the opposite corner. Headings use Pixelify Sans, body text uses the system face, and a pale filled action and inset focus edge are legible against dark stone. The descent puts named offerings and the health preview beside the player's belongings. The [screen inventory](../design/built/feel/INTERFACE.md) records the hierarchy and the Sanctuary and dimension treatments.

The bomb HUD glyph is a 12 × 12 round bomb with a bent fuse and split shell. Its curved shoulders and tapered base keep it round at phone size. The same pixels serve the counter, touch action, Practices supplies and toll. Positive keeps the white shell, negative the charred shell and ember seam. A one-pixel `bone.faded` rim lifts the negative silhouette from the ink panel without changing its dark body. The phone counter uses two pixels per texel. The HUD samples on light paper and ink slate are in the bombs gallery.

## 15. Room dressing: wall fire lamps, moss and soot (issue #502, first pass)

- **Roots ceiling details (proposal):** two small clusters of exposed root bark in each of the starting hall and Sanctuary room. They are world matter (`concept: kabbalah`), shaded by room light, mounted on a solid ceiling tile and hidden if that tile is broken. Each room also has a short exposed root and a thin scatter of sediment at a side wall foot, with their own wall and floor supports. Supports are checked five times per second. They leave the book panels, doors and walking space clear. This is a first visual pass for review.

Decided by the art agent (Opus 5.5) under sotano-art §0, pending the owner's review of the captures. Built in `src/render/dressing-plan.ts` (the placement rules, pure) and `src/render/room-dressing.ts` (the meshes). Nothing here writes a block, collides, hurts or changes the generated world.

- **Side:** world / vessel for the bracket, the moss and the soot (found matter, never emissive). The flame and the light pool are the **player's** side: they light only once the room is cleared, which is the ledger's own rule for lamps (§5 and the F1 row, "one lamp per room, unlit until the room is cleared"). A room with no enemies starts cleared (`roomState.cleared` is `!r.enemies.length` at the room's start), so its lamp lights at once; a room with projections lights when its last wave is beaten.
- **Concept:** `kabbalah` (shattered vessels: a fire kept in a vessel, lit by the one who cleared the room).
- **Meaning test:** (a) a fire left on a wall by the passage that was cleared; (b) the player's light; (c) it breaks nothing and blocks nothing: its bracket stands above a standing head, and every door and doorway stays clear; (d) an amber flame on a stepped bracket and a pool of light on the wall and floor read with no text; the unlit bracket reads as a bracket; (e) no body, no wound, no gore.
- **Lamp model:** a 16-texel-per-block stepped bracket (`iron.dark`, `iron.base`, `iron.hi`) on the middle third of a wall, on the row above a standing head (`LAMP_ROW` = 3 of a 5-high room). Its flame is three emissive boxes (`light.ember`, `light.hot`, `light.core`); each face keeps its token and skips the shade.
- **Light pool:** two additive soft discs of `light.ember` (one on the wall face, one on the floor), built from concentric rings of the same token. No real-time scene light, no bloom. The pool fades in over about 0.7 s when the room is cleared (one ramp, no flash).
- **Motion:** the flame's size wobbles on sines of 0.9 Hz and slower (±6 % width, ±8 % height), the pool's opacity by ±5 %. No element changes faster than 3 Hz (`tests/room-dressing.test.ts`).
- **Soot:** a film `ink.ash` and a darker blot `ink.void` on the wall just above the lamp, topping out at `SOOT_TOP` (0.875 of a block above the lamp's row), so it stays under the ceiling's top row. A lamp is placed only in a room at least `LAMP_ROW + 2` tall, so its soot never reaches the top row. It is part of the bracket, not a separate decal. The film stands 0.01 of a block proud of the wall and the blot 0.016, stopping 0.02 under the film's top: in one plane they flickered at the top of the fixture (owner, 2026-12-06: no clipping anywhere; `tests/lamp-faces.test.ts`).
- **Dirt: removed** (owner, 2026-12-06). Stains along the wall-floor joins read as a cut skirting in the Roots and as odd things on the floor by the doors of floor 2; no join carries dirt now. Moss in damp corners stays, under the room light.
- **Panel clearance:** wall lamps reserve the actual wall mounts of the carved Roots layout, including the book slabs, photo board, page stone, chakra wall and visible mastery stone. The fixture and a reading margin must fit on clear wall. The same clearance applies to the Umbral lighting study.
- **Moss:** `mat.cavemoss.base` patch with `mat.cavemoss.dark` foot strips up the walls, in the **corners** of a **damp** room (a room that holds water, pits included). Since §15.3 a damp room has lamps too. The owner's 2026-12-04 rule on moss is respected: no foreground cubes, no orange moss; cave moss is the blue-green of §6.7.
- **Placement rules:** a lamp needs a wall it can hang on: solid wall behind the bracket's row and the two rows below, open floor in front, and no corner. One lamp at most per room; 70 % of dry rooms with a wall carry one (superseded by §15.3: one to four lamps in every room). The choice is a hash of the room's id, never a run stream, so no seed pin moves and `GEN_VERSION` stays as it is.
- **Contrast:** the flame and pool sit on the wall ramps and read as warm by the ember token (`light.ember` is the lamp-lit ramp of §5). The bracket and soot are measured against the dark walls of F1 and F2 by eye on the captures only; a ΔE pass is not done yet.
- **Owner to confirm:** (1) every lamp unlit until its room is cleared, on every floor (the ledger rule was written for F1); (2) "damp" means a room with water in it or in its pits; (3) the soot's strength on the lightest wall (`mat.stone.hi`, `limestone`).

### 15.1 Dynamic lights: the practices and the intentions (issue #502)

Built by a build agent for the lead's brief (issue #502), not yet through the sotano-art gate by a dedicated art agent: **OWNER to confirm the strength of each light and the look on the captures** (`.local/recordings/dynamic-lights/`).

- **Side:** the player's light. Only the practices (lying on the ground or on a pedestal) and the intentions in flight give light, as the ledger's rule says: warm light is earned, and a projection never throws it.
- **Sources and colours.** A practice lights in its own colour (`item.color`), radius 3 blocks, energy 0.55, breathing at 0.5 Hz (±15 %) and fading in as it pops. An intention lights in its shell colour (gold, or the colour of a tinted shell) when it is good; a bad one gives no light (owner, 2026-12-06: the negative is not a light source, and it saves frame time); radius 3.5 blocks; energy 0.9; it fades in over 0.4 s from its launch and out over its last second (a shot lives 6 s, a strand of a formation 3 s). A positive Dr. Launcher missile lights in `light.gold`, radius 4 blocks, energy 0.8, fading in over 0.35 s; a negative one gives none. A white bomb glows `light.hot` while its fuse burns (radius 2.5, energy 0.4), and its love explosion is a burst of light (`light.core`, the blast's radius + 2, energy 1, a smooth 0.15 s swell dying away by 1.1 s); a dark bomb and its blast give none.
- **How it reads.** The pool falls off to nothing at its radius, lights the faces turned toward it in full and the faces turned away at 35 % (the skirt), and is added late to the outgoing colour: `colour × energy × falloff × facing × (outgoing × 1.1 + 0.16)`. It grows with what the surface already shows, a floor keeps black from staying black, and the room light's darkening does not reach it. There are no shadows: a light near a wall reaches the next room only at the skirt's strength.
- **Friends' light** (owner, 2026-12-06: "friendly entities give light too. Slight, but they give some light"). The allies (faction `self`: escorts, the mended, the inverted), the presences and the peaceful creatures (neutral, tagged `presence` or `creature`) give a slight light in `light.core` (the same warm white as the ending's friends): radius 2.8 blocks, energy 0.3, from the middle of the body, and their whole body glows a little in it (every part's emissive at 0.12 of `light.core`; owner: "the allies give light with their whole body"), breathing at about 0.19 Hz between 0.85 and 1 of that energy. A projection never gives light, and neither does the Boundary (a wall) or a body that is dead, hidden or materialising. They are candidates of the same eight slots, so a practice or an intention near the eye takes the slot first. For the 13 neutral 01L beings in play the later #1281 material protects the pigment and facets of their skin, without changing this source (LIGHTING §5). Gated by **Practice light** (owner, 2026-12-06: the same switch is right). An ally's eyes stay near black (§14.6, confirmed): the ally is found by its own light. Code: `src/render/friendly-light.ts`, `Game.updateDynamicLights`; tests `tests/friendly-light.test.ts`.
- **Surfaces.** The world's blocks (the chunk material of every realm, below ground and in the sky) and the doors. Debris, projections, pickups and the hands are not lit by these lights.
- **Budget.** Eight slots in the shader. `selectLights` keeps the eight sources nearest the eye, weighted by energy over distance, from up to 512 candidates a frame, in preallocated arrays. The loop bound is the constant eight, so the number of lights changes without a shader recompile. A switched-off kind adds no candidates.
- **Options.** The Graphics page has two switches, **Practice light** (*Luz de las prácticas*) and **Intention light** (*Luz de las intenciones*), both on by default. They are saved with the field of view (`the-roots.settings`, sotano-persistence §2) and work the same on keyboard, pad and touch as the rest of the page (Enter, A or a tap). A switch plays the field of view's tick: rising when the light comes on, falling when it goes off.
- **Cost (measured, `scripts/dynamic-light-perf.mjs`, swiftshader, shared machine).** 16 interleaved segments of 40 frames per page (off, on, off, on…), the same room and about 24 intentions fired per segment: baseline, median frame 49.9 ms off and 50.0 ms on (+0.2 %), mean +2.7 %; with the Umbral study (now the room light of every floor), median 66.7 ms off and 66.7 ms on, mean +2.2 %. The timer steps by 16.7 ms, so the medians cannot show less than that; the means sit within the load's noise. CPU per frame: the candidates and selection cost 0.005 ms, and the selection of 200 candidates with its uniform arrays 0.03 ms. The shader's eight-slot loop is the only per-pixel cost and it is not separated here. Recordings: `.local/recordings/dynamic-lights/` (`perf-baseline`, `perf-umbral`).
- **Code.** `src/render/dynamic-lights.ts` (the candidates, `selectLights`, the shader patch that chains on a material as the room light does), `Intents.lightsInto` in `src/combat/intents.ts`, `Game.updateDynamicLights` in `src/game/game.ts`, the switches in `src/game/settings.ts` and `src/game/hud.ts`. Tests: `tests/dynamic-lights.test.ts`, `tests/settings.test.ts`.

### 15.2 Room light, corners, panels (owner, 2026-12-06)

The full record, with numbers and code, is [LIGHTING.md](LIGHTING.md) (§3, §6, §7, §9). In short: the Umbral study's shade (since §15.3 the room light of every floor) goes from 0.18 to **0.15**; a face in a room takes its light from a **bent normal** (its own normal plus every room surface within 1.6 blocks) and a **soft shade** that replaces the mesher's per-face shade, so corners and joins no longer cut and cubes take the flames' light by the same rule as the walls; the **doorway arch glow is removed**; the tutorial panels are **warm holograms** projected onto the wall from a seed of light held by a root, with a rim of light, scan lines, a slow sweep and a halo (cold stays the projections').

### 15.3 The room light on every floor (owner, 2026-12-06)

Owner: "extend it to every floor now". The Umbral study becomes the light of every room of every floor (`src/render/room-light.ts`, record in [LIGHTING.md](LIGHTING.md) §3–§4): darkness below the surface, torches as the main light, a mood per zone (ambient 0.098 in the Roots down to 0.06 in zone 4, after the owner asked twice the same day for more darkness, the second time a quarter less; the fire token and the reach change with depth, always warm). **Every room has lamps**, damp rooms included: one per 45 floor tiles, one to four, at least 6 blocks apart. **A fire burns at half (`TORCH_LOW` 0.5) while its room holds projections and rises to full over 0.7 s when it is cleared**: the room stays readable for a fight and the full light is still earned. This replaces §15's "dark until cleared" for the room light; `?lighting=classic` keeps the old behaviour. Graphics option **Torch light** / *Luz de las antorchas*. Owner to confirm: the half light in held rooms; the moods per zone.

### 15.4 The photo wall and the map take the tutorial panels' look (owner, 2026-12-08, issue #601)

Owner: the photo panel and the chakra panel use "the same projected presentation as the tutorial panels", with their content and interactions kept and both legible. Built on the one sheet builder of the tutorial panels (`holoSheet` in `src/render/panel-holo.ts`, LIGHTING §6): the same material, halo, emitter root and seed, beam and rim on the slab's 16 px border, each with its own flicker phase. The carved canvases are unchanged. The light is warm, as §15.2 requires: the map and the photo wall give no cold light. Measured by eye in the running game at a desktop size: the map's labels read clearly; the prints are recognisable but dimmer than on the old slab. The sheet is not measured with a contrast meter. Test: `tests/holo-sheets.test.ts`. The page stone and the mastery stone keep the plain slab (not in this issue).

### 15.5 The great worm's calm is its own colour (build agent, 2026-12-11, issue #648; owner ruling: no bar)

Owner: the calm shows as a colour progression on the worm itself, from its cold colour to gold as it is calmed; no bar. Built on the joints between its plates (`WormView`, one shared material), the part of the body that already turned gold when tame, and on the head's top face (with its lip's), the face the rider stands on and looks at while casting down: the recorded check showed the joints alone out of the rider's view, a full screen of copper, so the head's top carries the colour where the player looks. their colour is a straight blend, by the calm over its total, of two palette tokens, `cold.body` `#B9C6E6` at no calm (the cold of a projection's bar, §14.10) to `light.gold` `#F2C14E` when tame (the gold of alliance, the same as `#boss.alliance`, and `TAME_JOINT_TOKEN`). They show it for 4 s after each counted hit from above, then go back to their own `mat.ashlar.dark` and `copper.hi`; a tame worm's joints stay gold, and its head's top goes back to copper after the tame moment. The plates and the head's flanks keep their colours, so the worm's identity is unchanged when it is not being calmed. OWNER to confirm the head's top as the second place. Owner ruling (#648): each swallowed blast adds 100 to the red channel of the whole head (`blastRedden`, clamped at 255, green and blue kept), over its copper or the calm colour. Owner ruling (#648): the head's base is a darker copper so each blast reads, new tokens `darkcopper.hi` `#37251A` (top), `darkcopper.base` `#2C1D14` (flanks), `darkcopper.dark` `#21160F` (belly), red at most 55 so two blasts stay under the cap: after one blast `#9B251A` / `#901D14` / `#85160F`, after two `#FF251A` / `#F41D14` / `#E9160F`. The calm colour, light on the dark top, reads more strongly than on the old copper. The boss slot (`#boss`, top centre) carries text only for the worm, with no bar (`Hud.bossBar`'s `bare` option): *Worm · it obeys you* while the rider steers a tame worm, and *Worm · blasts swallowed n/3*, the separate blast count, once a wild worm has swallowed one; a real room boss keeps priority. The code is `src/game/worm-feedback.ts` (`calmColour`, `wormCalmShade`, `wormSlot`), tested in `tests/worm-feedback.test.ts`.

### 15.6 Worn blocks, floor frames and carved rooms (owner, 2026-12-31, issue #1433)

Owner: go ahead with every idea of the scenery study, without windows. Variants are painted from the finished base tile of each material, stone by stone, so they keep its ramp and its 16-texel grid. Growth uses `mat.cavemoss` and `mat.moss`, the `mat.stone` ramp on dark stone and the water ramp on ice, and stays at edges, wall feet and water: spread over a whole wall it read as wallpaper. The plain door frame is recoloured from the ramp of each floor's stone; brass and obsidian stay. Arches, corner posts and pillar heads are cut on the texel grid with the blocks' own tiles, only in the rooms a floor lists. Rules and budget: [AMBIENCES](../design/built/levels/rooms/AMBIENCES.md#worn-blocks-frames-and-carved-rooms).

### 15.7 Decorated tree and castles (owner approved, 2026-12-31, issue #1439)

Owner's brief (2026-12-31): shades, decoration, irregularity and a design pass on everything, above all decoration. Details use flat palette tones from swatch tiles, or the block's own tile when they are part of the building (cornices, corner stones, arches, ribs). Verdigris is the accent of the desert, snow and ice of the north, slate and ivy of the mountain, bunting and rope of the harbour. Ivy climbs the tree in broad ribbons instead of an even scatter, so that the trunk has a large shape as well as small detail. Gold, red and emissive tones are not used. Rules and cost: [Outer landmarks](../design/built/levels/OUTER-LANDMARKS.md#decorated-castles-1439).

### 15.8 Castle interiors (issue #1444, awaiting the owner's review)

Owner's brief (2026-12-31): decoration outside and inside. Furnishings are built from flat boxes in palette tones, with stepped motifs that keep the pixel look. Each place keeps one family: teal, plum, copper and verdigris in the desert; obsidian violet, water blues and tin in the ice; slate, moss and dark wood in the mountain; rust, teal and pale wood in the harbour. Candles are not lit and nothing emits light. Rules and cost: [Outer landmarks](../design/built/levels/OUTER-LANDMARKS.md#castle-interiors-1444).

## Practice icon grids (#1175 — owner-approved catalogue)

Every active practice uses native 48 × 48 square pixel art, with "." for transparent
pixels. Never upscale the old 12 × 12 artwork as a substitute for redrawing.
The 108 exact approved sprites are recorded in `practice-icons-48.json`; changing
or adding a practice icon requires owner approval and updating its raster checksum.
The authored practice palettes supersede §10.1's old four-colour/token restriction
for these icons only. Preserve the rest of the world palette, UI glyphs, medals,
body parts, meals and potion art. Retired/saved-game practice art can remain 12 × 12.

The on-screen footprint stays unchanged. Detailed sprites use four transparent
source pixels of padding, no generated outline or bevel, and a shared 56 × 56
canvas/PNG cache across HUD scales. Nearest filtering and no mipmaps remain for
world sprites. The book and editor use the same icon data; regenerate both
language atlases with nearest icon resampling on actual pause-card captures.
