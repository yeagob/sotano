# Sky art: Totality, the Earth and the Sun

Up: [Sky art rulings](README.md)

Captures: `?gallery=sky-totality` (four frames: the Earth from the void, the solar approach, the high corona, and the Sun's entrance from its last checkpoint). Code: `src/sky/render/earth.ts`, `src/sky/render/sun.ts`, the platforms and the Sun's volume in `src/sky/totality/chain.ts`, the strata's colour in `src/sky/atmosphere.ts`. Every colour is a palette token: the sky's stratum tokens in `sky-totality` (`sky.strata.*`), the Earth's in the same part (`sky.earth.*`), the matter's in `sky-blocks`.

## 1. The meaning

The Earth is the world seen from outside: what the player left, small and whole. The platforms are the matter of the climb (leaf, resin, stone, meteor glass, solar glass). The Sun is the one light the player's light comes from, and the last jump of the climb enters it (owner, 2026-11-05; the ending in the Sun is Unity, built, owner 2026-11-30). The side of each is the world's and the sky's air (the README's shared rulings §1); nothing here is a projection, a cold colour or a harm colour.

## 2. The platforms: the strata's matter

| Stratum | Platform matter (sky material) | Size |
|---|---|---|
| Lower (221–420) | petrified leaf (`skyleaf`), starlight resin (`starresin`), boundary stone (`palestone`) | 3 × 3, then 2 × 2 |
| Mid (420–700) | meteor glass (`meteorglass`), starlight resin | 2 × 2 |
| Upper (700–980) | solar glass (`solarglass`) | 2 × 2, then 1 × 1 near the summit |

