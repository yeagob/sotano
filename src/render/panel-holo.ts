// The tutorial panels as light (owner, 2026-12-06): an elegant hologram projected onto the wall, where the natural and
// the made meet. A root grown out of the wall holds a seed of light; the seed throws the page up onto the stone as a
// warm, slightly translucent sheet, edged by a soft line of light that lights the page from its rim, with fine scan
// lines and a slow sweep. Warm, never cold: cold belongs to the projections (art guide §2), light and gold to the
// player. No scene light: emissive texels, an additive halo and a beam (art ledger: unlit and baked). docs/art/LIGHTING.md.

import * as THREE from 'three';
import { pal } from '../content/palette';
import { prefersReducedMotion } from '../game/settings';
import { Batch, solidMaterial } from './room-dressing';

/** The sheet's border on the canvas, in pixels (the slab's border, PANELS §1): the light line runs on its inner edge. */
export const HOLO_EDGE = 16;
/** How bright the sheet is where the rim's light does not reach (its centre). */
export const HOLO_FACE = 0.6;
/** How much the rim adds at the sheet's edge; it falls off inward over `HOLO_REACH` pixels. */
export const HOLO_RIM = 0.3;
export const HOLO_REACH = 90;
/**
 * The sheet's opacity follows its own light, as a projection does: the pale page is a dense field of light
 * (`HOLO_ALPHA`), the ink is where no light falls and the wall shows through (`HOLO_INK_ALPHA`), darker than the field.
 */
export const HOLO_ALPHA = 0.8;
export const HOLO_INK_ALPHA = 0.5;
/** Scan lines: their period on the canvas (pixels) and depth. The sweep: one slow band down the sheet per period (s). */
export const SCAN_PERIOD = 6;
export const SCAN_DEPTH = 0.05;
export const SWEEP_PERIOD = 7;
/**
 * The sheet's small life (owner, 2026-12-06: "it should flicker a little now and then, with a little noise, maybe a faint
 * line; very soft and subtle"). Once per `FLICKER_PERIOD` seconds, at a moment hashed from the cycle and the sheet, the
 * sheet dips once by `FLICKER_DEPTH` over `FLICKER_LENGTH` seconds (one smooth hump, never a flash) while a faint line
 * crosses it at a hashed height and nudges the canvas `FLICKER_SHIFT` pixels sideways. A fine grain of `GRAIN_DEPTH`
 * changes `GRAIN_RATE` times a second. Under reduced motion all of it stands still.
 */
export const FLICKER_PERIOD = 9;
export const FLICKER_LENGTH = 0.35;
export const FLICKER_DEPTH = 0.12;
export const FLICKER_SHIFT = 3;
export const FLICKER_LINE = 0.12;
export const GRAIN_DEPTH = 0.03;
export const GRAIN_RATE = 2;

/**
 * The flicker's envelope at time `t` (s) for a sheet of phase `phase` (0–1): 0 most of the time, one smooth hump up to 1
 * lasting `FLICKER_LENGTH` once per cycle. Pure, the same curve as the shader (its hash included), so the test reads it.
 */
export function holoFlicker(t: number, phase: number): number {
  const u = t / FLICKER_PERIOD + phase;
  const cycle = Math.floor(u);
  const at = 2 + (FLICKER_PERIOD - 2 - FLICKER_LENGTH - 0.5) * hash1(cycle);
  const local = (u - cycle) * FLICKER_PERIOD - at;
  return local > 0 && local < FLICKER_LENGTH ? Math.sin(Math.PI * local / FLICKER_LENGTH) : 0;
}

/** The shader's hash, fract(sin(n · 12.9898) · 43758.5453), in 0–1. */
export function hash1(n: number): number {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
}

/** The light on the wall round the sheet: how far it spills (blocks) and its strongest opacity. */
export const HALO_SPILL = 0.42;
export const HALO_OPACITY = 0.1;
/** The emitter: how far under the sheet's lower edge its seed sits, and how far off the wall (blocks). */
export const SEED_DROP = 0.55;
export const SEED_OUT = 0.14;
/** The beam's light at the seed; it fades to nothing at the sheet's lower edge. */
export const BEAM = 0.1;
export const PAINTING_FACE = 0.72;

