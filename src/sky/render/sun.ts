// The Sun, the one warmth that is not a threat (docs/art/sky/totality.md §5): a ball of fire seen from the solar
// approach. A white-hot core, a pale flame yellow, an orange limb, a crown of slow flame tongues and a halo that warms
// the air round it (owner, 2026-11-30: "a radiant Sun of fire that lights its surroundings"). Unlit and unfogged like
// every view: the light is additive layers, never a scene light. It stands at the Sun's volume (plan.sun): from far off
// it is drawn on the same line at FAR_DRAW (far.ts); up close it is drawn at its true size, so the last jump enters it.

import * as THREE from 'three';
import { palCss, type PalToken } from '../../content/palette';
import type { SkyViewApi, Vec3 } from '../types';
import { backdrop, placeFar } from './far';

/** The fire ramp, hottest first (palette part sky-totality). */
export const SUN_FIRE = {
  core: 'sky.sun.core', body: 'sky.sun.body', flame: 'sky.sun.flame', ember: 'sky.sun.ember',
} as const satisfies Record<string, PalToken>;

/**
 * The corona: three concentric additive shells, outermost first, each at its opacity at full strength. They add up
 * toward the disc, so the warm air falls off outward in three soft steps, ember outside, flame, then the pale flame
 * yellow nearest the disc. The disc is drawn over them (renderOrder -1 against -2).
 */
export const CORONA_SHELLS: readonly { readonly radius: number; readonly opacity: number }[] = [
  { radius: 90, opacity: 0.12 },
  { radius: 60, opacity: 0.16 },
  { radius: 40, opacity: 0.22 },
];
const SHELL_TOKENS: readonly PalToken[] = [SUN_FIRE.ember, SUN_FIRE.flame, SUN_FIRE.body];
/**
 * The corona's outer radius in blocks. The disc's radius is the Sun's volume's (plan.sun.r). The 200-block far plane bounds
 * the group's centre only (far.ts): near the Sun, the corona's far edge may pass it, and its visible front is still drawn.
 */
export const CORONA_RADIUS = CORONA_SHELLS[0].radius;
/** The corona is at full strength this far from the Sun's centre (blocks); from the disc's edge to here it fades in. */
export const CORONA_FULL_AT = 180;
/** Altitude of the eye in the solar approach. The reveal changes only the artwork, never the Sun's volume. */
export const SUN_REVEAL = { start: 620, solid: 636, full: 760, point: .02 } as const;
const SUN_ANIMATION_FROM = 640; // preserve the existing breathing clock on the established approach