A checkpoint (every sixth platform) is 3 × 3 whatever its stratum. Each platform is two layers of its material under the walking cell, unlit like every block. Shown in the captures of `?gallery=sky-blocks` (the materials) and, in place, in the Totality frame (the last checkpoint and the Sun's volume).

## 3. The entrance: no gate

- The plan places no wall and no floor of sun seal. The sun seal (`tier` and `hp` infinite, the README's rule §6) stays a material, unused by the climb; nothing in the climb is sealed.
- The Sun's volume is a sphere of radius 30 blocks (`SUN_RADIUS` in `chain.ts`, 60 across), centred at the last checkpoint's height, its near surface 4 blocks past the checkpoint's far edge: the last jump reaches it. Entering it is not drawn: it calls the entrance (`threshold.ts`), which is accepted with the five guardians and refused without them. The ending is Unity: the rise from the last checkpoint ([ILLUMINATION](../../design/built/levels/totality/ILLUMINATION.md)).
- A low hum comes from the Sun while the player is near its surface (`totality.hum`). No refusal and no push exist.

## 4. The Earth

- A sphere of `sky.earth.sea` (`#2F6F8F`) of radius 140 blocks (`EARTH_RADIUS` in `earth.ts`, 280 across), hanging 300 below the eye (`EARTH_DROP`), seen only from the middle of Totality (eye height 380–720).
- A faint rim of `sky.earth.rim` (`#9FD8F2`) round its limb, at 35 % opacity, the thin air of the world's edge. The rim is a sphere of radius 145.6 (1.04 × 140); its far side is drawn first (renderOrder -2) and the sea sphere after it (renderOrder -1, opaque), so only the 5.6-block limb shows.
- Never fogged: the Earth is a body in the air, not a block; it is not lit (one shading model).
- ΔE from `light.gold`, `life.heart`, `attack.red.base` and `attack.warn.base` holds (enforced by `tests/sky-materials.test.ts`).
- **Far drawing (amendment, W4-C, 2026-11-05; Opus art gate passed, §6).** Past 150 blocks from the eye the Earth is drawn on its line at 150 blocks, scaled by 150 / d (`placeFar`, `src/sky/render/far.ts`): its angular size is kept and the camera's far plane never clips it. Its depth is never written and blocks draw over it (a backdrop).

## 5. The Sun

**Amendment (owner, 2026-11-30): a Sun of fire.** The owner asked for "a more beautiful, radiant, bright Sun that lights its surroundings and feels like fire". The ruling of 2026-11-06 (the entrance stays a flat field, §6) is superseded for the Sun's look only. The old pale disc is kept below as superseded; the fade, placement and far rules below still hold.

- **The fire ramp** (palette part `sky-totality`, `SUN_FIRE` in `sun.ts`), hottest first. ΔE76, normal / deuteranopia:

  | Token | Hex | L* (n / deutan) | to `light.gold` | to `attack.red.base` | to `life.heart` |
  |---|---|---|---|---|---|
  | `sky.sun.core` | `#FFFFFF` | 100 / 100 | 65.6 / 64.5 | 94.3 / 67.1 | 81.2 / 55.5 |
  | `sky.sun.body` | `#FFE48F` | 91.1 / 92.1 | 22.0 / 19.9 | 78.3 / 33.5 | 74.8 / 38.4 |
  | `sky.sun.flame` | `#FF8A1F` | 69.1 / 72.7 | 35.0 / 12.8 | 39.1 / 21.3 | 50.6 / 41.2 |
  | `sky.sun.ember` | `#E0641E` | 57.1 / 61.0 | 45.7 / 21.2 | 24.8 / 7.2 | 34.9 / 28.1 |

  All four are also ≥ 20 from `light.core`, `light.ember`, `attack.red.dim` and `attack.warn.base` (normal vision). **Limits:** `sky.sun.body` is 8.3 from `light.hot` and `sky.sun.ember` 20.1 from `light.dusk`: the fire is kin to the player's light, which comes from this Sun. Under deuteranopia the flame and ember fall near the gold and the attack red; the Sun is told by its place, its size and its value steps (L* 100 → 92 → 73 → 61 in deutan), never by hue, and it never appears as a blow or a mark.
- **The disc**, radius 30 blocks (the Sun's volume's radius, `SUN_RADIUS`), opaque `sky.sun.flame`.
- **The face**, a plane that always faces the eye, scaled to the disc's apparent limb (`r·d/√(d²−r²)` on the plane through the centre), so its steps sit on the disc at any distance: `sky.sun.body` to 0.84 of the limb and the white-hot `sky.sun.core` to 0.56, leaving the flame's orange as a ring at the limb (stepped, no gradient). Hidden inside the Sun.
- **Former flame tongues (superseded by the living corona below)**: two crowns of 12 licks (`SUN_TONGUES`) rising from behind the limb, additive: the ember's long and wide (0.5–0.95 of the limb, opacity 0.5) behind, the flame's shorter (0.32–0.62, opacity 0.7) on top, offset half a step. Each stretches ±24 % and thins on its own breath (2.2 to 5.1 s); the crowns turn once in 140 s. Near the Sun they keep 55 % of their strength as the halo fades, so the fire stays round the disc.
- **Bloom**: two additive discs behind the disc on the face, `sky.sun.body` to 1.45 of the limb (0.38) and `sky.sun.flame` to 2.1 (0.26), breathing ±5 % on 3.1 s and 4.2 s; they fade with the corona.
- **The corona lights the air**: three additive shells (`CORONA_SHELLS`), radius 90 `sky.sun.ember` at 0.12, 60 `sky.sun.flame` at 0.16, 40 `sky.sun.body` at 0.22, each breathing ±2.5 % in size (3.8 to 6.4 s). Draw order, back to front: shells, blooms, ember tongues, flame tongues, disc, body, core.
- **Motion**: the Sun begins as a distant point as the player rises above eye altitude 620. Its artwork scales smoothly from 2% at 620 to its former full size at 760; the disc, face, licks and glows fade in together from 620 to 636. On descent the same curve reverses. The fixed anchor, distance scaling, original corona fade and final entrance are not changed. At a fixed eye the glows breathe slowly and the fire moves along its curves without pulsing across the face (`SUN_PERIODS` and `SOLAR_PLASMA`, enforced by the Sun tests). No allocation per frame.

**Living corona (visual follow-up).** The Sun is a fixed point of the world and the light's origin, not a projection or a hazard. Intention does not change it. While the underlying disc/reveal stay unchanged, the rim now hosts 20 individually seeded, tapered Bézier fire streams. Six larger folded arcs begin and return at the limb; warm plasma flows along them rather than blinking in and out. Three smooth altitude curves bring in rolling limbs, high prominences, and convection over the opaque face and its immediate edge. The old stepped bloom recedes near the top so that flames remain warm and the climbing blocks don't lose contrast. They reverse on descent without changing the camera or jump. The curve walls keep the initial point clear; prominence reach also recedes as you close in so it does not fill the last jump's view. Every colour uses the same solar fire family; convection is a soft tint, not extra screen illumination.

The corona is one indexed 624-triangle batch and convection is one small face pass, both depth-tested against the level, with no depth writes, textures, raymarching, or allocations each frame. A clamped live presentation delta drives the flow. Paused and still backdrop draws do not advance it; the system's reduced-motion preference freezes time and softens the arcs and face detail. The solar volume, the five guardians, their platforms and the entrance to Unity are unchanged.

*Before 2026-11-30 (superseded):*

- A disc of `sky.strata.corona` (`#DCC497`), radius 30 blocks (the Sun's volume's radius, `SUN_RADIUS`), drawn at full opacity.
- A corona of the same token as three additive shells (`CORONA_SHELLS` in `sun.ts`): outer radius 90 at 0.10 opacity, 60 at 0.14, 40 at 0.16, so it falls off outward in three soft steps (stepped, as the guide asks: no smooth gradients). The shells are drawn first (renderOrder -2) and the disc after (renderOrder -1), so the additive light never brightens the disc.
- **Fade with distance.** The corona's strength is `coronaFade` of the eye's distance from the Sun's centre: 0 at the disc's edge (30 blocks), full from 180 blocks (`CORONA_FULL_AT`), smoothstep between. Inside the outer shell the corona is a gentle wash, not a full-screen one.
- **Amendment (W4-C, 2026-11-05; Opus art gate passed, §6).** The Sun stands at the Sun's volume, the sphere the last jump enters (`plan.sun`, centred at the last checkpoint's height), not 260 above the eye. Within 150 blocks it is drawn at its true size, so the jump visibly enters it. Past 150 it is drawn on its line at 150, scaled by 150 / d (the far rule of §4). It is a backdrop: its depth is never written and blocks draw over it.
- Shown from the solar approach upward; the sudden start at eye height 640 was later replaced with the reveal above.
- Never a `light.*` token (README §7): the Sun's warmth is the stated, provisional exception to pillar 2; it washes the sky only and never lights a block.
- The corona keeps ΔE 36.9 from `light.gold` (README §4), so a gold mark still reads near it.

## 6. Open, for the art pass and the owner

- **The Earth has continents (owner, 2026-11-06): decided, not built.** The Earth is still one sea colour and a rim, no land or cloud. The art pass adds the land in its own `sky.earth.*` tokens (ΔE from `light.gold`, `life.heart`, `attack.red.base` and `attack.warn.base` kept), stepped like the corona, never fogged or lit, and passes the gate before it ships.
- The strata's decoration (drifting leaf clusters, meteor fragments, embers) is not yet placed: the plan holds the platforms and the Sun's volume only. The art pass adds it with the headroom rule (no fragment within 15 blocks above a takeoff or arc).
- The checkpoint's soft beacon is not drawn yet.
- **Art gate passed for the far view (Opus art reviewer, 2026-11-05, on `ec2d966`; covers the §4 and §5 amendments).** `?gallery=sky-totality` in colour and grey: the Earth's body covers the rim's centre and only the limb shows; the Sun's disc is flat and unbrightened, with the corona as three falling steps round it; both read in greyscale. The entrance frame is left to the owner (below). CVD captures and the 20-block fog frames are deferred (owner: not needed for these floors yet).
- Captures: the frames of `?gallery=sky-totality` are the gate for this page; they are attached when the browser run is done (see the change's report).
- ~~**The Sun's entrance stays a flat field (owner, 2026-11-06).**~~ **Superseded for the Sun's look (owner, 2026-11-30): the Sun is fire (§5 amendment).** From the last checkpoint the entrance now shows the fire's face (core, body, orange limb) and its tongues round the edge.
- **Not captured yet (2026-11-30):** `?gallery=sky-totality` for the Sun of fire, in colour, greyscale and the three CVD filters; the owner rules on the look.
- Ruled by the owner (2026-11-06): the Earth's continents and the flat entrance, above. The rest is not ruled yet. The Spanish of the place names is a translation for the owner to review. The Sun's disc is drawn at the Sun's volume in the game (`sun.ts`, W4-C; §5 amendment): the owner ruled that it does not (2026-11-06).
