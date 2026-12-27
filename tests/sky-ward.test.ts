import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { TouchRouter } from '../src/combat/touch-router';
import { clipAtShield } from '../src/combat/weapons';
import { pal } from '../src/content/palette';
import type { DamageKind } from '../src/core/damage';
import { DEITIES } from '../src/sky/creatures/deities';
import { inWard, wardCross, wardOf, wardPoint } from '../src/sky/creatures/ward';
import { GoldBloom } from '../src/sky/render/gold-bloom';
import { WARD_FALL, WARD_HOLD, WARD_SPREAD, WardView } from '../src/sky/render/ward-view';
import type { SkyActor, TouchProvider, TouchTarget, Vec3 } from '../src/sky/types';

const box = (hw = 1.1, h = 3) => ({ x: 4, y: 10, z: -2, hw, h });

describe('the shield of a deity', () => {
  it('stands clear of every deity box on every side', () => {
    for (const d of Object.values(DEITIES)) {
      const b = box(d.model.hw, d.model.h), w = wardOf(b);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [b.y, b.y + b.h]) {
        expect(inWard(b, b.x + sx * b.hw, y, b.z + sz * b.hw), d.animal).toBe(true);
      }
      expect(w.rx - b.hw).toBeGreaterThan(0.9);
      expect(w.ry - b.h / 2).toBeGreaterThan(0.9);
    }
  });

  it('is met on the side the stroke comes from, before the body', () => {
    const b = box(), eye = { x: 20, y: 12, z: -2 }, to = { x: 0, y: 11.5, z: -2 };
    const t = wardCross(b, eye, to)!;
    const x = eye.x + (to.x - eye.x) * t;
    expect(x).toBeGreaterThan(b.x + b.hw + 0.9);
    expect(wardCross(b, eye, { x: 20, y: 12, z: 30 })).toBeNull();
    const p = wardPoint(b, eye);
    expect(p.x).toBeGreaterThan(b.x + b.hw);
    expect(inWard(b, p.x, p.y, p.z, 0.01)).toBe(true);
    expect(inWard(b, p.x + 0.1, p.y, p.z)).toBe(false);
  });

  it('cuts a negative beam at the shield and leaves a clear one alone', () => {
    const b = box();
    const shield = (a: THREE.Vector3, c: THREE.Vector3) => {
      const t = wardCross(b, a, c);
      return t === null ? null : { id: 7, at: a.clone().lerp(c, t) };
    };
    const path = { points: [new THREE.Vector3(20, 11.5, -2), new THREE.Vector3(-20, 11.5, -2)], hit: { x: -20 } as never };
    expect(clipAtShield(path, shield)?.id).toBe(7);
    expect(path.hit).toBeNull();
    expect(path.points[1].x).toBeGreaterThan(b.x + b.hw + 0.9);
    const far = { points: [new THREE.Vector3(20, 40, -2), new THREE.Vector3(-20, 40, -2)], hit: null };
    expect(clipAtShield(far, shield)).toBeNull();
    expect(far.points[1].x).toBe(-20);
  });
});

class Warded implements TouchProvider {
  readonly touches: { polarity: string; p: Vec3; kind: DamageKind }[] = [];
  readonly b = box();
  owns(id: number) { return id === 7; }
  at(x: number, y: number, z: number, r: number) {
    const b = this.b;
    return Math.abs(x - b.x) <= b.hw + r && Math.abs(z - b.z) <= b.hw + r && y >= b.y - r && y <= b.y + b.h + r ? 7 : -1;
  }
  targets(): TouchTarget[] { return [{ id: 7, ...this.b }]; }
  shieldAt(x: number, y: number, z: number, r: number) { return inWard(this.b, x, y, z, r) ? 7 : -1; }
  shieldCross(a: Vec3, c: Vec3) { const t = wardCross(this.b, a, c); return t === null ? null : { id: 7, t }; }
  shieldTargets(): TouchTarget[] { const w = wardOf(this.b); return [{ id: 7, x: w.x, y: w.y - w.ry, z: w.z, hw: w.rx, h: 2 * w.ry }]; }
  touch(_id: number, polarity: string, _warm: boolean, p: Vec3, kind: DamageKind) { this.touches.push({ polarity, p, kind }); }
}

