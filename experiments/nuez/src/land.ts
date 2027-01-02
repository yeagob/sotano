import * as THREE from 'three';
import { AIR, MAT } from '../../../src/content/materials';
import { meshChunk } from '../../../src/world/mesher';
import { pal } from '../../../src/content/palette';
import { Rng } from '../../../src/core/rng';

export const W = 72, D = 100, H = 40, CHUNK = 16;
export const BASE = 12;
export const START = { x: 36.5, z: 86.5 };
export const TREE = { x: 36, z: 15 };
export const RIVER = { z0: 51, z1: 56 };
export const BIG = { x: 36.5, z: 33 };
const WATER = BASE - 1.35;

export const spine = (z: number) => 36.5 + Math.sin((z - 86.5) / 11) * 5.5 * Math.min(1, Math.max(0, (z - 36) / 12)) * Math.min(1, Math.max(0, (86 - z) / 10));

const wave = (x: number, z: number) => Math.sin(x * 0.31 + 1.3) * Math.cos(z * 0.27) + 0.5 * Math.sin(x * 0.63 + z * 0.41);
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

function reach(x: number, z: number) {
  const jag = 1.3 * Math.sin(x * 0.9 + z * 0.23) + 1.1 * Math.sin(z * 0.77);
  let half = 14.5 + 2.5 * Math.sin(z * 0.13);
  half -= 6 * Math.exp(-((z - BIG.z) ** 2) / 26);
  half += 2.5 * Math.exp(-((z - TREE.z) ** 2) / 90);
  const ends = Math.min(z - 2, D - 4 - z);
  const round = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - ends / 14) ** 2));
  return half * round + jag - Math.abs(x - spine(z));
}

export class Land {
  readonly voxels = new Uint8Array(W * D * H);
  readonly heights = new Float32Array(W * D);
  readonly blocked = new Uint8Array(W * D);
  readonly life = new Uint8Array(W * 2 * D * 2);
  readonly lifeTexture: THREE.DataTexture;
  readonly group = new THREE.Group();
  readonly uniforms = {
    uLife: { value: null as unknown as THREE.Texture },
    uLifeSize: { value: new THREE.Vector2(W, D) },
    uHero: { value: new THREE.Vector4(0, 0, 0, 5) },
    uWaves: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
    uEye: { value: new THREE.Vector3() },
    uDawn: { value: 0 },
    uTime: { value: 0 },
    uBridge: { value: 0 },
    uCrown: { value: 0 },
  };
  readonly flowers = new Map<number, number>();
  readonly grassCells: [number, number, number][] = [];
  readonly mushrooms: { x: number; z: number; y: number }[] = [];
  bridged = false;
  gated = true;
  private target = new Uint8Array(W * 2 * D * 2);
  private growing = new Set<number>();
  private rng = new Rng(3333);

  constructor(private atlas: THREE.Texture) {
    atlas.minFilter = THREE.NearestMipmapLinearFilter;
    atlas.generateMipmaps = true;
    atlas.needsUpdate = true;
    this.lifeTexture = new THREE.DataTexture(this.life, W * 2, D * 2, THREE.RedFormat);
    this.lifeTexture.magFilter = THREE.LinearFilter;
    this.lifeTexture.minFilter = THREE.LinearFilter;
    this.lifeTexture.needsUpdate = true;
    this.uniforms.uLife.value = this.lifeTexture;
    this.carve();
    this.plant();
    this.mesh();
    this.water();
    this.bridge();
    this.crown();
    this.blossom();
  }

  private put(x: number, y: number, z: number, m: number) {
    if (x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < D) this.voxels[x + W * (y + H * z)] = m;
  }
  at(x: number, y: number, z: number) {
    return x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= D ? AIR : this.voxels[x + W * (y + H * z)]!;
  }

