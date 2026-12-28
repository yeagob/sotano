import * as THREE from 'three';
import type { DreamFrame } from '../content/dream-intro';
import type { MorningFrame } from '../content/morning';
import { AIR, MAT } from '../content/materials';
import { pal, type PalToken } from '../content/palette';
import { VIGIL_FACE } from '../content/presences/vigil-light';
import { meshChunk } from '../world/mesher';
import { ambientAt, brightnessMultiplier } from './brightness';
import { FACES } from '../world/mesher';
import { Cosmos } from './cosmos';
import { Crumble, CRUMBLE_S } from './crumble';
import { Batch, solidMaterial } from './room-dressing';
import { createLightStore, moodOf, RoomLight } from './room-light';
import { VigilFlame } from './vigil-flame';

const W = 7, D = 8, H = 4, CEILING = 5, SIZE = 10;
const SHELF = 1.85;
const FIGURE = 0.36;
const LAMP = new THREE.Vector3(W - 0.42, SHELF + VIGIL_FACE * FIGURE, 3.9);
const GOAL = new THREE.Vector3(0.75, -0.35, -3.6);
const HALO = 0.22;
const DAY_AMBIENT = 0.62;
const DAY_ENERGY = 1;
const DAY_FLOOR = 9;
const RISE = 30;
const SKY_PITCH = 1.12;
const SKY_YAW = 0.63;
const SKYWARD = new THREE.Vector3(-Math.sin(SKY_YAW) * Math.cos(SKY_PITCH + 0.2), Math.sin(SKY_PITCH + 0.2), -Math.cos(SKY_YAW) * Math.cos(SKY_PITCH + 0.2));

