import * as THREE from 'three';
import { pal } from '../content/palette';
import type { MoteSpec } from './particles';
import { distributeParticles, MAX_COSMETIC_PARTICLES } from './particle-budget';

const RADIUS = 20;
const LIMIT_PER_MOTION = 28;
const ALLY_STAR_FLOOR = 6;
const PROTECTED_STAR_RESERVE = 16;
const T = 12;
const PRISMA_WHITE = new THREE.Color(pal('cold.white'));
const fract = (value: number) => value - Math.floor(value);
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => { const x = clamp(value); return x * x * (3 - 2 * x); };

interface Prism {
  root: THREE.Object3D;
  tint: THREE.Color;
  width: number;
  height: number;
  maximum: number;
  seed: number;
  time: number;
  amount: number;
  visible: boolean;
  allied: boolean;
  assigned: number;
}

interface Transient {
  live: number;
  visible: number[];
}

function visibleIn(node: THREE.Object3D, scene: THREE.Scene) {
  for (let it: THREE.Object3D | null = node; it; it = it.parent) {
    if (!it.visible) return false;
    if (it === scene) return true;
  }
  return false;
}

export class CosmeticParticles {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly emitters = new Set<Prism>();
  private readonly motes = new Float32Array(MAX_COSMETIC_PARTICLES * T);
  private readonly owners = new Uint32Array(MAX_COSMETIC_PARTICLES);
  private readonly transient = new Map<number, Transient>();
  private readonly demand: number[] = [];
  private readonly shares: number[] = [];
  private readonly identityDemand: number[] = [];
  private readonly identityShares: number[] = [];
  private readonly visible: (Prism | Transient)[] = [];
  private readonly xyz: THREE.BufferAttribute;
  private readonly rgba: THREE.BufferAttribute;
  private readonly form: THREE.BufferAttribute;
  private readonly uploads: readonly { attribute: THREE.BufferAttribute; range: { start: number; count: number } }[];
  private readonly color = new THREE.Color();
  private readonly sphere = new THREE.Sphere();
  private readonly pv = new THREE.Matrix4();
  private readonly frustum = new THREE.Frustum();
  private next = 0;
  private counter = 0;
  private time = 0;
  private capTarget = -1;
  private shownCap = 0;
  private _live = 0;
  private _requested = 0;

