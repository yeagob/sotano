
import * as THREE from 'three';
import { palCss, type PalToken } from '../../content/palette';

/** Independent art envelopes (eye heights, then logical distance to the Sun in blocks). The disk reveal is in sun.ts. */
export const SOLAR_PLASMA = {
  rolling: [650, 797], prominences: [688, 858], near: [36, 98], surface: [655, 845], wash: [712, 844],
  tongues: 20, arches: 6, segments: 12, maxRadius: 2.45,
  minPeriod: 3.8, maxPeriod: 7.6,
} as const;

const ease = (value: number, start: number, end: number) => {
  const x = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return x * x * (3 - 2 * x);
};

/** Pure, reversible 'jump scroll'. No latch, delay, camera movement, opacity pulse or height-triggered burst. */
export const rollingFire = (height: number) => ease(height, ...SOLAR_PLASMA.rolling);
export const prominenceFire = (height: number, distance: number) =>
  ease(height, ...SOLAR_PLASMA.prominences) * ease(distance, ...SOLAR_PLASMA.near);
export const surfaceFire = (height: number) => ease(height, ...SOLAR_PLASMA.surface);
/** Keep the old far pinprick, then exchange the geometric wash for visible warm fire. */
export const plasmaWash = (height: number) => ease(height, ...SOLAR_PLASMA.wash);

const TWO_PI = Math.PI * 2;
const sample = (index: number, salt: number) => {
  // Stable instance identity: no RNG state or game/world seed consumed by animation.
  const hash = Math.imul(index + 37, 2239149) ^ Math.imul(salt + 19, 1868473);
  const x = Math.imul(hash ^ (hash >>> 13), 1994893133);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};

export function plasmaGeometry(): THREE.BufferGeometry {
  const { tongues, arches, segments, minPeriod, maxPeriod, maxRadius } = SOLAR_PLASMA;
  const position: number[] = [], flow: number[] = [], seed: number[] = [], indices: number[] = [];
  for (let i = 0; i < tongues + arches; i++) {
    const isArch = i >= tongues;
    const relative = isArch ? i - tongues : i;
    const count = isArch ? arches : tongues;
    const angle = TWO_PI * (relative + (sample(i, 0) - 0.5) * 0.74) / count + (isArch ? 0.21 : 0);
    const phase = sample(i, 1) * TWO_PI;
    const period = minPeriod + sample(i, 2) * (maxPeriod - minPeriod);
    const form = sample(i, 3) * 2 - 1;
    const first = position.length / 3;
    for (let s = 0; s <= segments; s++) {
      const t = s / segments;
      for (const sign of [-1, 1]) {
        position.push(0, 0, 0); // shape generated in the vertex shader in units of the apparent limb
        flow.push(t, sign, isArch ? 1 : 0);
        seed.push(angle, phase, TWO_PI / period, form);
      }
      if (s < segments) {
        const a = first + s * 2;
        indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 3));
  geo.setAttribute('ribbonSeed', new THREE.Float32BufferAttribute(seed, 4));
  geo.setIndex(indices);
  // CPU frustum culling must know the GPU-displaced strips' maximum envelope.
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), maxRadius);
  return geo;
}

