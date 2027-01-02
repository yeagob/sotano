import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pal, type PalToken } from '../../../src/content/palette';
import { Rng } from '../../../src/core/rng';
import { W, type Land } from './land';
import { alive, type Uniforms } from './life';

const P = 1 / 16;
type V3 = [number, number, number];

function box(at: V3, size: V3, color: THREE.Color | null, shade = 1) {
  const g = new THREE.BoxGeometry(size[0] * P, size[1] * P, size[2] * P).translate(at[0] * P, at[1] * P, at[2] * P);
  const n = g.getAttribute('normal'), c = new Float32Array(n.count * 3), petal = new Float32Array(n.count);
  for (let i = 0; i < n.count; i++) {
    const k = shade * (n.getY(i) > 0.5 ? 1 : n.getY(i) < -0.5 ? 0.45 : Math.abs(n.getX(i)) > 0.5 ? 0.8 : 0.65);
    c.set(color ? [color.r * k, color.g * k, color.b * k] : [k, k, k], i * 3);
    petal[i] = color ? 0 : 1;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('petal', new THREE.BufferAttribute(petal, 1));
  return g;
}
const tone = (t: PalToken) => new THREE.Color(pal(t));

export const PETALS: readonly PalToken[] = ['light.gold', 'item.fury.heart.glint', 'path.emotion.glow', 'path.mind.glow', 'bone.paper'];

export function plantMaterial(uniforms: Uniforms, stem: number) {
  const m = alive(uniforms, new THREE.MeshBasicMaterial({ vertexColors: true }), `
    vec3 root = instanceMatrix[3].xyz;
    float born = lifeAt(root.xz);
    float open = mix(${stem.toFixed(2)}, 1.0, born) * (1.0 + 0.75 * sin(born * 3.14159));
    vec2 away = root.xz - uHero.xz;
    float press = (1.0 - smoothstep(0.25, 1.15, length(away))) * (1.0 - smoothstep(0.3, 1.6, abs(uHero.y - root.y - 0.5)));
    transformed *= open;
    transformed.y *= 1.0 - 0.55 * press;
    transformed.xz += (normalize(away + 0.001) * press * 0.5 + vec2(sin(uTime * 1.6 + root.x * 0.7 + root.z), cos(uTime * 1.2 + root.z * 0.8)) * 0.055) * transformed.y * open;`, 0.25);
  const before = m.onBeforeCompile;
  m.customProgramCacheKey = () => `nuez-plant-${stem}`;
  m.onBeforeCompile = (shader, renderer) => {
    before.call(m, shader, renderer);
    shader.vertexShader = 'attribute float petal;\n' + shader.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
      #ifdef USE_INSTANCING_COLOR
        vColor.rgb = mix(color.rgb, color.rgb * instanceColor.rgb, petal);
      #endif`);
  };
  return m;
}

export function plantKit() {
  const blade = tone('mat.youngleaf.base'), tip = tone('mat.youngleaf.hi'), heart = tone('light.gold');
  const tuft = mergeGeometries([box([-2, 2.5, 1], [1.2, 5, 1.2], blade), box([1.4, 3.4, -1], [1.2, 6.8, 1.2], tip), box([2.6, 1.8, 2], [1.2, 3.6, 1.2], blade), box([-0.6, 2, -2.4], [1.2, 4, 1.2], blade)]);
  const flower = mergeGeometries([
    box([0, 3.5, 0], [1.1, 7, 1.1], blade), box([1.6, 2.6, 0], [2.4, 1, 1.3], tip),
    box([0, 7.6, 0], [2.4, 2, 2.4], heart),
    box([2.5, 7.5, 0], [2.8, 1.3, 2.4], null), box([-2.5, 7.5, 0], [2.8, 1.3, 2.4], null),
    box([0, 7.5, 2.5], [2.4, 1.3, 2.8], null), box([0, 7.5, -2.5], [2.4, 1.3, 2.8], null),
  ]);
  const tall = mergeGeometries([
    box([0, 5.5, 0], [1.1, 11, 1.1], blade), box([-1.6, 4, 0], [2.4, 1, 1.3], tip),
    box([0, 11.5, 0], [4.2, 3, 4.2], null), box([0, 13.4, 0], [2.6, 1.4, 2.6], null, 1.15), box([0, 9.6, 0], [2.6, 1, 2.6], tip),
  ]);
  return { tuft, flower, tall };
}

export class Flora {
  readonly group = new THREE.Group();
  readonly notes = new Map<number, number>();
  private caps: { mesh: THREE.Group; x: number; y: number; z: number; spring: number; speed: number }[] = [];

  constructor(private land: Land) {
    const rng = new Rng(909), cells = land.grassCells.filter(([x, , z]) => !land.blocked[x + W * z]);
    const { tuft, flower, tall } = plantKit();
    const near = (x: number, z: number) => land.mushrooms.some(m => Math.hypot(m.x - x - 0.5, m.z - z - 0.5) < 1.5);
    const sow = (geometry: THREE.BufferGeometry, chance: (x: number, z: number) => number, stem: number, big: number, bloom: boolean) => {
      const spots = cells.filter(([x, , z]) => !near(x, z) && rng.next() < chance(x, z));
      const mesh = new THREE.InstancedMesh(geometry, plantMaterial(land.uniforms, stem), spots.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
      spots.forEach(([x, h, z], i) => {
        const s = big * rng.range(0.8, 1.3);
        m.compose(new THREE.Vector3(x + rng.range(0.2, 0.8), h, z + rng.range(0.2, 0.8)), q.setFromAxisAngle(up, rng.int(0, 7) * Math.PI / 4), new THREE.Vector3(s, s, s));
        mesh.setMatrixAt(i, m);
        const k = Math.floor((Math.sin(x * 0.21) + Math.cos(z * 0.19) + 2) * 1.25 + rng.next() * 1.6) % PETALS.length;
        mesh.setColorAt(i, c.set(pal(bloom ? PETALS[k]! : 'bone.paper')));
        if (bloom) this.notes.set(x + W * z, k);
      });
      mesh.frustumCulled = false;
      this.group.add(mesh);
    };
    const patch = (x: number, z: number) => Math.max(0, Math.sin(x * 0.45 + z * 0.13) * Math.cos(z * 0.38 - x * 0.1));
    sow(tuft, () => 0.36, 0.35, 1.25, false);
    sow(flower, (x, z) => 0.1 + 0.5 * patch(x, z), 0, 1.35, true);
    sow(tall, (x, z) => 0.02 + 0.3 * patch(x + 9, z + 4), 0, 1.3, true);
    this.mushrooms();
  }

  private mushrooms() {
    const red = tone('copper.base'), pale = tone('bone.paper'), under = tone('bone.dim');
    const foot = mergeGeometries([box([0, 4, 0], [6, 8, 6], pale), box([0, 1, 0], [8, 2, 8], under)]);
    const cap = mergeGeometries([
      box([0, 1, 0], [20, 3, 20], under), box([0, 4, 0], [22, 4, 22], red), box([0, 7.5, 0], [16, 3.4, 16], red, 1.15), box([0, 9.8, 0], [9, 1.6, 9], red, 1.3),
      box([6, 7, 9], [4, 4, 1.4], pale), box([-5, 9.6, 3], [4, 1, 4], pale, 1.1), box([3, 10.8, -2], [3, 0.8, 3], pale, 1.1), box([11, 5, -3], [1, 3, 3], pale), box([-7, 5.4, 11], [3, 2.6, 1], pale),
    ]);
    const material = this.land.alive(new THREE.MeshBasicMaterial({ vertexColors: true }), '', 0.2);
    for (const spot of this.land.mushrooms) {
      const mesh = new THREE.Group(), top = new THREE.Mesh(cap, material);
      mesh.add(new THREE.Mesh(foot, material), top);
      top.position.y = 7 * P;
      mesh.position.set(spot.x, spot.y, spot.z);
      this.group.add(mesh);
      this.caps.push({ mesh, x: spot.x, y: spot.y, z: spot.z, spring: 0, speed: 0 });
    }
  }

  trampoline(x: number, z: number) {
    for (const c of this.caps) if (Math.hypot(c.x - x, c.z - z) < 0.85 && this.land.lifeOf(c.x, c.z) > 0.6) { c.speed = -9; return true; }
    return false;
  }

  update(dt: number) {
    for (const c of this.caps) {
      c.speed += (-c.spring * 190 - c.speed * 7) * dt;
      c.spring = Math.max(-0.6, Math.min(0.6, c.spring + c.speed * dt));
      c.mesh.scale.set(1 - c.spring * 0.45, 1 + c.spring, 1 - c.spring * 0.45);
    }
  }
}
