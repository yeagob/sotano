// The family eye's faint halo (owner, 2026-12-06: "make the enemies' eyes glow a little so they can be spotted").
// A projection's eye is a 2 × 2 `cold.white` light in a socket: the brightest thing in a dark room, and still too small
// to find from across it. Each such eye gets one soft additive sprite just in front of it, at a very low opacity, so the
// eye reads as a faint glow. The halo is a projection's light (cold, DECISIONS §14, ART-GUIDE §2): it never warms, it never
// lights a block (no dynamic light is added for it), and it is shown only while the projection is hostile. An ally, a
// presence and a creature keep their eyes and get no halo (see `Enemies.draw`).
//
// Cost: one sprite per eye, all of them sharing one material per colour and one texture, so a projection adds no
// geometry and nothing is allocated per frame.

import * as THREE from 'three';
import { pal, type PalToken } from '../content/palette';
import type { ModelPart } from '../enemies/types';

/** The names of a projection's light parts: the family eye, a telegraph and a core (bosses). */
const EYE_NAMES: ReadonlySet<string> = new Set(['eye', 'tell', 'core']);
/** The cold tokens a halo may take. A warm glow (a captive core, a flame) never gets one: warm light is the player's. */
const COLD_TOKENS: readonly PalToken[] = ['cold.deep', 'cold.dim', 'cold.rim', 'cold.body', 'cold.white'];
const COLD_HEX: ReadonlySet<number> = new Set(COLD_TOKENS.map(t => pal(t)));

/** The halo's opacity at its centre: a faint light, about an eighth of the eye's own brightness (0.2 was a little strong, owner 2026-12-06). */
export const EYE_GLOW_OPACITY = 0.13;
/** The halo's side, in blocks (a projection's eye is 1/8 block across). */
export const EYE_GLOW_SIZE = 0.6;
/** How far the halo sits in front of its eye, in blocks: one texel, so the socket's front never cuts it. */
export const EYE_GLOW_FORWARD = 1 / 16;

/** Does this part get a halo? A glowing cold light named as an eye (`eye`, `tell` or `core`). */
export function hasEyeGlow(p: ModelPart): boolean {
  return !!p.glow && !!p.name && EYE_NAMES.has(p.name) && COLD_HEX.has(p.color);
}

let texture: THREE.DataTexture | null = null;
const materials = new Map<number, THREE.SpriteMaterial>();

/** A soft round falloff as one shared texture (no canvas, so it builds headless too): white in the middle, gone at the edge. */
function haloTexture(): THREE.DataTexture {
  if (texture) return texture;
  const size = 32, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2);
    const a = Math.max(0, 1 - d);
    const i = (y * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 255;
    data[i + 3] = Math.round(255 * a * a);
  }
  texture = new THREE.DataTexture(data, size, size);
  texture.needsUpdate = true;
  return texture;
}

/** The halo material of one cold colour, shared by every eye of that colour: additive, unlit, no depth write. */
export function eyeGlowMaterial(hex: number): THREE.SpriteMaterial {
  let m = materials.get(hex);
  if (!m) {
    m = new THREE.SpriteMaterial({
      map: haloTexture(), color: hex, opacity: EYE_GLOW_OPACITY, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    materials.set(hex, m);
  }
  return m;
}

const seatedMaterials = new Map<number, THREE.SpriteMaterial>();

export function seatedEyeGlowMaterial(hex: number): THREE.SpriteMaterial {
  let m = seatedMaterials.get(hex);
  if (!m) {
    m = eyeGlowMaterial(hex).clone();
    m.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <logdepthbuf_vertex>', `
        vec3 facing = normalize( modelViewMatrix[ 2 ].xyz );
        float reach = ${(EYE_GLOW_SIZE / 2).toFixed(4)} * length( facing.xy ) * smoothstep( 0.0, 0.15, facing.z );
        vec4 seated = projectionMatrix * ( mvPosition + vec4( 0.0, 0.0, reach, 0.0 ) );
        if ( seated.w > 0.0 ) gl_Position.z = max( seated.z / seated.w, -1.0 ) * gl_Position.w;
        #include <logdepthbuf_vertex>`);
    };
    m.customProgramCacheKey = () => 'seated-eye-glow';
    seatedMaterials.set(hex, m);
  }
  return m;
}

/** Adds the halo to an eye's mesh (the sprite is its child, so it follows the eye and the body's scale). */
export function addEyeGlow(eye: THREE.Object3D, hex: number, seated = false): THREE.Sprite {
  const s = new THREE.Sprite(seated ? seatedEyeGlowMaterial(hex) : eyeGlowMaterial(hex));
  s.scale.setScalar(EYE_GLOW_SIZE);
  s.position.set(0, 0, EYE_GLOW_FORWARD);
  eye.add(s);
  return s;
}
