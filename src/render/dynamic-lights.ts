import * as THREE from 'three';

// Dynamic lights (docs/art/DECISIONS.md §15.1): the practices on the ground and the intentions in flight give off a soft
// light that the world's blocks, doors and the other unlit cubes read in their own shader. No three.js scene light
// reaches these materials (they are unlit), so the light is a fixed pool of uniform slots: LIGHT_SLOTS of them, the
// loop bound is the constant, and the counts change without a shader recompile.
//
// Three rules keep it cheap and honest:
//   1. The candidates of a frame go into flat typed arrays that are reused every frame (no allocation per frame).
//   2. `selectLights` keeps the LIGHT_SLOTS that matter most to the eye (energy over distance) and zeroes the rest.
//   3. The term is added late, to the outgoing colour, so the umbral study's darkening of the room does not reach it,
//      and a dark room still gets a little light (the skirt).

/** Light slots in the shader: the eight strongest candidates reach it, the others are never drawn. */
export const LIGHT_SLOTS = 8;
/** Candidates a frame may offer. The game's sources (intentions cap 200, practices, missiles) fit in it. */
export const CANDIDATE_CAP = 512;

/** Candidate sources of one frame, in flat typed arrays. `add` refuses a source with no energy or past the cap. */
export class LightCandidates {
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly z: Float32Array;
  readonly radius: Float32Array;
  readonly r: Float32Array;
  readonly g: Float32Array;
  readonly b: Float32Array;
  readonly energy: Float32Array;
  count = 0;

  constructor(readonly cap = CANDIDATE_CAP) {
    this.x = new Float32Array(cap); this.y = new Float32Array(cap); this.z = new Float32Array(cap);
    this.radius = new Float32Array(cap);
    this.r = new Float32Array(cap); this.g = new Float32Array(cap); this.b = new Float32Array(cap);
    this.energy = new Float32Array(cap);
  }

  clear() { this.count = 0; }

  /** A light at (x, y, z) reaching `radius` blocks, in a sRGB hex colour (a palette token), with `energy` in 0..1. */
  add(x: number, y: number, z: number, radius: number, colour: number, energy: number): boolean {
    if (this.count >= this.cap || !(energy > 0) || !(radius > 0)) return false;
    const i = this.count++;
    this.x[i] = x; this.y[i] = y; this.z[i] = z; this.radius[i] = radius;
    colourScratch.setHex(colour);
    this.r[i] = colourScratch.r; this.g[i] = colourScratch.g; this.b[i] = colourScratch.b;
    this.energy[i] = energy;
    return true;
  }
}
const colourScratch = new THREE.Color();

/** The slots the shader reads: `pos` holds x, y, z and the radius; `col` holds the linear r, g, b and the energy. */
export interface LightSlots { readonly pos: Float32Array; readonly col: Float32Array }

export function createLightSlots(): LightSlots {
  return { pos: new Float32Array(LIGHT_SLOTS * 4), col: new Float32Array(LIGHT_SLOTS * 4) };
}

// The selection's scratch, kept at module level so a frame allocates nothing.
const topIndex = new Int32Array(LIGHT_SLOTS);
const topScore = new Float64Array(LIGHT_SLOTS);

/**
 * Chooses the `max` candidates that matter most to an eye at (ex, ey, ez) and writes them into `slots`, the rest of the
 * slots get energy 0. A candidate's score is its energy over (1 + squared distance), so the nearest and the strongest
 * come first, and ties keep the order they were added in. Returns how many slots carry a light. `scale` multiplies every
 * candidate's energy (the brightness's emission, brightness.ts): at 0 no light is chosen at all.
 */
export function selectLights(c: LightCandidates, ex: number, ey: number, ez: number, slots: LightSlots, max = LIGHT_SLOTS, scale = 1): number {
  const limit = Math.min(LIGHT_SLOTS, Math.max(0, Math.floor(max)));
  let n = 0;
  for (let i = 0; i < c.count && limit > 0; i++) {
    const e = c.energy[i]! * scale;
    if (!(e > 0)) continue;
    const dx = c.x[i]! - ex, dy = c.y[i]! - ey, dz = c.z[i]! - ez;
    const s = e / (1 + dx * dx + dy * dy + dz * dz);
    if (n === limit) {
      if (s <= topScore[n - 1]!) continue;
      n--;
    }
    let j = n;
    while (j > 0 && topScore[j - 1]! < s) { topScore[j] = topScore[j - 1]!; topIndex[j] = topIndex[j - 1]!; j--; }
    topScore[j] = s; topIndex[j] = i;
    n++;
  }
  const { pos, col } = slots;
  for (let k = 0; k < n; k++) {
    const i = topIndex[k]!;
    pos[k * 4] = c.x[i]!; pos[k * 4 + 1] = c.y[i]!; pos[k * 4 + 2] = c.z[i]!; pos[k * 4 + 3] = c.radius[i]!;
    col[k * 4] = c.r[i]!; col[k * 4 + 1] = c.g[i]!; col[k * 4 + 2] = c.b[i]!; col[k * 4 + 3] = c.energy[i]! * scale;
  }
  for (let k = n; k < LIGHT_SLOTS; k++) {
    for (let q = 0; q < 4; q++) { pos[k * 4 + q] = 0; col[k * 4 + q] = 0; }
  }
  return n;
}