/**
 * The light the rim gives a canvas pixel at distance `d` (pixels) inside the border's inner edge. Pure, so the test
 * reads the same curve as the shader. The scan lines and the sweep come on top and stay within `SCAN_DEPTH` and 0.06.
 */
export function holoLight(d: number): number {
  return HOLO_FACE + HOLO_RIM * Math.exp(-Math.max(0, d) / HOLO_REACH);
}

/** One clock for every sheet, advanced when a sheet is drawn. Slow: the sweep's period is seconds, never a flash. */
const clock = { value: 0 };
const still = prefersReducedMotion();

/** The panel's material: its canvas as a translucent sheet of warm light, lit from its rim. */
export function holoMaterial(map: THREE.Texture, width: number, height: number, phase = 0): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  m.userData.holoOpacityGain = { value: 0 };
  m.userData.holoPainting = { value: 0 };
  m.customProgramCacheKey = () => 'panel-holo-3';
  m.onBeforeCompile = shader => {
    shader.uniforms.holoSize = { value: new THREE.Vector2(width, height) };
    shader.uniforms.holoLight = { value: new THREE.Color(pal('light.core')) };
    shader.uniforms.holoWarm = { value: new THREE.Color(pal('light.hot')) };
    shader.uniforms.holoTime = clock;
    shader.uniforms.holoPhase = { value: phase };
    shader.uniforms.holoOpacityGain = m.userData.holoOpacityGain;
    shader.uniforms.holoPainting = m.userData.holoPainting;
    shader.fragmentShader = `
      uniform vec2 holoSize;
      uniform vec3 holoLight;
      uniform vec3 holoWarm;
      uniform float holoTime;
      uniform float holoPhase;
      uniform float holoOpacityGain;
      uniform float holoPainting;
      float holoHash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
      float holoHash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      #ifdef USE_MAP
        vec2 px = vMapUv * holoSize;
        vec3 canvasColor = diffuseColor.rgb;
        // the flicker: one smooth hump per cycle at a hashed moment (holoFlicker), a faint line, a nudge sideways
        float fu = holoTime / ${FLICKER_PERIOD.toFixed(1)} + holoPhase;
        float fCycle = floor(fu);
        float fLocal = fract(fu) * ${FLICKER_PERIOD.toFixed(1)} - (2.0 + ${(FLICKER_PERIOD - 2 - FLICKER_LENGTH - 0.5).toFixed(3)} * holoHash(fCycle));
        float flick = fLocal > 0.0 && fLocal < ${FLICKER_LENGTH.toFixed(3)} ? sin(3.14159 * fLocal / ${FLICKER_LENGTH.toFixed(3)}) : 0.0;
        float lineAt = holoHash(fCycle + 0.5) * holoSize.y;
        float fLine = (1.0 - smoothstep(0.0, 1.5, abs(px.y - lineAt))) * flick;
        float band = (1.0 - smoothstep(2.0, 7.0, abs(px.y - lineAt))) * flick;
        if (band > 0.0) {
          diffuseColor = mix(diffuseColor, texture2D(map, vMapUv - vec2(${FLICKER_SHIFT.toFixed(1)} * band / holoSize.x, 0.0)), band);
        }
        float grain = holoHash2(floor(px / 2.0) + floor(holoTime * ${GRAIN_RATE.toFixed(1)}) * vec2(7.13, 3.71)) - 0.5;
        vec2 inner = min(px - ${HOLO_EDGE.toFixed(1)}, holoSize - ${HOLO_EDGE.toFixed(1)} - px);
        float d = min(inner.x, inner.y);
        float face = smoothstep(-1.0, 1.0, d);
        // the line of light on the rim, and corner brackets a little outside it
        float line = 1.0 - smoothstep(0.0, 2.5, abs(d + 1.0));
        vec2 toCorner = min(px, holoSize - px);
        float corner = step(max(toCorner.x, toCorner.y), 56.0);
        float bracket = (1.0 - smoothstep(0.0, 2.0, abs(d + 7.0))) * corner;
        float scan = 1.0 - ${SCAN_DEPTH.toFixed(3)} * (0.5 + 0.5 * cos(px.y * 6.2832 / ${SCAN_PERIOD.toFixed(1)}));
        float sweepAt = fract(holoTime / ${SWEEP_PERIOD.toFixed(1)}) * (holoSize.y + 200.0) - 100.0;
        float sweep = exp(-pow((holoSize.y - px.y - sweepAt) / 40.0, 2.0)) * 0.06;
        float rim = ${HOLO_FACE.toFixed(3)} + ${HOLO_RIM.toFixed(3)} * exp(-max(d, 0.0) / ${HOLO_REACH.toFixed(1)});
        float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        vec3 sheet = diffuseColor.rgb * mix(vec3(1.0), holoLight, 0.55) * rim * scan + holoWarm * sweep;
        float field = mix(${HOLO_INK_ALPHA.toFixed(3)}, ${HOLO_ALPHA.toFixed(3)}, smoothstep(0.15, 0.55, lum));
        field = mix(field, 1.0, holoOpacityGain);
        sheet *= (1.0 - ${FLICKER_DEPTH.toFixed(3)} * flick) * (1.0 + ${GRAIN_DEPTH.toFixed(3)} * (1.0 + flick) * grain);
        sheet += holoLight * ${FLICKER_LINE.toFixed(3)} * fLine;
        diffuseColor.rgb = sheet * face + holoLight * (0.75 * line + 0.55 * bracket) * (1.0 - 0.5 * ${FLICKER_DEPTH.toFixed(3)} * flick);
        diffuseColor.a = max(face * field * (1.0 - 0.8 * ${FLICKER_DEPTH.toFixed(3)} * flick), max(line, bracket) * 0.9);
        diffuseColor = mix(diffuseColor, vec4(canvasColor * ${PAINTING_FACE.toFixed(3)}, 1.0), holoPainting);
      #endif
    `);
  };
  return m;
}