  constructor(private readonly scene: THREE.Scene) {
    const geometry = new THREE.BufferGeometry();
    this.xyz = new THREE.BufferAttribute(new Float32Array(MAX_COSMETIC_PARTICLES * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.rgba = new THREE.BufferAttribute(new Float32Array(MAX_COSMETIC_PARTICLES * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.form = new THREE.BufferAttribute(new Float32Array(MAX_COSMETIC_PARTICLES * 2), 2).setUsage(THREE.DynamicDrawUsage);
    this.uploads = [this.xyz, this.rgba, this.form].map(attribute => ({ attribute, range: { start: 0, count: 0 } }));
    geometry.setAttribute('position', this.xyz);
    geometry.setAttribute('moteColor', this.rgba);
    geometry.setAttribute('moteForm', this.form);
    geometry.setDrawRange(0, 0);
    const material = new THREE.ShaderMaterial({
      uniforms: { uHeight: { value: 540 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float uHeight;
        attribute vec4 moteColor;
        attribute vec2 moteForm;
        varying vec4 vColor;
        varying float vKind;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          gl_Position = projectionMatrix * mv;
          vColor = moteColor;
          vKind = moteForm.y;
          float d = max(0.25, -mv.z);
          gl_PointSize = vKind < -0.5
            ? clamp(moteForm.x * projectionMatrix[1][1] * uHeight / d, 1., 10.)
            : clamp(moteForm.x * 4. / max(2., d), 1., 10.);
        }`,
      fragmentShader: `
        varying vec4 vColor;
        varying float vKind;
        void main() {
          vec2 p = gl_PointCoord * 2. - 1.;
          float r = length(p);
          float diamond = 1. - smoothstep(.26, .65, abs(p.x) + abs(p.y));
          float core = 1. - smoothstep(.2, .48, r);
          float star = (1. - smoothstep(.065, .18, min(abs(p.x), abs(p.y))))
            * (1. - smoothstep(.48, .98, max(abs(p.x), abs(p.y))));
          float shape = vKind < -0.5 ? 1. - smoothstep(.66, 1., max(abs(p.x), abs(p.y)))
            : vKind > 1.5 ? max(star, core)
            : clamp(max(diamond * .88, core * .97) + pow(max(0., 1. - r), 3.) * .28, 0., 1.);
          gl_FragColor = vec4(vColor.rgb, vColor.a * shape);
        }`,
    });
    this.points = new THREE.Points(geometry, material);
    this.points.name = 'shared-cosmetic-particles';
    this.points.frustumCulled = false;
    this.points.visible = false;
  }

  get live() { return this._live; }
  get requested() { return this._requested; }
  get emitterCount() { return this.emitters.size; }
  get count() { return this.points.geometry.drawRange.count; }

  register(root: THREE.Object3D, tint: number, width: number, height: number, boss: boolean) {
    const emitter: Prism = { root, tint: new THREE.Color(tint), width, height, maximum: boss ? 52 : 34,
      seed: ++this.counter * .61803398875, amount: 0, time: 0, visible: false, allied: false, assigned: 0 };
    this.emitters.add(emitter);
    return {
      get assigned() { return emitter.assigned; },
      show: (amount: number, time: number, visible: boolean, allied = false) => {
        emitter.amount = amount; emitter.time = time; emitter.visible = visible; emitter.allied = allied;
      },
      dispose: () => { emitter.assigned = 0; this.emitters.delete(emitter); },
    };
  }

  mote(owner: number, m: MoteSpec) {
    owner = owner >>> 0;
    const source = this.transient.get(owner);
    if ((source?.live ?? 0) >= LIMIT_PER_MOTION || !(m.life > 0) || !(m.size > 0)) return false;
    let slot = -1;
    for (let i = 0; i < MAX_COSMETIC_PARTICLES; i++) {
      const j = (this.next + i) % MAX_COSMETIC_PARTICLES;
      if (!(this.motes[j * T + 6]! > 0)) { slot = j; break; }
    }
    if (slot < 0) {
      let crowded = owner, count = (source?.live ?? 0) + 1;
      for (const [id, lane] of this.transient) if (lane.live > count) { crowded = id; count = lane.live; }
      if (crowded === owner) return false;
      let shortest = Infinity;
      for (let j = 0; j < MAX_COSMETIC_PARTICLES; j++) if (this.owners[j] === crowded && this.motes[j * T + 6]! < shortest) {
        slot = j; shortest = this.motes[j * T + 6]!;
      }
      this.expire(slot);
    }
    if (source) source.live++;
    else this.transient.set(owner, { live: 1, visible: [] });
    this.next = (slot + 1) % MAX_COSMETIC_PARTICLES;
    this.owners[slot] = owner;
    this._live++;
    const b = slot * T;
    const a = this.motes;
    this.color.setHex(m.color);
    a[b] = m.x; a[b + 1] = m.y; a[b + 2] = m.z;
    a[b + 3] = m.vx; a[b + 4] = m.vy; a[b + 5] = m.vz;
    a[b + 6] = a[b + 7] = m.life;
    a[b + 8] = m.size;
    a[b + 9] = this.color.r; a[b + 10] = this.color.g; a[b + 11] = this.color.b;
    return true;
  }

  private expire(slot: number) {
    const owner = this.owners[slot]!;
    const lane = this.transient.get(owner)!;
    this.motes[slot * T + 6] = 0;
    if (--lane.live === 0) this.transient.delete(owner);
    this._live--;
  }

  tick(dt: number) {
    if (!(dt > 0 && Number.isFinite(dt))) return;
    this.time += dt;
    if (this.capTarget >= 0) this.shownCap = Math.min(this.capTarget, this.shownCap + MAX_COSMETIC_PARTICLES * 2.5 * dt);
    if (!this._live) return;
    const a = this.motes;
    for (let i = 0; i < MAX_COSMETIC_PARTICLES; i++) {
      const b = i * T, life = a[b + 6]!;
      if (life <= 0) continue;
      if (life <= dt) { this.expire(i); continue; }
      a[b + 6] = life - dt;
      a[b] = a[b]! + a[b + 3]! * dt;
      a[b + 1] = a[b + 1]! + a[b + 4]! * dt;
      a[b + 2] = a[b + 2]! + a[b + 5]! * dt;
    }
  }

  private write(i: number, x: number, y: number, z: number, r: number, g: number, b: number, alpha: number, size: number, kind: number) {
    this.xyz.setXYZ(i, x, y, z);
    this.rgba.setXYZW(i, r, g, b, alpha);
    this.form.setXY(i, size, kind);
  }

  private publish(count: number) {
    this.points.geometry.setDrawRange(0, count);
    this.points.visible = count > 0;
    if (!count) return;
    if (!this.points.parent) this.scene.add(this.points);
    for (const upload of this.uploads) {
      const { attribute, range } = upload;
      range.count = count * attribute.itemSize;
      attribute.updateRanges[0] = range;
      attribute.updateRanges.length = 1;
      attribute.needsUpdate = true;
    }
  }

  present(camera: THREE.Camera, heightPx: number, cap: number, hardSpare = cap, reducedMotion = false) {
    if (this.capTarget < 0 || cap < this.shownCap) this.shownCap = cap;
    this.capTarget = cap;
    this.visible.length = 0;
    this.demand.length = 0;
    this.identityDemand.length = 0;
    this._requested = 0;
    if (hardSpare <= 0 || !this.emitters.size && !this._live) {
      for (const e of this.emitters) e.assigned = 0;
      this.publish(0);
      return;
    }
    camera.updateWorldMatrix(true, false);
    this.frustum.setFromProjectionMatrix(this.pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const cameraPos = camera.matrixWorld.elements, eyeX = cameraPos[12]!, eyeZ = cameraPos[14]!;
    for (const e of this.emitters) {
      e.assigned = 0;
      if (!e.visible || (!e.allied && (e.amount <= .025 || reducedMotion)) || !visibleIn(e.root, this.scene)) continue;
      e.root.updateWorldMatrix(true, false);
      const m = e.root.matrixWorld.elements;
      const radius = Math.max(e.width, e.height) * 1.8 * e.root.matrixWorld.getMaxScaleOnAxis();
      if (Math.hypot(m[12]! - eyeX, m[14]! - eyeZ) > RADIUS + radius) continue;
      this.sphere.center.set(m[12]!, m[13]! + radius * .25, m[14]!);
      this.sphere.radius = radius;
      if (!this.frustum.intersectsSphere(this.sphere)) continue;
      const want = reducedMotion ? ALLY_STAR_FLOOR : Math.max(e.allied ? ALLY_STAR_FLOOR : 0, Math.ceil(e.maximum * clamp(e.amount)));
      this.demand.push(want);
      this.identityDemand.push(e.allied ? 1 : 0);
      this.visible.push(e);
      this._requested += want;
    }
    if (this._live && !reducedMotion) {
      for (const lane of this.transient.values()) lane.visible.length = 0;
      const a = this.motes;
      for (let i = 0; i < MAX_COSMETIC_PARTICLES; i++) {
        const b = i * T;
        if (!(a[b + 6]! > 0) || Math.hypot(a[b]! - eyeX, a[b + 2]! - eyeZ) > RADIUS) continue;
        this.sphere.center.set(a[b]!, a[b + 1]!, a[b + 2]!);
        this.sphere.radius = a[b + 8]!;
        if (this.frustum.intersectsSphere(this.sphere)) this.transient.get(this.owners[i]!)!.visible.push(i);
      }
      for (const lane of this.transient.values()) if (lane.visible.length) {
        this.demand.push(lane.visible.length);
        this.identityDemand.push(0);
        this.visible.push(lane);
        this._requested += lane.visible.length;
      }
    }
    const start = Math.floor(this.time / 1.7);
    const identity = distributeParticles(this.identityDemand, Math.min(PROTECTED_STAR_RESERVE, hardSpare), start, this.identityShares);
    const total = Math.min(MAX_COSMETIC_PARTICLES, Math.floor(hardSpare), Math.max(this.shownCap, identity));
    for (let i = 0; i < this.demand.length; i++) this.demand[i] = this.demand[i]! - this.identityShares[i]!;
    distributeParticles(this.demand, total - identity, start, this.shares);
    this.points.material.uniforms.uHeight!.value = heightPx;
    let n = 0;
    for (let i = 0; i < this.visible.length; i++) {
      const source = this.visible[i]!, share = this.shares[i]! + this.identityShares[i]!;
      if ('root' in source) {
        source.assigned = share;
        const m = source.root.matrixWorld.elements, p = source.amount, t = reducedMotion ? 0 : source.time;
        const tint = source.allied ? PRISMA_WHITE : source.tint;
        const phase = smooth((p - .02) / .17);
        for (let j = 0; j < share; j++) {
          const seed = j + source.seed * 13, a = seed * 2.39996323;
          const z = fract(seed * .381966), at = a + t * (.62 + z * .45);
          const y = fract(seed * .61803398875 + t * (.26 + z * .15));
          const life = Math.sin(y * Math.PI), rad = (.70 + z * .55 + life * .17) * source.width;
          const px = Math.cos(at) * rad * .84, py = (y * .87 + .08) * source.height, pz = Math.sin(at) * rad * .60;
          const alpha = source.allied
            ? (.58 + life * .42) * (.84 + .16 * Math.sin(t * 2 + a))
            : phase * smooth((p - z * .42) / (.65 - z * .07)) * (.28 + life * .72) * (.78 + .22 * Math.sin(t * 2 + a));
          const kind = source.allied ? 2 : 0;
          const size = kind === 2 ? 5 + z * 5 : 2.5 + z * 3.5;
          this.write(n++, m[0]! * px + m[4]! * py + m[8]! * pz + m[12]!, m[1]! * px + m[5]! * py + m[9]! * pz + m[13]!,
            m[2]! * px + m[6]! * py + m[10]! * pz + m[14]!, tint.r, tint.g, tint.b, alpha, size, kind);
        }
      } else {
        for (let j = 0; j < share; j++) {
          const a = this.motes, b = source.visible[j]! * T, fade = clamp(a[b + 6]! / a[b + 7]! * 2);
          this.write(n++, a[b]!, a[b + 1]!, a[b + 2]!, a[b + 9]!, a[b + 10]!, a[b + 11]!, fade * .75, a[b + 8]! * fade, -1);
        }
      }
    }
    this.publish(n);
  }

  clear() {
    this._live = this._requested = this.next = this.shownCap = 0;
    this.capTarget = -1;
    this.motes.fill(0);
    this.transient.clear();
    for (const e of this.emitters) { e.assigned = 0; e.visible = false; }
    this.publish(0);
  }

  dispose() {
    this.clear();
    this.emitters.clear();
    this.points.removeFromParent();
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}
