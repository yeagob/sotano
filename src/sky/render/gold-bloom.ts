import * as THREE from 'three';
import { pal } from '../../content/palette';
import type { Vec3 } from '../types';

export const BLOOM_SLOTS = 3;
export const BLOOM_NEAR = 0.9;
export const BLOOM_RISE = 0.09;
export const BLOOM_FALL = 0.5;
export const BLOOM_SIZE = 1.5;
const LIFT = 0.3;

interface Bloom { halo: THREE.Sprite; core: THREE.Sprite; at: THREE.Vector3; level: number; rising: boolean }

function bloomTexture(): THREE.DataTexture {
  const size = 32, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2);
    const k = Math.max(0, 1 - d), i = (y * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 255;
    data[i + 3] = Math.round(255 * k * k * (3 - 2 * k));
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.needsUpdate = true;
  return tex;
}

export class GoldBloom {
  private readonly tex = bloomTexture();
  private readonly blooms: Bloom[] = [];

  constructor(private readonly parent: THREE.Object3D) {
    for (let i = 0; i < BLOOM_SLOTS; i++) {
      const sprite = (color: number, order: number) => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, color, transparent: true, opacity: 0, depthWrite: false }));
        s.visible = false;
        s.renderOrder = order;
        parent.add(s);
        return s;
      };
      this.blooms.push({ halo: sprite(pal('light.gold'), 2), core: sprite(pal('light.core'), 3), at: new THREE.Vector3(), level: 0, rising: false });
    }
  }

  get lit(): number { return this.blooms.filter(b => b.level > 0 || b.rising).length; }

  hit(local: Vec3, out: Vec3): boolean {
    const l = Math.hypot(out.x, out.y, out.z) || 1;
    const at = new THREE.Vector3(local.x + out.x / l * LIFT, local.y + out.y / l * LIFT, local.z + out.z / l * LIFT);
    const near = this.blooms.find(b => (b.level > 0 || b.rising) && b.at.distanceTo(at) <= BLOOM_NEAR);
    if (near) { near.rising = near.level < 1; if (near.level > 0.6) near.level = Math.max(near.level, 0.85); return false; }
    const free = this.blooms.reduce((a, b) => (b.level < a.level ? b : a));
    free.at.copy(at);
    free.level = 0;
    free.rising = true;
    return true;
  }

  update(dt: number) {
    for (const b of this.blooms) {
      if (b.rising) { b.level = Math.min(1, b.level + dt / BLOOM_RISE); if (b.level >= 1) b.rising = false; }
      else b.level = Math.max(0, b.level - dt / BLOOM_FALL);
      const on = b.level > 0;
      b.halo.visible = b.core.visible = on;
      if (!on) continue;
      const k = b.level * b.level * (3 - 2 * b.level);
      b.halo.position.copy(b.at);
      b.core.position.copy(b.at);
      b.halo.scale.setScalar(BLOOM_SIZE * (0.75 + 0.25 * k));
      b.core.scale.setScalar(BLOOM_SIZE * 0.42 * (0.6 + 0.4 * k));
      (b.halo.material as THREE.SpriteMaterial).opacity = 0.8 * k;
      (b.core.material as THREE.SpriteMaterial).opacity = 0.9 * k;
    }
  }

  dispose() {
    for (const b of this.blooms) for (const s of [b.halo, b.core]) {
      this.parent.remove(s);
      (s.material as THREE.Material).dispose();
    }
    this.tex.dispose();
  }
}