  private carve() {
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const inside = reach(x + 0.5, z + 0.5), i = x + W * z;
      if (inside <= 0) { this.heights[i] = -1; this.blocked[i] = 1; continue; }
      const river = smooth(0.6, 2.4, Math.min(z + 0.5 - RIVER.z0 + 1.6, RIVER.z1 + 1.6 - z - 0.5));
      const rise = 3.2 * smooth(40, 22, z) + 1.4 * smooth(70, 78, z) * smooth(30, 22, x);
      const flat = smooth(3, 7, Math.abs(x + 0.5 - spine(z)));
      let h = Math.round(BASE + rise + wave(x, z) * 0.9 * flat * smooth(0, 6, Math.abs(z - 53.5) - 2));
      if (river > 0.35) h = BASE - 4;
      else if (Math.abs(z - 53.5) < 7) h = BASE;
      this.heights[i] = h;
      if (river > 0.35) this.blocked[i] = 1;
      const deep = Math.round(Math.min(11, 1.5 + inside * 0.85 + 1.5 * Math.sin(x * 1.7) * Math.cos(z * 1.3)));
      for (let y = Math.max(0, h - Math.max(deep, h - BASE + 5)); y < h; y++) {
        const below = h - 1 - y;
        const bank = river > 0.05 && river <= 0.35;
        const m = below === 0 ? (river > 0.35 ? MAT.sand : bank ? MAT.moss : MAT.grass) : below < 3 ? MAT.dirt : (x * 7 + z * 3 + y * 5) % 11 < 2 ? MAT.rootbark : MAT.stone;
        this.put(x, y, z, m!);
      }
      if (below(this.rng, inside)) for (let k = 0; k < this.rng.int(2, 7); k++) this.put(x, h - 6 - Math.round(inside * 0.8) - k, z, MAT.rootbark!);
      if (river <= 0.05 && inside > 1) this.grassCells.push([x, h, z]);
    }
    function below(rng: Rng, inside: number) { return inside > 2 && rng.range(0, 1) < 0.07; }
  }

  private trunk() {
    const { x: tx, z: tz } = TREE, h = this.top(tx, tz);
    for (let y = -1; y < 15; y++) {
      const r = y < 3 ? 4.4 - y * 0.55 : 2.9 - y * 0.05;
      for (let z = -6; z <= 6; z++) for (let x = -6; x <= 6; x++) {
        const a = Math.atan2(z, x), flare = y < 3 ? 1.4 * Math.max(0, Math.cos(a * 5 + 0.6)) * (3 - y) / 3 : 0;
        if (Math.hypot(x, z) > r + flare) continue;
        this.put(tx + x, h + y, tz + z, y < 4 ? MAT.rootbark! : MAT.log!);
        if (y >= 0 && y < 3) this.blocked[tx + x + W * (tz + z)] = 1;
      }
    }
    for (const [dx, dz, rise] of [[1, 0.2, 4], [-1, 0.3, 5], [0.2, -1, 4], [-0.4, 1, 6], [0.8, -0.7, 6]] as const) {
      for (let s = 0; s < 8; s += 0.5) {
        const x = Math.round(tx + dx * (2 + s)), z = Math.round(tz + dz * (2 + s)), y = Math.round(h + 8 + rise * 0.3 + s * 0.6);
        this.put(x, y, z, MAT.log!); this.put(x, y + 1, z, MAT.log!);
      }
    }
  }

  private plant() {
    this.trunk();
    const rng = this.rng, taken: [number, number, number][] = [[START.x, START.z, 7], [BIG.x, BIG.z, 7], [TREE.x, TREE.z, 11]];
    for (let tries = 0, made = 0; tries < 900 && made < 26; tries++) {
      const [x, h, z] = rng.pick(this.grassCells);
      const off = Math.abs(x - spine(z));
      if (off < (z > 78 ? 9 : 6.8) || z > 90 || (z < 34 && off < 11.5) || reach(x, z) < 2.2 || Math.abs(z - 53.5) < 6 || taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2])) continue;
      taken.push([x, z, 5]);
      made++;
      if (made % 4 === 0) {
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = 0; c < 2; c++) if (Math.abs(a) + Math.abs(b) + c < 3) {
          this.put(x + a, h + c, z + b, (a + b + c) % 2 ? MAT.cavemoss! : MAT.stone!);
          this.blocked[x + a + W * (z + b)] = 1;
        }
        continue;
      }
      const tall = rng.int(3, 5), leaf = made % 3 ? MAT.leaves! : MAT.youngleaf!;
      for (let y = 0; y < tall; y++) this.put(x, h + y, z, MAT.log!);
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -1; c <= 2; c++) {
        if (a * a + b * b + c * c * 1.4 < 5.6 + rng.range(-0.8, 0.6)) this.put(x + a, h + tall + c, z + b, leaf);
      }
      this.blocked[x + W * z] = 1;
    }
    for (const [dx, z] of [[-5, 76], [-6.5, 74], [6, 64], [-5, 45], [5.5, 42], [7, 24], [-8, 23]] as const) {
      const x = Math.floor(spine(z) + dx);
      if (this.blocked[x + W * z]) continue;
      this.mushrooms.push({ x: x + 0.5, z: z + 0.5, y: this.top(x, z) });
    }
  }

  private chunkMesh(read: (x: number, y: number, z: number) => number, cx: number, cy: number, cz: number) {
    const P = CHUNK + 2, pad = new Uint8Array(P * P * P);
    let any = 0;
    for (let z = -1; z <= CHUNK; z++) for (let y = -1; y <= CHUNK; y++) for (let x = -1; x <= CHUNK; x++) {
      any |= pad[x + 1 + P * (y + 1 + P * (z + 1))] = read(cx * CHUNK + x, cy * CHUNK + y, cz * CHUNK + z);
    }
    if (!any) return null;
    const m = meshChunk(pad, CHUNK);
    if (!m.indices.length) return null;
    for (let i = 0; i < m.positions.length; i += 3) {
      m.positions[i]! += cx * CHUNK; m.positions[i + 1]! += cy * CHUNK; m.positions[i + 2]! += cz * CHUNK;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(m.uvs, 2));
    g.setAttribute('color', new THREE.BufferAttribute(m.colors, 3));
    g.setIndex(new THREE.BufferAttribute(m.indices, 1));
    g.computeBoundingSphere();
    return g;
  }

  private build(read: (x: number, y: number, z: number) => number, material: THREE.Material, seat?: (g: THREE.BufferGeometry) => void) {
    for (let cz = 0; cz * CHUNK < D; cz++) for (let cy = 0; cy * CHUNK < H + 8; cy++) for (let cx = 0; cx * CHUNK < W; cx++) {
      const g = this.chunkMesh(read, cx, cy, cz);
      if (!g) continue;
      seat?.(g);
      const mesh = new THREE.Mesh(g, material);
      if (seat) mesh.frustumCulled = false;
      this.group.add(mesh);
    }
  }

  private mesh() {
    this.build((x, y, z) => this.at(x, y, z), this.alive(new THREE.MeshBasicMaterial({ map: this.atlas, vertexColors: true })));
  }

  alive<T extends THREE.Material>(material: T, vertex = '', glow = 0): T {
    material.customProgramCacheKey = () => `nuez-${vertex.length}-${glow}-${material.type}`;
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, this.uniforms);
      const head = `uniform sampler2D uLife; uniform vec2 uLifeSize; uniform vec4 uHero; uniform vec4 uWaves[4]; uniform vec3 uEye; uniform float uDawn, uTime, uBridge, uCrown; varying vec3 vLand;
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
        float life = max(smoothstep(0.02, 0.85, lifeAt(cell)), 0.0);
        vec3 pigment = gl_FragColor.rgb;
        float lum = dot(pigment, vec3(0.3, 0.55, 0.15));
        float near = 1.0 - smoothstep(0.5, uHero.w, distance(vLand, uHero.xyz));
        vec3 asleep = lum * mix(vec3(0.13, 0.19, 0.44), vec3(0.34, 0.40, 0.62), uDawn) + vec3(0.002, 0.003, 0.010);
        asleep += mix(vec3(lum), pigment, 0.65) * vec3(1.35, 0.95, 0.52) * near * near * 0.9;
        float deep = smoothstep(${(BASE - 9).toFixed(1)}, ${BASE.toFixed(1)}, vLand.y);
        vec3 awake = pigment * mix(vec3(1.18, 1.12, 1.02), vec3(1.65, 1.48, 1.22), uDawn) + pigment * vec3(0.5, 0.35, 0.12) * near;
        awake *= mix(0.45, 1.0, deep);
        asleep *= mix(0.3, 1.0, deep);
        vec3 c = mix(asleep, awake, life);
        for (int i = 0; i < 4; i++) {
          float d = distance(vLand.xz, uWaves[i].xy) - uWaves[i].z;
          float ring = exp(-d * d * 2.2) + 0.22 * exp(-max(0.0, -d) * 0.55) * step(d, 0.0);
          c += (pigment * 1.4 + vec3(0.10, 0.07, 0.03)) * vec3(1.5, 1.15, 0.62) * ring * uWaves[i].w * deep;
        }
        gl_FragColor.rgb = c + pigment * ${glow.toFixed(2)} * life;`);
    };
    return material;
  }

  private water() {
    const spots: number[] = [], index: number[] = [];
    const quad = (a: number[], b: number[], c: number[], d: number[]) => {
      const v = spots.length / 3;
      spots.push(...a, ...b, ...c, ...d);
      index.push(v, v + 1, v + 2, v, v + 2, v + 3);
    };
    for (let z = RIVER.z0 - 2; z < RIVER.z1 + 2; z++) for (let x = 0; x < W; x++) {
      if (this.heights[x + W * z] !== BASE - 4) continue;
      quad([x, WATER, z + 1], [x + 1, WATER, z + 1], [x + 1, WATER, z], [x, WATER, z]);
      for (const s of [0, 1]) if ((this.heights[x + (s ? 1 : -1) + W * z] ?? -1) < 0) {
        const px = x + s;
        for (let y = 0; y < 12; y++) quad([px, WATER - y - 1, z + (s ? 1 : 0)], [px, WATER - y - 1, z + (s ? 0 : 1)], [px, WATER - y, z + (s ? 0 : 1)], [px, WATER - y, z + (s ? 1 : 0)]);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
    g.setIndex(index);
    const m = new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: this.uniforms,
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 p; uniform sampler2D uLife; uniform vec2 uLifeSize; uniform vec4 uHero; uniform vec4 uWaves[4]; uniform float uDawn, uTime;
        float h(vec2 c){ return fract(sin(dot(c, vec2(12.98, 78.23))) * 43758.5); }
        void main(){
          float life = smoothstep(.02, .85, texture2D(uLife, p.xz / uLifeSize).r);
          float fall = step(p.y, ${(WATER - 0.02).toFixed(2)});
          vec2 q = fall > .5 ? vec2(p.z * 4., p.y * 2. + uTime * 7.) : vec2(p.x * 2. - uTime * 1.5 * sign(p.x - 36.), p.z * 4.);
          float foam = step(.86, h(floor(q))) ;
          float glint = step(.965, h(floor(p.xz * 4.) + floor(uTime * 1.4)));
          vec3 cold = vec3(.014,.026,.07) + vec3(.03,.045,.08) * foam;
          vec3 warm = mix(vec3(.03,.22,.34), vec3(.10,.42,.52), uDawn) + vec3(.18,.28,.28) * foam + vec3(.8,.7,.4) * glint * (1. - fall);
          vec3 c = mix(cold, warm, life);
          float near = 1. - smoothstep(.5, uHero.w, distance(p, uHero.xyz));
          c += vec3(.35,.22,.08) * near * near;
          for (int i = 0; i < 4; i++) { float d = distance(p.xz, uWaves[i].xy) - uWaves[i].z; c += vec3(.5,.4,.2) * exp(-d * d * 2.) * uWaves[i].w; }
          float fade = fall > .5 ? smoothstep(${(WATER - 11).toFixed(1)}, ${WATER.toFixed(1)}, p.y) : 1.;
          gl_FragColor = vec4(c, .86 * fade);
          #include <colorspace_fragment>
        }`,
    });
    this.group.add(new THREE.Mesh(g, m));
  }

  private grown(read: (x: number, y: number, z: number) => number, seat: (x: number, y: number, z: number) => [number, number, number, number], uniform: 'uBridge' | 'uCrown') {
    const material = this.alive(new THREE.MeshBasicMaterial({ map: this.atlas, vertexColors: true }),
      `float open = clamp((${uniform} - seat.w) * 6.0, 0.0, 1.0); open = open * (1.0 + 0.5 * sin(open * 3.14159)); transformed = mix(seat.xyz, transformed, open);${uniform === 'uCrown' ? 'transformed.x += 0.06 * sin(uTime * 1.3 + seat.y + seat.x * 0.4);' : ''}`);
    this.build(read, material, g => {
      const p = g.getAttribute('position'), seats = new Float32Array(p.count * 4);
      for (let i = 0; i < p.count; i += 4) {
        let x = 0, y = 0, z = 0;
        for (let k = 0; k < 4; k++) { x += p.getX(i + k) / 4; y += p.getY(i + k) / 4; z += p.getZ(i + k) / 4; }
        const s = seat(x, y, z);
        for (let k = 0; k < 4; k++) seats.set(s, (i + k) * 4);
      }
      g.setAttribute('seat', new THREE.BufferAttribute(seats, 4));
    });
  }

  private bridge() {
    const z0 = RIVER.z0 - 2, z1 = RIVER.z1 + 1;
    const inside = (x: number, z: number) => z >= z0 && z <= z1 && Math.abs(x + 0.5 - spine(z)) < 2.1;
    this.grown((x, y, z) => {
      if (x < 0 || z < 0 || x >= W || z >= D || !inside(x, z) || this.heights[x + W * z]! >= BASE) return AIR;
      const side = Math.abs(x + 0.5 - spine(z)) > 1.2;
      if (y === BASE - 1) return (x + z) % 3 ? MAT.root! : MAT.rootbark!;
      return y === BASE - 2 && side && z % 2 ? MAT.rootbark! : AIR;
    }, (x, y, z) => [x, y - 2, z, 0.82 * (z1 + 1 - z) / (z1 - z0 + 1)], 'uBridge');
  }

  private readonly blobs = [[0, 2, 0, 6.5], [6, 0, 1, 4.6], [-6, 1, 2, 4.8], [1, 0, -6, 4.6], [-2, 1.5, 6, 4.6], [5, 2, -5, 3.8], [-5, 0, -4, 4]] as const;

  private crown() {
    const cy = this.top(TREE.x, TREE.z) + 15, rng = new Rng(77);
    const blobs = this.blobs.map(b => [TREE.x + b[0], cy + b[1], TREE.z + b[2], b[3]] as const);
    const rough = new Float32Array(4096).map(() => rng.range(-0.8, 0.5));
    this.grown((x, y, z) => {
      if (Math.abs(x - TREE.x) > 13 || Math.abs(z - TREE.z) > 13 || y < cy - 6 || y > cy + 10) return AIR;
      for (const [bx, by, bz, r] of blobs) {
        const d = Math.hypot(x - bx, (y - by) * 1.35, z - bz) + rough[(x * 31 + y * 17 + z * 57) & 4095]!;
        if (d < r) return (x * 5 + y * 3 + z * 7) % 13 === 0 ? MAT.youngleaf! : (x + y * 2 + z) % 9 === 0 ? MAT.skyleaf! : MAT.leaves!;
      }
      return AIR;
    }, (x, y, z) => [TREE.x + (x - TREE.x) * 0.3, cy - 3 + (y - cy) * 0.2, TREE.z + (z - TREE.z) * 0.3, 0.82 * Math.min(1, Math.hypot(x - TREE.x, y - cy, z - TREE.z) / 14)], 'uCrown');
  }

  private blossom() {
    const cy = this.top(TREE.x, TREE.z) + 15, rng = new Rng(51), n = 1500;
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.alive(new THREE.MeshBasicMaterial(), 'transformed *= clamp((uCrown - 0.72 - 0.2 * fract(instanceMatrix[3].x * 7.3)) * 9.0, 0.0, 1.0) * (1.0 + 0.1 * sin(uTime * 2.0 + instanceMatrix[3].z * 3.0));', 0), n);
    const o = new THREE.Object3D(), c = new THREE.Color(), tones = ['path.milagros.glow', 'light.gold', 'path.milagros.base', 'path.milagros.glow', 'bone.dim'] as const;
    for (let i = 0; i < n; i++) {
      const [bx, by, bz, r] = this.blobs[i % this.blobs.length]!, a = rng.range(0, Math.PI * 2), v = rng.range(-0.55, 1);
      const k = (r + 0.15) * Math.sqrt(1 - v * v);
      const px = bx + Math.cos(a) * k, py = by + v * (r + 0.15) / 1.35, pz = bz + Math.sin(a) * k;
      const buried = this.blobs.some(([cx, dy, cz, q]) => Math.hypot(px - cx, (py - dy) * 1.35, pz - cz) < q - 0.3);
      o.position.set(TREE.x + px, cy + py, TREE.z + pz);
      o.scale.setScalar(buried ? 0 : rng.range(0.35, 0.75));
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, c.set(pal(rng.pick(tones))));
    }
    mesh.frustumCulled = false;
    this.group.add(mesh);
  }

  top(x: number, z: number) {
    const a = Math.floor(x), b = Math.floor(z);
    if (a < 0 || b < 0 || a >= W || b >= D) return BASE;
    const h = this.heights[a + W * b]!;
    if (h === BASE - 4 && this.bridged) return BASE;
    return h < 0 ? BASE : h;
  }

  free(a: number, b: number) {
    if (a < 0 || b < 0 || a >= W || b >= D) return false;
    if (this.gated && b <= BIG.z + 3 ) return false;
    const h = this.heights[a + W * b]!;
    if (h < 0) return false;
    if (h === BASE - 4) return this.bridged && Math.abs(a + 0.5 - spine(b)) < 1.9;
    return !this.blocked[a + W * b];
  }

  openBridge() { this.bridged = true; }

  lifeOf(x: number, z: number) { return (this.life[Math.floor(x * 2) + W * 2 * Math.floor(z * 2)] ?? 0) / 255; }

  paint(x: number, z: number, r: number) {
    const a0 = Math.max(0, Math.floor((x - r) * 2)), a1 = Math.min(W * 2 - 1, Math.ceil((x + r) * 2));
    const b0 = Math.max(0, Math.floor((z - r) * 2)), b1 = Math.min(D * 2 - 1, Math.ceil((z + r) * 2));
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) {
      const i = a + W * 2 * b;
      if (this.target[i] || Math.hypot(a / 2 + 0.25 - x, b / 2 + 0.25 - z) > r) continue;
      this.target[i] = 1;
      this.growing.add(i);
    }
  }

  painted() { let n = 0; for (const v of this.target) n += v; return n / this.target.length; }

  update(dt: number) {
    if (!this.growing.size) return;
    const step = Math.max(1, Math.round(255 * dt / 0.55));
    for (const i of this.growing) {
      const v = Math.min(255, this.life[i]! + step);
      this.life[i] = v;
      if (v === 255) this.growing.delete(i);
    }
    this.lifeTexture.needsUpdate = true;
  }

  route(x: number, z: number, tx: number, tz: number): { x: number; z: number }[] {
    const start = Math.floor(x) + W * Math.floor(z), from = new Int32Array(W * D).fill(-1), cost = new Float32Array(W * D).fill(Infinity);
    const buckets: number[][] = [[start]];
    cost[start] = 0;
    let best = start, near = Math.hypot(Math.floor(x) + 0.5 - tx, Math.floor(z) + 0.5 - tz);
    for (let k = 0; k < buckets.length; k++) for (const i of buckets[k] ?? []) {
      const c = cost[i]!;
      if (Math.floor(c) !== k) continue;
      const a = i % W, b = (i - a) / W, d = Math.hypot(a + 0.5 - tx, b + 0.5 - tz);
      if (d < near - 1e-3) { near = d; best = i; }
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) {
        if (!u && !v) continue;
        if (!this.pass(a, b, a + u, b + v) || (u && v && (!this.pass(a, b, a + u, b) || !this.pass(a, b, a, b + v)))) continue;
        const j = a + u + W * (b + v), n = c + (u && v ? 1.4142 : 1);
        if (n >= cost[j]! - 1e-4) continue;
        cost[j] = n; from[j] = i;
        (buckets[Math.floor(n)] ??= []).push(j);
      }
    }
    const cells: { x: number; z: number }[] = [];
    for (let i = best; i >= 0 && i !== start; i = from[i]!) cells.unshift({ x: i % W + 0.5, z: Math.floor(i / W) + 0.5 });
    if (near < 0.75) { if (cells.length) cells.pop(); cells.push({ x: tx, z: tz }); }
    const out: { x: number; z: number }[] = [];
    let at = { x, z };
    for (let i = 0; i < cells.length;) {
      let far = i;
      for (let j = cells.length - 1; j > i; j--) if (this.clear(at, cells[j]!)) { far = j; break; }
      at = cells[far]!;
      out.push(at);
      i = far + 1;
    }
    return out;
  }

  private pass(a: number, b: number, c: number, d: number) {
    return this.free(c, d) && Math.abs(this.top(a, b) - this.top(c, d)) <= 1;
  }

  clear(p: { x: number; z: number }, q: { x: number; z: number }) {
    const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) * 5);
    let a = Math.floor(p.x), b = Math.floor(p.z);
    for (let i = 1; i <= n; i++) {
      const c = Math.floor(p.x + (q.x - p.x) * i / n), d = Math.floor(p.z + (q.z - p.z) * i / n);
      if (c === a && d === b) continue;
      if (!this.pass(a, b, c, d) || (c !== a && d !== b && (!this.pass(a, b, c, b) || !this.pass(a, b, a, d)))) return false;
      a = c; b = d;
    }
    return true;
  }
}