function altitudeEase(height: number, start: number, end: number): number {
  const t = Math.min(1, Math.max(0, (height - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

/** Ease from a point to the fixed, full-sized Sun and ramp all light in separately. Reversible by height. */
export const sunRevealScale = (height: number): number =>
  SUN_REVEAL.point + (1 - SUN_REVEAL.point) * altitudeEase(height, SUN_REVEAL.start, SUN_REVEAL.full);
export const sunRevealOpacity = (height: number): number => altitudeEase(height, SUN_REVEAL.start, SUN_REVEAL.solid);

/** The Sun's volume: its centre and radius, as the totality plan gives it. */
export interface SunVolume { readonly x: number; readonly y: number; readonly z: number; readonly r: number }

/** The corona's strength at `d` blocks from the Sun's centre: 0 at the disc's edge, 1 from CORONA_FULL_AT, smooth between. */
export function coronaFade(d: number, discRadius: number): number {
  const t = Math.min(1, Math.max(0, (d - discRadius) / (CORONA_FULL_AT - discRadius)));
  return t * t * (3 - 2 * t);
}

/**
 * The face: layers on a plane that always faces the eye, in units of the disc's apparent radius (1 = the limb as seen).
 * Stepped like the corona, never a smooth gradient: the white-hot core, the pale flame body, and the disc's own orange
 * left as a ring at the limb. The two blooms are additive and lie behind the disc, so they show as a glow round it.
 */
export const SUN_FACE = {
  core: 0.56, body: 0.84,
  bloom: [{ radius: 2.1, opacity: 0.26, token: SUN_FIRE.flame }, { radius: 1.45, opacity: 0.38, token: SUN_FIRE.body }],
} as const;

/**
 * The core's and the body's largest angular radius as the eye sees them (radians). From the solar approach they are the
 * fractions above of the limb; at the last checkpoint the limb lies beyond the view, so the layers stop growing here and
 * the view keeps its white centre, its yellow ring and the flame round them.
 */
export const SUN_FACE_ANGLE = { core: 0.2, body: 0.42 } as const;

/**
 * The flame tongues: two crowns of licks that rise from behind the limb, the ember's long and wide behind, the flame's
 * shorter on top, offset by half a step. Each tongue stretches and thins on its own slow breath; the crowns turn slowly.
 */
export const SUN_TONGUES = {
  count: 12,
  root: 0.82,
  ember: { length: [0.5, 0.95] as const, width: 0.46, opacity: 0.5 },
  flame: { length: [0.32, 0.62] as const, width: 0.32, opacity: 0.7 },
  /** How much a tongue's length breathes (± fraction); its width breathes the other way by a third of it. */
  stretch: 0.24,
  /** Near the Sun the tongues keep this share of their strength, so the fire stays round the disc as the halo fades. */
  nearFloor: 0.55,
} as const;

/**
 * Every period of the Sun's motion, in seconds. The art gate forbids anything faster than 3 Hz; the Sun moves far slower:
 * nothing it does repeats in less than 2 s. Only sizes breathe; no opacity ever pulses (no flicker).
 */
export const SUN_PERIODS = {
  core: 2.6,
  bloom: [4.2, 3.1] as const,
  shells: [6.4, 5.2, 3.8] as const,
  /** One per tongue of a crown, from 2.2 s to about 5.1 s. */
  tongues: Array.from({ length: 12 }, (_, i) => 2.2 + ((i * 1.37) % 2.9)),
  /** A whole turn of the crowns. */
  turn: 140,
} as const;

/** Breath amplitudes (± fraction of size). */
const BREATH = { core: 0.035, bloom: [0.045, 0.06], shells: 0.025 } as const;

/** One flame lick in the face's plane: its root on the x axis at y 0, its tip at y 1, leaning a little. */
function tongueGeometry(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.5, 0, 0, 0.5, 0, 0, 0.34, 0.5, 0, 0.08, 1, 0, -0.3, 0.56, 0,
  ], 3));
  g.setIndex([0, 1, 2, 0, 2, 4, 4, 2, 3]);
  return g;
}

/** A fixed, seedless spread in [0, 1) for the tongue at `i` (no Math.random: the Sun looks the same every run). */
const spread = (i: number, k: number) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };

interface Tongue { readonly mesh: THREE.Mesh; readonly length: number; readonly width: number; readonly period: number; readonly phase: number }

export class SunView implements SkyViewApi {
  private readonly group = new THREE.Group();
  // placeFar owns the anchor and far-distance scale; this child owns only the altitude reveal.
  private readonly art = new THREE.Group();
  private readonly discGeo: THREE.SphereGeometry;
  private readonly shellGeos: THREE.SphereGeometry[] = [];
  private readonly faceGeo = new THREE.CircleGeometry(1, 48);
  private readonly tongueGeo = tongueGeometry();
  private readonly disc: THREE.MeshBasicMaterial;
  private readonly shells: THREE.MeshBasicMaterial[] = [];
  private readonly halos: THREE.Mesh[] = [];
  private readonly faceMats: THREE.MeshBasicMaterial[] = [];
  /** The plane that faces the eye, scaled to the disc's apparent radius. */
  private readonly face = new THREE.Group();
  /** The crowns of tongues, which turn slowly inside the face. */
  private readonly crown = new THREE.Group();
  private readonly core: THREE.Mesh;
  private readonly faceBody: THREE.Mesh;
  private readonly blooms: THREE.Mesh[] = [];
  private readonly emberMat: THREE.MeshBasicMaterial;
  private readonly flameMat: THREE.MeshBasicMaterial;
  private readonly bloomMats: THREE.MeshBasicMaterial[] = [];
  private readonly tongues: Tongue[] = [];
  private time = 0;