const RIBBON_VERTEX = /* glsl */ `
  attribute vec3 flow;
  attribute vec4 ribbonSeed;
  uniform float uTime, uRolling, uProminence;
  varying vec2 vRibbon;
  varying float vKind, vHeat, vDetail;
  void main() {
    float t = flow.x, side = flow.y;
    float phase = uTime * ribbonSeed.z + ribbonSeed.y;
    float form = ribbonSeed.w;
    float orbit = ribbonSeed.x + .028 * sin(.46 * phase) + .015 * uRolling;
    vec2 r = vec2(cos(orbit), sin(orbit));
    vec2 v = vec2(-r.y, r.x);
    vec2 p0, p1, p2, p3;
    float width;
    if (flow.z < .5) {
      // Roots stay on the limb. Two slow travelling bends, plus a long tapered upwelling.
      float lift = (.27 + .34 * abs(form) + .115 * sin(phase)) * mix(.40, 1., uRolling);
      float bend = .11 + .16 * form + .21 * sin(phase + .75);
      p0 = r * .88;
      p1 = r * 1.17 + v * (bend * .39 - .052);
      p2 = r * (1.04 + lift * .67) + v * (bend - .05 * sin(phase + 2.));
      p3 = r * (1.05 + lift) + v * (bend * .5 + .18 * sin(phase - .45));
      width = (.093 + .055 * abs(form)) * (1. - t * .90) * (1. + .24 * sin(phase - 5.2 * t));
    } else {
      // A solar prominence leaves and returns to the limb (the clipped ends are intentionally under the disc).
      float span = .25 + .16 * abs(form);
      float rise = (.34 + .30 * abs(form) + .18 * sin(phase - .34)) * uProminence;
      float lean = .18 * sin(phase + .80) + .23 * form;
      p0 = r * .86 - v * span;
      p1 = r * (1.22 + 1.43 * rise) + v * (-span * .70 + lean);
      p2 = r * (1.36 + 1.52 * rise) + v * (span * 1.40 + lean);
      p3 = r * .86 + v * (span + .16);
      width = (.037 + .027 * abs(form)) * (.68 + .32 * sin(3.14159 * t)) * (1. + .21 * sin(phase - 5.8 * t));
    }
    float s = 1. - t;
    vec2 positionOnCurve = s * s * s * p0 + 3. * s * s * t * p1 + 3. * s * t * t * p2 + t * t * t * p3;
    vec2 tangent = s * s * (p1 - p0) + 2. * s * t * (p2 - p1) + t * t * (p3 - p2);
    vec2 n = normalize(vec2(-tangent.y, tangent.x) + vec2(.0001, .0));
    vec2 p = positionOnCurve + n * (side * width);
    vRibbon = flow.xy;
    vKind = flow.z;
    vHeat = ribbonSeed.y;
    vDetail = .5 + form * .5;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0., 1.);
  }`;

