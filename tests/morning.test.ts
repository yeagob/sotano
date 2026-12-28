import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MORNING, morningFrame, morningLids } from '../src/content/morning';
import { Crumble, CRUMBLE_S } from '../src/render/crumble';
import { MenuLight } from '../src/render/menu-light';
import { Batch } from '../src/render/room-dressing';

describe('the waking after the ending (#1286)', () => {
  it('opens the eyes from the light and gives the room back to the menu', () => {
    expect(morningFrame(0)).toMatchObject({ lids: 0, glow: 1, veil: 1, apart: 0, rise: 0, bedroom: true });
    expect(morningLids(3)).toBe(1);
    expect(morningFrame(MORNING.end)).toMatchObject({ bedroom: false, veil: 0 });
  });

  it('shows the bedroom whole before it comes apart, and the open sky before the light', () => {
    expect(MORNING.apart - MORNING.open[1]).toBeGreaterThan(3);
    expect(morningFrame(MORNING.apart).apart).toBe(0);
    expect(morningFrame(MORNING.light[0]).apart).toBeGreaterThan(CRUMBLE_S);
  });

  it('never jumps', () => {
    for (let t = 0; t < MORNING.light[0] - 0.02; t += 0.01) {
      const a = morningFrame(t), b = morningFrame(t + 0.01);
      expect(Math.abs(a.lids - b.lids)).toBeLessThan(0.06);
      expect(Math.abs(a.turn - b.turn)).toBeLessThan(0.03);
      expect(Math.abs(a.rise - b.rise)).toBeLessThan(0.01);
    }
  });

  it('neither rises nor scatters with reduced motion, and swaps the room under the light', () => {
    for (let t = 0; t < MORNING.end; t += 0.05) {
      const f = morningFrame(t, true);
      expect(f.rise).toBe(0);
      expect([0, Infinity]).toContain(f.apart);
    }
    expect(morningFrame(MORNING.apart + 1.5, true).veil).toBeCloseTo(1);
  });

  it('takes the room apart until nothing is left, and starts from the room as it was', () => {
    const b = new Batch();
    b.box(0, 0, 0, 1, 1, 1, 'mat.crate.base');
    b.box(6, 4, 7, 7, 5, 8, 'mat.crate.base');
    const g = b.geometry(), whole = [...g.getAttribute('position').array], pieces = new Crumble(g, { x: 3.5, z: 4, top: 5 });
    pieces.set(CRUMBLE_S);
    const p = g.getAttribute('position'), at = new THREE.Vector3(), first = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      if (i % 24 === 0) first.fromBufferAttribute(p, i);
      expect(at.fromBufferAttribute(p, i).distanceTo(first)).toBeLessThan(1e-4);
    }
    pieces.set(0);
    p.array.forEach((v, i) => expect(v).toBeCloseTo(whole[i]!, 5));
  });

  it('lights the title only while it is asked to', () => {
    const light = new MenuLight(false);
    light.update(0.1, false);
    expect(light.group.visible).toBe(false);
    light.update(2, true);
    expect(light.group.visible).toBe(true);
    light.update(2, false);
    expect(light.group.visible).toBe(false);
  });
});