  constructor(private readonly root: THREE.Object3D, private readonly volume: SunVolume) {
    this.discGeo = new THREE.SphereGeometry(volume.r, 32, 24);
    // the disc is the flame's orange; the face's stepped layers over it leave that orange as a ring at the limb
    this.disc = new THREE.MeshBasicMaterial({ color: palCss(SUN_FIRE.flame), fog: false, opacity: 1 });
    CORONA_SHELLS.forEach((s, i) => {
      const geo = new THREE.SphereGeometry(s.radius, 32, 24);
      // additive: the corona is light added to the dusk, so it brightens the air instead of greying it
      const mat = this.additive(SHELL_TOKENS[i], s.opacity, THREE.BackSide);
      this.shellGeos.push(geo);
      this.shells.push(mat);
      this.halos.push(new THREE.Mesh(geo, mat));
    });

    // the face: blooms behind the disc, tongues from behind the limb, the body and the core over the disc
    for (const b of SUN_FACE.bloom) {
      const mat = this.additive(b.token, b.opacity, THREE.FrontSide);
      this.bloomMats.push(mat);
      const m = new THREE.Mesh(this.faceGeo, mat);
      m.scale.setScalar(b.radius);
      this.blooms.push(m);
    }
    this.emberMat = this.additive(SUN_FIRE.ember, SUN_TONGUES.ember.opacity, THREE.DoubleSide);
    this.flameMat = this.additive(SUN_FIRE.flame, SUN_TONGUES.flame.opacity, THREE.DoubleSide);
    const n = SUN_TONGUES.count;
    for (let i = 0; i < n; i++) {
      for (const [kind, mat, offset] of [['ember', this.emberMat, 0], ['flame', this.flameMat, 0.5]] as const) {
        const spec = SUN_TONGUES[kind];
        const mesh = new THREE.Mesh(this.tongueGeo, mat);
        const a = ((i + offset) / n) * Math.PI * 2;
        // the root sits inside the limb, so the disc hides it and the lick seems to rise from behind the edge
        mesh.position.set(Math.cos(a) * SUN_TONGUES.root, Math.sin(a) * SUN_TONGUES.root, 0);
        mesh.rotation.z = a - Math.PI / 2;
        const length = spec.length[0] + (spec.length[1] - spec.length[0]) * spread(i, kind === 'ember' ? 1 : 2);
        const width = spec.width * (0.8 + 0.4 * spread(i, kind === 'ember' ? 3 : 4));
        const period = SUN_PERIODS.tongues[(i * 5 + (kind === 'ember' ? 0 : 7)) % n];
        this.tongues.push({ mesh, length, width, period, phase: spread(i, kind === 'ember' ? 5 : 6) * Math.PI * 2 });
        mesh.scale.set(width, length, 1);
        this.crown.add(mesh);
      }
    }
    const bodyMat = new THREE.MeshBasicMaterial({ color: palCss(SUN_FIRE.body), fog: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: palCss(SUN_FIRE.core), fog: false });
    this.faceMats.push(bodyMat, coreMat);
    const body = new THREE.Mesh(this.faceGeo, bodyMat);
    body.scale.setScalar(SUN_FACE.body);
    this.faceBody = body;
    this.core = new THREE.Mesh(this.faceGeo, coreMat);
    this.core.scale.setScalar(SUN_FACE.core);
    this.face.add(...this.blooms, this.crown, body, this.core);

    const discMesh = new THREE.Mesh(this.discGeo, this.disc);
    discMesh.add(this.face);
    this.art.add(discMesh, ...this.halos);
    this.group.add(this.art);
    backdrop(this.group);
    // back to front: the corona, the blooms, the ember and the flame tongues, the disc, the body, the core. The additive
    // light never brightens the disc itself; the stepped face is drawn on it.
    for (const h of this.halos) h.renderOrder = -2;
    this.blooms.forEach((b, i) => { b.renderOrder = -1.9 + i * 0.1; });
    for (const t of this.tongues) t.mesh.renderOrder = t.mesh.material === this.emberMat ? -1.6 : -1.5;
    body.renderOrder = -0.9;
    this.core.renderOrder = -0.8;
    root.add(this.group);
  }