const haloMaps = new Map<string, THREE.Texture>();

/**
 * A soft rounded falloff, shared by every halo of the same shape: white over the sheet's box (`fx`, `fy`: the box's
 * share of each half axis), falling to nothing at the rim.
 */
function haloMap(fx: number, fy: number): THREE.Texture {
  const key = fx.toFixed(3) + ':' + fy.toFixed(3);
  const known = haloMaps.get(key);
  if (known) return known;
  const W = 128, H = 128, data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = Math.abs((x + 0.5) / W * 2 - 1), v = Math.abs((y + 0.5) / H * 2 - 1);
    const ox = Math.max(0, u - fx) / (1 - fx), oy = Math.max(0, v - fy) / (1 - fy);
    const o = Math.min(1, Math.hypot(ox, oy));
    const i = (y * W + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 255;
    data[i + 3] = Math.round((1 - o) * (1 - o) * 255);
  }
  const t = new THREE.DataTexture(data, W, H);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  haloMaps.set(key, t);
  return t;
}

/** The sheet's light on the wall round it, a hair behind it. */
export function holoHalo(w: number, h: number): THREE.Mesh {
  const W = w + 2 * HALO_SPILL, H = h + 2 * HALO_SPILL;
  const mat = new THREE.MeshBasicMaterial({
    map: haloMap(w / W, h / H), color: new THREE.Color(pal('light.hot')), transparent: true, opacity: HALO_OPACITY,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
  mesh.position.z = -0.004;
  mesh.renderOrder = -1;
  // the one clock of every sheet moves while a sheet is on screen
  mesh.onBeforeRender = () => { if (!still) clock.value = performance.now() / 1000; };
  return mesh;
}

/**
 * A wall sheet with the tutorial panels' projected look (issue #601): the canvas as a hologram, with its halo and its seed
 * of light. `w` and `h` are the sheet's size on the wall in blocks, `pxW` and `pxH` its canvas in pixels (the shader's
 * rim is measured in canvas pixels, so they must match the canvas). The mesh is not scaled: its children are sized in
 * blocks. `phase` offsets the sheet's flicker so two sheets never dip in step. The caller places the mesh.
 */
export function holoSheet(map: THREE.Texture, pxW: number, pxH: number, w: number, h: number, phase: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), holoMaterial(map, pxW, pxH, phase));
  mesh.add(holoHalo(w, h), holoEmitter(w, h));
  return mesh;
}