describe('what meets the shield', () => {
  it('a negative shot is stopped outside the body, a positive one reaches it', () => {
    const r = new TouchRouter(), d = new Warded();
    r.add(d);
    const x = d.b.x + d.b.hw + 0.8;
    expect(r.at(x, 11.5, -2, 0.1, 'negative')).toBe(7);
    expect(r.at(x, 11.5, -2, 0.1, 'positive')).toBe(-1);
    expect(r.at(d.b.x + d.b.hw, 11.5, -2, 0.1, 'positive')).toBe(7);
  });

  it('a negative melee stroke meets the wider shield, a positive one the body', () => {
    const r = new TouchRouter(), d = new Warded();
    r.add(d);
    expect(r.targets('negative')[0].hw).toBeGreaterThan(r.targets('positive')[0].hw + 0.9);
  });

  it('a negative blast that reaches only the shield still shows it; a positive one there does not count', () => {
    const r = new TouchRouter(), d = new Warded();
    r.add(d);
    const c = { x: d.b.x + 4.2, y: 11.5, z: -2 };
    r.blast(c, 2, 'positive', true, 'explosion');
    expect(d.touches).toHaveLength(0);
    r.blast(c, 2, 'negative', true, 'explosion');
    expect(d.touches).toHaveLength(1);
  });
});

const actor = () => ({ body: box(), parked: false } as unknown as SkyActor);

describe('the shield and the bloom that the player sees', () => {
  it('lights only the plates on the side of the blow, ripples outward and is gone in under a second', () => {
    const root = new THREE.Group(), v = new WardView(root), a = actor();
    v.hit(a, wardPoint(a.body, { x: 40, y: 11.5, z: -2 }));
    const first = v.lit;
    v.update(0.12, a);
    expect(v.lit).toBeGreaterThan(first);
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), mesh = root.children[0].children[0] as THREE.InstancedMesh;
    for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m); p.setFromMatrixPosition(m); expect(p.x).toBeGreaterThan(0.8); }
    expect(WARD_SPREAD + WARD_HOLD + WARD_FALL).toBeLessThan(0.8);
    for (let t = 0; t < 0.7; t += 0.05) v.update(0.05, a);
    expect(root.children[0].visible).toBe(false);
  });

  it('a stream of hits holds the shield up instead of making it blink', () => {
    const v = new WardView(new THREE.Group()), a = actor(), at = wardPoint(a.body, { x: 40, y: 11.5, z: -2 });
    let low = Infinity;
    for (let k = 0; k < 90; k++) {
      if (k % 6 === 0) v.hit(a, at);
      v.update(1 / 60, a);
      if (k > 20) low = Math.min(low, v.lit);
    }
    expect(low).toBeGreaterThan(12);
  });

  it('many positive hits on one spot share one bloom', () => {
    const g = new GoldBloom(new THREE.Group());
    let fresh = 0;
    for (let k = 0; k < 40; k++) {
      if (k % 4 === 0 && g.hit({ x: 1.1, y: 1.5 + (k % 3) * 0.1, z: 0 }, { x: 1, y: 0, z: 0 })) fresh++;
      g.update(1 / 60);
      expect(g.lit).toBeLessThanOrEqual(1);
    }
    expect(fresh).toBe(1);
    for (let k = 0; k < 60; k++) g.update(1 / 60);
    expect(g.lit).toBe(0);
  });

  it('takes no colour of harm, warning or projection', () => {
    for (const t of ['sky.ward.rim', 'sky.ward.body', 'sky.ward.hi'] as const) {
      for (const o of ['attack.red.base', 'attack.warn.base', 'cold.body', 'cold.rim', 'light.gold'] as const) expect(pal(t)).not.toBe(pal(o));
    }
  });
});