  private additive(token: PalToken, opacity: number, side: THREE.Side): THREE.MeshBasicMaterial {
    return new THREE.MeshBasicMaterial({
      color: palCss(token), side, transparent: true, opacity, fog: false, depthWrite: false, blending: THREE.AdditiveBlending,
    });
  }

  update(eye: Vec3, dt: number) {
    const opacity = sunRevealOpacity(eye.y), size = sunRevealScale(eye.y);
    this.group.visible = opacity > 0;
    this.art.scale.setScalar(size);
    const v = this.volume;
    const d = Math.hypot(eye.x - v.x, eye.y - v.y, eye.z - v.z);
    const fade = coronaFade(d, v.r);
    const light = fade * opacity;
    this.disc.opacity = opacity;
    for (const mat of this.faceMats) mat.opacity = opacity;
    for (let i = 0; i < this.shells.length; i++) this.shells[i].opacity = CORONA_SHELLS[i].opacity * light;
    for (let i = 0; i < this.bloomMats.length; i++) this.bloomMats[i].opacity = SUN_FACE.bloom[i].opacity * light;
    const near = (SUN_TONGUES.nearFloor + (1 - SUN_TONGUES.nearFloor) * fade) * opacity;
    this.emberMat.opacity = SUN_TONGUES.ember.opacity * near;
    this.flameMat.opacity = SUN_TONGUES.flame.opacity * near;
    placeFar(this.group, eye, this.volume, CORONA_RADIUS);
    if (!this.group.visible) return;

    // Keep the tiny first light steady, and the original approach/ending animation clock intact.
    if (eye.y >= SUN_ANIMATION_FROM) this.time += dt;
    const t = this.time, tau = Math.PI * 2;
    for (let i = 0; i < this.halos.length; i++) {
      this.halos[i].scale.setScalar(1 + BREATH.shells * Math.sin(tau * t / SUN_PERIODS.shells[i] + i));
    }
    for (let i = 0; i < this.blooms.length; i++) {
      this.blooms[i].scale.setScalar(SUN_FACE.bloom[i].radius * (1 + BREATH.bloom[i] * Math.sin(tau * t / SUN_PERIODS.bloom[i] + i)));
    }
    for (const g of this.tongues) {
      const s = Math.sin(tau * t / g.period + g.phase);
      g.mesh.scale.set(g.width * (1 - SUN_TONGUES.stretch * s / 3), g.length * (1 + SUN_TONGUES.stretch * s), 1);
    }
    this.crown.rotation.z = tau * t / SUN_PERIODS.turn;
    const core = SUN_FACE.core * (1 + BREATH.core * Math.sin(tau * t / SUN_PERIODS.core));

    // the face matches the disc as the eye sees it: a sphere of radius r seen from d shows a limb of r·d/√(d²−r²) on
    // the plane through its centre. Inside the Sun (the entrance) there is no face to see.
    this.face.visible = d > v.r * 1.02;
    if (this.face.visible) {
      const visualRadius = v.r * size;
      const limb = Math.min(4, d / Math.sqrt(d * d - visualRadius * visualRadius)) * v.r;
      this.face.scale.setScalar(limb);
      this.face.lookAt(eye.x, eye.y, eye.z);
      // Up close the reveal factor is already 1: retain the original limit on the face layers' angles.
      this.core.scale.setScalar(Math.min(core, Math.tan(SUN_FACE_ANGLE.core) * d / (limb * size)));
      this.faceBody.scale.setScalar(Math.min(SUN_FACE.body, Math.tan(SUN_FACE_ANGLE.body) * d / (limb * size)));
    } else {
      this.core.scale.setScalar(core);
    }
  }

  dispose() {
    this.root.remove(this.group);
    this.discGeo.dispose();
    for (const g of this.shellGeos) g.dispose();
    this.faceGeo.dispose();
    this.tongueGeo.dispose();
    this.disc.dispose();
    for (const m of this.shells) m.dispose();
    for (const m of this.bloomMats) m.dispose();
    for (const m of this.faceMats) m.dispose();
    this.emberMat.dispose();
    this.flameMat.dispose();
  }
}