export function hangPainting(mesh: THREE.Mesh, hung: boolean) {
  (mesh.material as THREE.MeshBasicMaterial).userData.holoPainting.value = hung ? 1 : 0;
  let frame = mesh.children.find(c => c.name === PAINTING_FRAME);
  if (hung && !frame) {
    const { width, height } = (mesh.geometry as THREE.PlaneGeometry).parameters;
    frame = paintingFrame(width, height);
    mesh.add(frame);
  }
  for (const child of mesh.children) child.visible = (child === frame) === hung;
}

const PAINTING_FRAME = 'painting-frame';

function paintingFrame(w: number, h: number): THREE.Mesh {
  const b = new Batch(), x = w / 2, y = h / 2, e = 1 / 16, back = -0.03, front = 0.06;
  b.box(-x - e, y - e, back, x + e, y + e, front, 'mat.rootbark.hi');
  b.box(-x - e, -y - e, back, x + e, -y + e, front, 'mat.rootbark.dark');
  b.box(-x - e, -y + e, back, -x + e, y - e, front, 'mat.rootbark.base');
  b.box(x - e, -y + e, back, x + e, y - e, front, 'mat.rootbark.base');
  const frame = new THREE.Mesh(b.geometry(), solidMaterial());
  frame.name = PAINTING_FRAME;
  return frame;
}

/**
 * Frees the geometry and materials `holoSheet` made, on the mesh and on its halo and emitter. The canvas texture is not
 * freed here: it belongs to whoever drew it. The halo's shared falloff texture is cached and is not freed either.
 */
export function disposeHoloSheet(mesh: THREE.Mesh) {
  mesh.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    (o.material as THREE.Material).dispose();
  });
}

/**
 * The emitter under the sheet: a short root grown out of the wall, curling up to cradle a seed of light, and the
 * seed's beam opening up the wall to the sheet's lower edge. Local space: the sheet's plane, facing +z.
 */
export function holoEmitter(w: number, h: number): THREE.Group {
  const g = new THREE.Group();
  const y = -h / 2 - SEED_DROP, t = 1 / 16, o = SEED_OUT;
  const root = new Batch();
  // the root leaves the wall, comes forward, and splits into two tips that cup the seed
  root.box(-1.5 * t, y - 5 * t, -0.03, 1.5 * t, y - 3 * t, o - 1.5 * t, 'mat.rootbark.dark');
  root.box(-1 * t, y - 3.5 * t, o - 2.5 * t, 1 * t, y - 1 * t, o - 0.5 * t, 'mat.rootbark.base');
  root.box(-2.5 * t, y - 1.5 * t, o - 2 * t, -1.5 * t, y + 1 * t, o - 1 * t, 'mat.rootbark.hi');
  root.box(1.5 * t, y - 1.5 * t, o - 2 * t, 2.5 * t, y + 1 * t, o - 1 * t, 'mat.rootbark.hi');
  // the glow round the seed stands a hair proud of the root's faces: sharing their planes, the two fought (owner, 2026-12-06)
  root.box(-1.25 * t, y - 1.25 * t, o - 2.7 * t, 1.25 * t, y - 0.75 * t, o - 0.3 * t, 'light.hot', true);
  root.box(-0.75 * t, y - 0.75 * t, o - 2.25 * t, 0.75 * t, y + 0.75 * t, o - 0.75 * t, 'light.core', true);
  g.add(new THREE.Mesh(root.geometry(), solidMaterial()));

  // the beam: a fan on the wall from the seed to the sheet's lower edge, bright at the seed, fading as it opens
  const warm = new THREE.Color(pal('light.hot')), s = BEAM;
  const top = -h / 2 + 0.02, z = -0.006;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, y, z, w / 2 - 0.1, top, z, -w / 2 + 0.1, top, z], 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute([warm.r * s, warm.g * s, warm.b * s, 0, 0, 0, 0, 0, 0], 3));
  const beam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  }));
  beam.renderOrder = -1;
  g.add(beam);
  return g;
}