function looseBlocks(): THREE.BufferGeometry {
  const P = 3, shapes = new Map([MAT.loam!, MAT.fencewood!].map(m => {
    const padded = new Uint8Array(P * P * P).fill(AIR);
    padded[1 + P * (1 + P)] = m;
    return [m, meshChunk(padded, 1)] as const;
  }));
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  for (let z = 0; z < D + 2; z++) for (let y = 0; y < CEILING + 2; y++) for (let x = 0; x < W + 2; x++) {
    const block = shellAt(x, y, z);
    if (block === undefined) continue;
    const m = shapes.get(block)!, from = pos.length / 3;
    for (let i = 0; i < m.positions.length; i += 3) pos.push(m.positions[i]! + x - 1, m.positions[i + 1]! + y - 1, m.positions[i + 2]! + z - 1);
    uv.push(...m.uvs);
    col.push(...m.colors);
    for (const i of m.indices) idx.push(from + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

function shellAt(x: number, y: number, z: number): number | undefined {
  const side = x === 0 || x === W + 1 || z === 0;
  if (!side && y !== 0 && y !== CEILING + 1 && z !== D + 1) return undefined;
  return side && y > 0 && y <= H ? MAT.loam! : MAT.fencewood!;
}

function blocks(): THREE.BufferGeometry {
  const P = SIZE + 2, padded = new Uint8Array(P * P * P).fill(AIR);
  for (let z = 0; z < D + 2; z++) for (let y = 0; y < CEILING + 2; y++) for (let x = 0; x < W + 2; x++) {
    const block = shellAt(x, y, z);
    if (block !== undefined) padded[(x + 1) + P * ((y + 1) + P * (z + 1))] = block;
  }
  const m = meshChunk(padded, SIZE), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(m.uvs, 2));
  g.setAttribute('color', new THREE.BufferAttribute(m.colors, 3));
  g.setIndex(new THREE.BufferAttribute(m.indices, 1));
  return g.translate(-1, -1, -1);
}

function furniture(): THREE.BufferGeometry {
  const b = new Batch(FACES.map(f => f.shade));
  for (const z of [0.6, 2.4, 4.2, 6]) b.box(0, 3.72, z, W, 4, z + 0.3, 'mat.crate.dark');
  b.box(3.35, 3.6, 0, 3.65, 3.99, D, 'mat.crate.base');
  b.box(4, 0, 0, 4.15, 3.05, 0.12, 'mat.crate.dark');
  b.box(5.75, 0, 0, 5.9, 3.05, 0.12, 'mat.crate.dark');
  b.box(4, 2.9, 0, 5.9, 3.05, 0.12, 'mat.crate.dark');
  b.box(0, 1.3, 2.2, 0.14, 3.3, 2.34, 'mat.crate.dark');
  b.box(0, 1.3, 4.26, 0.14, 3.3, 4.4, 'mat.crate.dark');
  b.box(0, 1.2, 2.1, 0.24, 1.34, 4.5, 'mat.crate.base');
  b.box(0, 3.2, 2.2, 0.14, 3.34, 4.4, 'mat.crate.dark');
  b.box(0, 1.3, 3.25, 0.1, 3.3, 3.35, 'mat.crate.dark');
  b.box(0, 2.2, 2.2, 0.1, 2.3, 4.4, 'mat.crate.dark');
  const top = SHELF;
  b.box(W - 0.8, top - 0.1, LAMP.z - 0.7, W, top, LAMP.z + 0.7, 'mat.crate.base');
  b.box(W - 0.62, top, LAMP.z - 0.62, W - 0.12, top + 0.12, LAMP.z - 0.3, 'life.empty');
  b.box(W - 0.58, top + 0.12, LAMP.z - 0.6, W - 0.16, top + 0.22, LAMP.z - 0.32, 'mat.slate.base');
  const quilt: PalToken[] = ['mat.slate.base', 'mat.wetbrick.base', 'mat.slate.dark'];
  for (let i = 0; i < 8; i++) for (let k = 0; k < 6; k++) {
    const h = 0.42 + 0.16 * Math.sin(i * 0.9 + 0.6) * Math.sin(k * 0.8 + 0.4);
    b.box(2.1 + i * 0.35, 0, 3 + k * 0.35, 2.45 + i * 0.35, h, 3.35 + k * 0.35, quilt[(i + 2 * k) % 3]!);
  }
  return b.geometry();
}

function doorLeaf(): THREE.BufferGeometry {
  const b = new Batch(FACES.map(f => f.shade));
  b.box(0, 0, 0, 1.6, 2.9, 0.1, 'mat.crate.base');
  b.box(0.18, 1.6, 0.1, 1.42, 2.7, 0.14, 'mat.crate.dark');
  b.box(0.18, 0.2, 0.1, 1.42, 1.4, 0.14, 'mat.crate.dark');
  b.box(1.4, 1.45, 0.1, 1.5, 1.57, 0.22, 'light.gold');
  return b.geometry();
}

function morning(): THREE.BufferGeometry {
  const b = new Batch();
  b.box(0, 1.34, 2.3, 0.03, 3.2, 4.3, 'sky.day', true);
  b.box(0.03, 1.34, 2.3, 0.04, 1.8, 4.3, 'sky.horizon', true);
  b.box(0.04, 2.5, 2.5, 0.05, 2.64, 3.1, 'sky.albedo', true);
  b.box(0.04, 2.64, 2.65, 0.05, 2.76, 2.95, 'sky.albedo', true);
  b.box(0.04, 2.86, 3.6, 0.05, 2.98, 4.15, 'sky.albedo', true);
  return b.geometry();
}

function beyond(): THREE.BufferGeometry {
  const b = new Batch();
  b.box(4.15, 0, 0.01, 5.75, 2.9, 0.03, 'light.hot', true);
  b.box(0, 1.34, 2.3, 0.03, 3.2, 4.3, 'cold.deep', true);
  for (const [y, z] of [[1.7, 2.6], [2.9, 2.95], [2.55, 3.7], [3, 4.1], [1.9, 3.95], [2.75, 2.5]] as const) b.box(0.03, y, z, 0.05, y + 0.05, z + 0.05, 'bone.paper', true);
  return b.geometry();
}

function flameGeometry(): THREE.BufferGeometry {
  const b = new Batch(), t = 1 / 16;
  b.box(-2 * t, 0, -2 * t, 2 * t, 2 * t, 2 * t, 'light.ember', true);
  b.box(-t, t, -t, 2 * t, 5 * t, t, 'light.hot', true);
  b.box(t, 2 * t, -t, 3 * t, 4 * t, 0, 'light.core', true);
  b.box(-t, 5 * t, 0, t, 7 * t, t, 'light.ember', true);
  b.box(-2 * t, 6 * t, 0, 0, 8 * t, t, 'light.ember', true);
  b.box(-3 * t, t, 0, -t, 4 * t, t, 'light.ember', true);
  return b.geometry();
}

const LIDS = {
  vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    varying vec2 vAt;
    uniform vec3 ink;
    uniform float lids, veil;
    void main() {
      float x = (vAt.x - 0.5) / 0.62;
      float curve = max(0.0, 1.0 - x * x);
      float up = vAt.y - 0.46;
      float reach = up > 0.0 ? 0.744 * lids * curve : 0.5425 * lids * curve;
      float soft = 0.012 + 0.055 * lids;
      float open = lids <= 0.002 ? 0.0 : 1.0 - smoothstep(reach - soft, reach + soft, abs(up));
      open = mix(open, 1.0, smoothstep(0.97, 1.0, lids));
      gl_FragColor = vec4(ink, max(1.0 - open, 0.0) * veil);
      #include <colorspace_fragment>
    }`,
};

const HALO_SHADER = {
  vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    varying vec2 vAt;
    uniform vec3 near, far;
    uniform float power;
    void main() {
      float r = length(vAt);
      float inner = clamp(1.0 - r / 0.35, 0.0, 1.0), outer = clamp((1.0 - r) / 0.65, 0.0, 1.0);
      vec3 tint = mix(far, near, inner);
      gl_FragColor = vec4(tint, mix(0.12 * outer, 0.34, inner) * power);
      #include <colorspace_fragment>
    }`,
};

export class DreamBedroom {
  private readonly room = new THREE.Scene();
  private readonly overlay = new THREE.Scene();
  private readonly flames = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(75, 1, 0.03, 60);
  private readonly still = new THREE.PerspectiveCamera(75, 1, 0.03, 60);
  private readonly light: RoomLight;
  private readonly store = createLightStore();
  private readonly leaf: THREE.Mesh;
  private readonly figure: VigilFlame;
  private readonly lampHalo: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly flame: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly halo: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly lids: THREE.ShaderMaterial;
  private readonly door;
  private readonly lamp;
  private readonly window;
  private readonly from = new THREE.Vector3();
  private readonly tilt = new THREE.Quaternion();
  private readonly upright = new THREE.Quaternion();
  private readonly ambient: number;
  private last = 0;
  private readonly pieces: Crumble[] = [];
  private readonly inside = new THREE.Group();
  private readonly cosmos: Cosmos | null;

  constructor(atlas: THREE.Texture, brightness: number, private readonly calm: boolean, private readonly day = false) {
    this.light = new RoomLight(1e9, this.store);
    this.ambient = day ? DAY_AMBIENT : ambientAt(moodOf(0).ambient, brightnessMultiplier(brightness));
    this.light.setFloor(0, [{ id: 1, floor: day ? DAY_FLOOR : 0, x0: 0, z0: 0, x1: W, z1: D, y0: 0, y1: H }]);
    this.door = this.light.addSource(1, 4.9, 1.9, 0.6);
    this.lamp = this.light.addSource(1, LAMP.x - 0.1, LAMP.y + 0.05, LAMP.z);
    this.window = this.light.addSource(1, 0.7, 2.4, 3.3);
    const wall = new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true, fog: false }), wood = solidMaterial();
    this.light.attach(wall, true);
    this.light.attach(wood, true);
    this.leaf = new THREE.Mesh(doorLeaf(), wood);
    this.leaf.position.set(4.15, 0, 0.05);
    this.figure = new VigilFlame(this.room);
    this.lampHalo = this.glow();
    this.lampHalo.visible = !day;
    this.inside.add(new THREE.Mesh(day ? looseBlocks() : blocks(), wall), new THREE.Mesh(furniture(), wood), new THREE.Mesh(day ? morning() : beyond(), solidMaterial()), this.leaf);
    this.room.add(this.inside, this.lampHalo, new THREE.HemisphereLight(undefined, undefined, 1.6));
    this.cosmos = day ? new Cosmos(SKYWARD) : null;
    if (day) for (const [i, o] of this.inside.children.entries()) this.pieces.push(new Crumble((o as THREE.Mesh).geometry, { x: W / 2, z: D / 2, top: CEILING }, i * 1000));
    this.lids = new THREE.ShaderMaterial({
      ...LIDS, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { ink: { value: new THREE.Color(pal('ink.void')) }, lids: { value: 0 }, veil: { value: 1 } },
    });
    const cover = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.lids);
    cover.frustumCulled = false;
    this.overlay.add(cover);
    this.flame = new THREE.Mesh(flameGeometry(), solidMaterial());
    this.flame.material.transparent = true;
    this.halo = this.glow();
    this.flames.add(this.flame, this.halo);
  }

  private glow() {
    return new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      ...HALO_SHADER, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { near: { value: new THREE.Color(pal('light.hot')) }, far: { value: new THREE.Color(pal('light.ember')) }, power: { value: 0 } },
    }));
  }

  private breathe(m: THREE.Mesh, t: number, size: number) {
    if (this.calm) { m.scale.setScalar(size); return; }
    m.scale.set(size * (1 + 0.05 * Math.sin(t * 5.1)), size * (1 + 0.09 * Math.sin(t * 7.3 + 1)), size);
  }

  private pose(t: number, turn: number, aspect: number, rise = 0) {
    const breath = this.calm ? 0 : Math.sin(t * 1.75) * 0.014;
    for (const c of [this.camera, this.still]) {
      c.fov = aspect > 2 ? 66 : 75;
      c.aspect = aspect;
      c.updateProjectionMatrix();
    }
    const up = Math.min(1, rise * 2.5), level = 0.74 + breath * 0.6 - 0.24 * Math.abs(turn);
    this.camera.position.set(3.5, 0.95 + breath + RISE * rise, 6.9);
    this.camera.rotation.set(level + (SKY_PITCH - level) * up, -0.02 - 0.62 * turn, -0.13 * turn * (1 - up), 'YXZ');
    this.camera.updateMatrixWorld();
  }

  private haloAt(m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>, depth: number, size: number, power: number) {
    m.scale.setScalar(size * 2 * Math.tan(THREE.MathUtils.degToRad(this.still.fov / 2)) * depth);
    m.material.uniforms.power!.value = power;
  }

  render(renderer: THREE.WebGLRenderer, t: number, f: DreamFrame & Partial<MorningFrame>, aspect: number, eye: THREE.PerspectiveCamera, seat: THREE.Vector3 | null) {
    this.pose(t, f.turn, aspect, f.rise);
    if (f.bedroom) {
      this.leaf.rotation.y = -(0.03 + 0.97 * f.door) * 1.05;
      if (f.door === 0) this.leaf.rotation.y = 0;
      const flicker = this.calm ? 1 : 1 + 0.07 * Math.sin(t * 7.3 + 1);
      this.door.energy = 1.25 * f.door;
      this.lamp.energy = this.day ? 0 : 0.42 * flicker;
      this.window.energy = this.day ? DAY_ENERGY : 0;
      this.light.update(3.5, 0.9, 5.5);
      this.store.mood.x = this.ambient;
      this.figure.update(this.calm ? 0 : t - this.last, { x: LAMP.x, y: SHELF, z: LAMP.z, face: -0.75 }, this.day ? 0 : FIGURE);
      this.last = t;
      this.lampHalo.position.set(LAMP.x, LAMP.y + 0.1, LAMP.z);
      this.lampHalo.quaternion.copy(this.camera.quaternion);
      this.haloAt(this.lampHalo, this.lampHalo.position.distanceTo(this.camera.position), HALO, 0.8);
      renderer.setClearColor(pal('ink.void'));
      renderer.clear();
      const apart = f.apart ?? 0;
      if (apart > 0) this.cosmos?.render(renderer, this.camera, f.rise ?? 0);
      this.inside.visible = apart < CRUMBLE_S;
      if (this.inside.visible) for (const p of this.pieces) p.set(apart);
      renderer.render(this.room, this.camera);
      renderer.clearDepth();
    }
    (this.lids.uniforms.ink!.value as THREE.Color).setHex(pal(f.glow ? 'light.core' : 'ink.void'));
    const calm = this.calm && !this.day;
    this.lids.uniforms.lids!.value = calm ? (f.bedroom ? 1 : 0) : f.lids;
    this.lids.uniforms.veil!.value = calm && f.bedroom ? 1 - f.lids : f.veil;
    renderer.render(this.overlay, this.still);
    if (f.flame <= 0) return;
    this.from.copy(LAMP).applyMatrix4(this.camera.matrixWorldInverse);
    this.tilt.copy(this.camera.quaternion).invert().slerp(this.upright, f.drift);
    const size = (0.45 + 0.55 * f.drift) * (1 + 0.55 * f.flare), at = this.flame.position.lerpVectors(this.from, GOAL, f.drift);
    if (!this.calm) at.y += 0.04 * Math.sin(t * 1.9) * f.drift;
    if (seat && f.land > 0) {
      const wide = Math.tan(THREE.MathUtils.degToRad(this.still.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(eye.fov / 2));
      this.from.copy(seat).applyMatrix4(eye.matrixWorldInverse);
      this.from.x *= wide;
      this.from.y *= wide;
      at.lerp(this.from, f.land);
      at.y += 0.5 * Math.sin(Math.PI * f.land);
    }
    this.flame.quaternion.copy(this.tilt);
    this.breathe(this.flame, t, size);
    this.flame.material.opacity = f.flame;
    this.halo.position.copy(at);
    this.halo.position.y += 0.22 * size;
    this.haloAt(this.halo, -at.z, HALO + 0.14 * f.flare, (0.8 + 0.5 * f.flare) * f.flame);
    renderer.clearDepth();
    renderer.render(this.flames, this.still);
  }

  dispose() {
    this.cosmos?.dispose();
    this.figure.dispose();
    for (const scene of [this.room, this.overlay, this.flames]) scene.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
  }
}