const RIBBON_FRAGMENT = /* glsl */ `
  uniform vec3 uEmber, uFlame, uBody;
  uniform float uOpacity, uRolling, uProminence, uTime, uNear;
  varying vec2 vRibbon;
  varying float vKind, vHeat, vDetail;
  void main() {
    float t = vRibbon.x, width = vRibbon.y;
    float thread = .23 * sin(15. * t + vHeat - uTime * 1.27) * sin(3.14159 * t);
    float swallow = .14 * sin(18. * t - uTime * 1.16 + vHeat + width * 2.4) * t;
    float edge = 1. - smoothstep(.25, .92, abs(width - thread) + swallow);
    float inner = 1. - smoothstep(.015, .40, abs(width - thread + swallow * .40));
    float endFade = smoothstep(.06, .23, t) * (1. - smoothstep(.67 + .14 * vKind, .99, t));
    float along = .67 + .33 * sin(10. * t + vHeat - uTime * 1.41);
    // Advection moves detail along each stream; the ring's overall emission doesn't blink.
    vec3 warm = mix(uEmber, uFlame, .48 + .32 * along);
    float hot = inner * (.36 + .39 * along) * (1. - t * .68 + vKind * .14);
    vec3 ink = mix(warm, uBody, hot);
    float strength = mix((.39 + .49 * uRolling) * uNear, (.45 + .40 * vDetail) * uProminence, vKind);
    float a = uOpacity * strength * endFade * edge * (.82 + .18 * inner);
    gl_FragColor = vec4(ink, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const FACE_VERTEX = /* glsl */ `
  varying vec2 vFace;
  void main() {
    vFace = position.xy * 1.50;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const FACE_FRAGMENT = /* glsl */ `
  uniform vec3 uEmber, uFlame, uBody;
  uniform float uTime, uOpacity, uSurface;
  varying vec2 vFace;
  void main() {
    vec2 p = vFace;
    float radius = length(p);
    // A soft shearing flow that curls outwards. No texture, angular seam or repeating full-disc pulse.
    float turn = radius * 1.42 - uTime * .098;
    float bearing = atan(p.y, p.x + 0.00001);
    vec2 q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p;
    float ripple = sin(q.x * 24. + q.y * 8. + sin(q.y * 17. + uTime * .62) * 2.76 - uTime * .94);
    float crossWind = sin(q.y * 21. - q.x * 14. + sin(q.x * 17. - uTime * .60) * 3.2);
    float lanes = smoothstep(-.36, .65, ripple * .60 + crossWind * .40);
    float rim = smoothstep(.24, .65, radius) * (1. - smoothstep(.94, .995, radius));
    float wisps = smoothstep(.4, 1., sin(q.x * 9. - q.y * 11. + radius * 12.4 - uTime * .48));
    vec3 ink = mix(uEmber, uFlame, lanes);
    ink = mix(ink, uBody, wisps * lanes * .72);
    float belt = .16 * sin(11. * bearing + 8. * radius + sin(5. * bearing + uTime * .58) * .8 - uTime * .83);
    float curl = .09 * sin(23. * bearing - 18. * radius + uTime * 1.07);
    float reach = 1.19 + belt + curl;
    float outside = smoothstep(.95, 1.035, radius) * (1. - smoothstep(reach - .10, reach, radius));
    float sheets = (1. - smoothstep(.13, .94, lanes)) * outside;
    ink = mix(ink, mix(uEmber, uFlame, wisps), outside * smoothstep(.94, 1.02, radius));
    float alpha = uOpacity * uSurface * (rim * (.11 + (1. - lanes) * .20 + wisps * .067) + sheets * .57);
    gl_FragColor = vec4(ink, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class SunPlasma {
  private readonly geo = plasmaGeometry();
  readonly ribbons: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  readonly surface: THREE.Mesh<THREE.CircleGeometry, THREE.ShaderMaterial>;

  constructor(circle: THREE.CircleGeometry, ramp: Readonly<Record<'ember' | 'flame' | 'body', PalToken>>) {
    const colors = {
      uEmber: { value: new THREE.Color(palCss(ramp.ember)) },
      uFlame: { value: new THREE.Color(palCss(ramp.flame)) },
      uBody: { value: new THREE.Color(palCss(ramp.body)) },
    };
    this.ribbons = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({
      vertexShader: RIBBON_VERTEX, fragmentShader: RIBBON_FRAGMENT, transparent: true,
      depthWrite: false, depthTest: true, side: THREE.DoubleSide, forceSinglePass: true,
      uniforms: {
        ...colors, uTime: { value: 0 }, uOpacity: { value: 0 }, uRolling: { value: 0 },
        uProminence: { value: 0 }, uNear: { value: 1 },
      },
    }));
    this.ribbons.name = 'solar-plasma-ribbons';
    this.surface = new THREE.Mesh(circle, new THREE.ShaderMaterial({
      vertexShader: FACE_VERTEX, fragmentShader: FACE_FRAGMENT, transparent: true,
      depthWrite: false, depthTest: true,
      uniforms: { ...colors, uTime: { value: 0 }, uOpacity: { value: 0 }, uSurface: { value: 0 } },
    }));
    this.surface.name = 'solar-plasma-convection';
    this.surface.scale.setScalar(1.50);
  }

  update(height: number, distance: number, time: number, opacity: number, halo: number, reduced: boolean) {
    const { ribbons, surface } = this;
    const corona = ribbons.material.uniforms, convection = surface.material.uniforms;
    const rolling = rollingFire(height);
    const arcs = prominenceFire(height, distance);
    const surfaceStrength = surfaceFire(height);
    // The true-pixel pinpoint has only the old disc/face/halo. Detail fades in before its mesh has a visible outline.
    const gain = opacity * ease(height, 637, 679);
    corona.uTime.value = convection.uTime.value = time;
    corona.uOpacity.value = gain;
    corona.uRolling.value = rolling;
    corona.uProminence.value = arcs * (reduced ? .64 : 1);
    corona.uNear.value = .55 + .45 * halo;
    convection.uOpacity.value = opacity;
    convection.uSurface.value = surfaceStrength * (reduced ? .68 : 1);
    ribbons.material.opacity = surface.material.opacity = opacity;
    ribbons.visible = gain > 0;
    surface.visible = surfaceStrength > 0;
  }

  dispose() {
    this.geo.dispose();
    this.ribbons.material.dispose();
    this.surface.material.dispose();
    // The circle is shared with the face and disposed by SunView.
  }
}