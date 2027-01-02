import * as THREE from 'three';

export const RINGS = 8;
export interface Wave { x: number; z: number; r: number; max: number; slow: number; tint: THREE.Color }

const four = (n: number) => Array.from({ length: n }, () => new THREE.Vector4(0, 0, -99, 0));

export const makeUniforms = (life: LifeMap, deep: [number, number]) => ({
  uLife: { value: life.texture as THREE.Texture },
  uLifeSize: { value: new THREE.Vector2(life.w, life.d) },
  uHero: { value: new THREE.Vector4(0, 0, 0, 5) },
  uWaves: { value: four(RINGS) },
  uTints: { value: Array.from({ length: RINGS }, () => new THREE.Color(1, 0.8, 0.45)) },
  uEye: { value: new THREE.Vector3() },
  uDeep: { value: new THREE.Vector2(...deep) },
  uCold: { value: new THREE.Color(0.13, 0.19, 0.44) },
  uWarm: { value: new THREE.Color(1.18, 1.12, 1.02) },
  uAir: { value: new THREE.Color(0, 0, 0) },
  uFog: { value: new THREE.Vector2(0, 0) },
  uDawn: { value: 0 },
  uTime: { value: 0 },
  uBridge: { value: 0 },
  uCrown: { value: 0 },
});
export type Uniforms = ReturnType<typeof makeUniforms>;

export class LifeMap {
  readonly texture: THREE.DataTexture;
  private readonly data: Uint8Array;
  private readonly target: Uint8Array;
  private growing = new Set<number>();

  constructor(readonly w: number, readonly d: number, private wrap = false) {
    this.data = new Uint8Array(w * 2 * d * 2);
    this.target = new Uint8Array(w * 2 * d * 2);
    this.texture = new THREE.DataTexture(this.data, w * 2, d * 2, THREE.RedFormat);
    this.texture.magFilter = this.texture.minFilter = THREE.LinearFilter;
    if (wrap) this.texture.wrapS = THREE.RepeatWrapping;
    this.texture.needsUpdate = true;
  }

  private col(a: number) { const n = this.w * 2; return this.wrap ? ((a % n) + n) % n : a; }

  at(x: number, z: number) { return (this.data[this.col(Math.floor(x * 2)) + this.w * 2 * Math.floor(z * 2)] ?? 0) / 255; }

  paint(x: number, z: number, r: number) {
    const a0 = Math.floor((x - r) * 2), a1 = Math.ceil((x + r) * 2), b0 = Math.max(0, Math.floor((z - r) * 2)), b1 = Math.min(this.d * 2 - 1, Math.ceil((z + r) * 2));
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) {
      if (!this.wrap && (a < 0 || a >= this.w * 2)) continue;
      const i = this.col(a) + this.w * 2 * b;
      if (this.target[i] || Math.hypot(a / 2 + 0.25 - x, b / 2 + 0.25 - z) > r) continue;
      this.target[i] = 1;
      this.growing.add(i);
    }
  }

  clear(x0: number, x1: number) {
    for (let a = Math.floor(x0 * 2); a < x1 * 2; a++) for (let b = 0; b < this.d * 2; b++) {
      const i = this.col(a) + this.w * 2 * b;
      this.data[i] = this.target[i] = 0;
      this.growing.delete(i);
    }
    this.texture.needsUpdate = true;
  }

  painted() { let n = 0; for (const v of this.target) n += v; return n / this.target.length; }

  update(dt: number) {
    if (!this.growing.size) return;
    const step = Math.max(1, Math.round(255 * dt / 0.55));
    for (const i of this.growing) {
      const v = Math.min(255, this.data[i]! + step);
      this.data[i] = v;
      if (v === 255) this.growing.delete(i);
    }
    this.texture.needsUpdate = true;
  }
}