const SHADER_TAG = '/dynamic-lights-1';

/**
 * A white bomb is a light while its fuse burns, and its love explosion is a burst of light (owner, 2026-12-06: "the
 * positive bomb is a light source; in fact it is an explosion of light"). A dark bomb and its blast give none. The burst
 * rises over `BURST_RISE` seconds (one smooth swell, not a flash) and dies away by `BURST_LIFE`.
 */
export const BOMB_LIGHT_RADIUS = 2.5;
export const BOMB_LIGHT_ENERGY = 0.4;
export const BURST_RISE = 0.15;
export const BURST_LIFE = 1.1;
export const BURST_ENERGY = 1;
/** The burst's reach beyond the blast's own radius, in blocks. */
export const BURST_SPILL = 2;

/** The burst's strength at `t` seconds after the explosion: 0 → 1 over the rise (smooth), then down to 0 by its life. */
export function burstEnvelope(t: number): number {
  if (!(t >= 0) || t >= BURST_LIFE) return 0;
  if (t < BURST_RISE) { const k = t / BURST_RISE; return k * k * (3 - 2 * k); }
  const k = 1 - (t - BURST_RISE) / (BURST_LIFE - BURST_RISE);
  return k * k;
}

/**
 * The light term, added to the outgoing colour just before the opaque step (after the colour, the AO and the
 * umbral study, so it is not darkened). Falloff t² from the centre to the radius; a face toward the light takes the
 * full term, a face away takes 35 % of it (the skirt, so a corner never cuts hard and a dark room is still lit).
 * `outgoingLight * k + skirt` keeps the light in proportion to what the surface already shows, plus a floor for black.
 */
const FRAGMENT_TERM = `
    {
      vec3 dynamicNormal = normalize(cross(dFdx(vDynamicWorld), dFdy(vDynamicWorld)));
      for (int i = 0; i < ${LIGHT_SLOTS}; i++) {
        vec4 light = dynamicLightCol[i];
        if (light.a <= 0.0) continue;
        vec4 spot = dynamicLightPos[i];
        vec3 ray = spot.xyz - vDynamicWorld;
        float d2 = dot(ray, ray);
        float reach = spot.w * spot.w;
        if (d2 >= reach) continue;
        float t = 1.0 - d2 / reach;
        float facing = 0.35 + 0.65 * max(0.0, dot(dynamicNormal, ray * inversesqrt(max(d2, 1e-4))));
        outgoingLight += light.rgb * (light.a * t * t * facing) * (outgoingLight * 1.1 + 0.16);
      }
    }
`;

/**
 * Chains the light term onto a material the way the umbral study does: the previous onBeforeCompile and cache key stay,
 * and only this patch's strings are added. Safe in either order with another patch that edits the same shader.
 */
export class DynamicLights {
  readonly slots = createLightSlots();
  readonly candidates = new LightCandidates();

  /**
   * Chooses the strongest candidates for the eye and fills the slots; the candidates are emptied for the next frame.
   * `scale` is the brightness's emission of the sources (brightness.ts): 1 by default, 0 once the lights have switched off.
   */
  pick(ex: number, ey: number, ez: number, scale = 1): number {
    const n = selectLights(this.candidates, ex, ey, ez, this.slots, LIGHT_SLOTS, scale);
    this.candidates.clear();
    return n;
  }

  attach(material: THREE.Material) {
    const previous = material.onBeforeCompile.bind(material);
    const priorKey = material.customProgramCacheKey();
    material.customProgramCacheKey = () => priorKey + SHADER_TAG;
    material.onBeforeCompile = (shader, renderer) => {
      previous(shader, renderer);
      const beginVertex = '#include <begin_vertex>';
      const opaque = '#include <opaque_fragment>';
      if (!shader.vertexShader.includes(beginVertex) || !shader.fragmentShader.includes(opaque)) return;
      shader.uniforms.dynamicLightPos = { value: this.slots.pos };
      shader.uniforms.dynamicLightCol = { value: this.slots.col };
      shader.vertexShader = 'varying vec3 vDynamicWorld;\n' + shader.vertexShader.replace(beginVertex,
        beginVertex + '\n vec4 dynW = vec4(transformed, 1.0);\n #ifdef USE_INSTANCING\n dynW = instanceMatrix * dynW;\n #endif\n vDynamicWorld = (modelMatrix * dynW).xyz;');
      shader.fragmentShader = `
        varying vec3 vDynamicWorld;
        uniform vec4 dynamicLightPos[${LIGHT_SLOTS}];
        uniform vec4 dynamicLightCol[${LIGHT_SLOTS}];
      ` + shader.fragmentShader.replace(opaque, FRAGMENT_TERM + opaque);
    };
  }
}