export class Waves {
  readonly list: Wave[] = [];
  add(x: number, z: number, max: number, tint: THREE.Color, slow = 1, r = 0.4) {
    this.list.push({ x, z, r, max, slow, tint });
    if (this.list.length > 14) this.list.shift();
  }
  update(dt: number, life: LifeMap, uniforms: Uniforms) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const w = this.list[i]!;
      w.r += dt * 11.5 * w.slow * (1 - 0.55 * Math.min(1, w.r / w.max));
      life.paint(w.x, w.z, Math.min(w.r, w.max));
      if (w.r > w.max * 1.02) this.list.splice(i, 1);
    }
    const shown = this.list.slice(-RINGS);
    uniforms.uWaves.value.forEach((v, i) => {
      const w = shown[i];
      if (!w) { v.set(0, 0, -99, 0); return; }
      v.set(w.x, w.z, w.r, Math.min(1, (w.max * 1.02 - w.r) / (w.max * 0.45)));
      uniforms.uTints.value[i]!.copy(w.tint);
    });
  }
}

export function alive<T extends THREE.Material>(uniforms: Uniforms, material: T, vertex = '', glow = 0): T {
  material.customProgramCacheKey = () => `nuez-${vertex.length}-${glow}-${material.type}`;
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    const head = `uniform sampler2D uLife; uniform vec2 uLifeSize, uDeep, uFog; uniform vec4 uHero; uniform vec4 uWaves[${RINGS}]; uniform vec3 uTints[${RINGS}]; uniform vec3 uEye, uCold, uWarm, uAir; uniform float uDawn, uTime, uBridge, uCrown; varying vec3 vLand;
      float lifeAt(vec2 p) { return texture2D(uLife, p / uLifeSize).r; }\n`;
    shader.vertexShader = head + (vertex.includes('seat') ? 'attribute vec4 seat;\n' : '') + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertex}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
          vLand = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vLand = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`);
    shader.fragmentShader = head + shader.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
      vec3 sight = uHero.xyz + vec3(0.0, 0.4, 0.0) - uEye, rel = vLand - uEye;
      float along = dot(rel, sight) / dot(sight, sight), off = length(rel - sight * along);
      if (along > 0.0 && along < 0.94 && vLand.y > uHero.y + 2.1 && length(sight) < 30.0) {
        float hide = 1.0 - smoothstep(1.6, 3.4, off);
        if (hide > fract(dot(floor(mod(gl_FragCoord.xy / 2.0, 4.0)), vec2(0.25, 0.3125)) + 0.1)) discard;
      }
      vec2 cell = (floor(vLand.xz * 4.0 + 0.001) + 0.5) / 4.0;
      float life = smoothstep(0.02, 0.85, lifeAt(cell));
      vec3 pigment = gl_FragColor.rgb;
      float lum = dot(pigment, vec3(0.3, 0.55, 0.15));
      float near = 1.0 - smoothstep(0.5, uHero.w, distance(vLand, uHero.xyz));
      vec3 asleep = lum * uCold + vec3(0.002, 0.003, 0.010);
      asleep += mix(vec3(lum), pigment, 0.65) * vec3(1.35, 0.95, 0.52) * near * near * 0.9;
      float deep = smoothstep(uDeep.x, uDeep.y, vLand.y);
      vec3 awake = pigment * uWarm + pigment * vec3(0.5, 0.35, 0.12) * near;
      awake *= mix(0.45, 1.0, deep);
      asleep *= mix(0.3, 1.0, deep);
      vec3 c = mix(asleep, awake, life);
      for (int i = 0; i < ${RINGS}; i++) {
        if (uWaves[i].w <= 0.0) continue;
        float d = distance(vLand.xz, uWaves[i].xy) - uWaves[i].z;
        float ring = exp(-d * d * 2.2) + 0.22 * exp(-max(0.0, -d) * 0.55) * step(d, 0.0);
        c += (pigment * 1.4 + 0.07) * uTints[i] * 1.5 * ring * uWaves[i].w * deep;
      }
      c += pigment * ${glow.toFixed(2)} * life;
      gl_FragColor.rgb = mix(c, uAir, 1.0 - exp(-max(0.0, length(rel) - uFog.x) * uFog.y));`);
  };
  return material;
}
