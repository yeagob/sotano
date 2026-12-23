import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ROPE_MIN, TIE_Y, HOOK_RANGE, HOOK_OUT_S, HOOK_RETURN_S, HOOK_TIP_S, hookMiss, missPoint, Grapple, type Rope } from '../src/physics/grapple';
import { GrappleRopeView } from '../src/render/grapple-rope';

const anchor = new THREE.Vector3(2, 8, 3);

function view() {
  const scene = new THREE.Scene();
  const view = new GrappleRopeView(scene);
  const [strand, hook] = scene.children;
  return { view, strand, hook };
}

function rope(length: number): Rope {
  return { cx: 2, cy: 8, cz: 3, ax: anchor.x, ay: anchor.y, az: anchor.z, mat: 1, length };
}

function feetAt(distance: number) {
  return { x: anchor.x, y: anchor.y - TIE_Y - distance, z: anchor.z };
}

describe('Lend a Hand rope rendering', () => {
  it.each([[6, 6], [ROPE_MIN, 6], [6, ROPE_MIN]])(
    'draws the full strand with length %s and physical tie distance %s', (length, tieDistance) => {
      const { view: v, strand, hook } = view();
      const hand = new THREE.Vector3(2.4, 8 - tieDistance, 3.3);
      v.update(rope(length), hand, feetAt(tieDistance));
      expect(strand.visible).toBe(true);
      expect(hook.visible).toBe(true);
      expect(strand.scale.y).toBeCloseTo(hand.distanceTo(anchor));
      expect(strand.position.distanceTo(hand.clone().lerp(anchor, 0.5))).toBeCloseTo(0);
    },
  );

  it('settles to a small stub at the anchor, not at the hand', () => {
    const { view: v, strand, hook } = view();
    const hand = new THREE.Vector3(2.4, 6.1, 3.3);
    v.update(rope(ROPE_MIN), hand, feetAt(ROPE_MIN));
    expect(strand.visible).toBe(true);
    expect(hook.position.toArray()).toEqual(anchor.toArray());
    expect(strand.scale.y).toBeGreaterThan(0);
    expect(strand.scale.y).toBeLessThan(0.25);
    const top = new THREE.Vector3(0, strand.scale.y / 2, 0).applyQuaternion(strand.quaternion).add(strand.position);
    expect(top.distanceTo(anchor)).toBeCloseTo(0);
    expect(strand.position.distanceTo(hand)).toBeGreaterThan(1.5);
  });

  it('shortens continuously as a fully reeled player approaches', () => {
    const { view: v, strand } = view();
    const hand = new THREE.Vector3(2.4, 6.1, 3.3);
    const sizes = [ROPE_MIN, ROPE_MIN + 0.1, ROPE_MIN + 0.25, ROPE_MIN + 0.4].map(distance => {
      v.update(rope(ROPE_MIN), hand, feetAt(distance));
      return strand.scale.y;
    });
    expect(sizes[0]).toBeLessThan(sizes[1]);
    expect(sizes[1]).toBeLessThan(sizes[2]);
    expect(sizes[2]).toBeLessThan(sizes[3]);
    expect(sizes[3]).toBeCloseTo(hand.distanceTo(anchor));
  });

  it('hides both meshes on detach, and draws a new rope normally', () => {
    const { view: v, strand, hook } = view();
    const hand = new THREE.Vector3(2.4, 6.1, 3.3);
    v.update(rope(ROPE_MIN), hand, feetAt(ROPE_MIN));
    v.update(null, hand, feetAt(ROPE_MIN));
    expect([strand.visible, hook.visible]).toEqual([false, false]);
    const next = { ...rope(4), ax: 5 };
    v.update(next, hand, feetAt(4));
    expect([strand.visible, hook.visible]).toEqual([true, true]);
    expect(hook.position.toArray()).toEqual([5, 8, 3]);
    expect(strand.scale.y).toBeCloseTo(hand.distanceTo(hook.position));
  });
});

describe('visual-only missed hook', () => {
  it('flies exactly HOOK_RANGE from the eye then returns to the current hand', () => {
    const eye = { x: 1.5, y: 3, z: 2 }, dir = { x: 2, y: 0, z: 0 };
    const m = hookMiss(() => false, eye, dir, 0)!;
    const hand = new THREE.Vector3(2, 2.5, 2), { view: v, hook, strand } = view();
    expect(m.end.x-eye.x).toBe(HOOK_RANGE);
    v.update(null, hand, eye, missPoint(m, HOOK_OUT_S/2, hand));
    expect(hook.visible).toBe(true); expect(hook.position.x).toBeCloseTo(eye.x+HOOK_RANGE/2);
    v.update(null, hand, eye, missPoint(m, HOOK_OUT_S, hand));
    expect(hook.position.x).toBeCloseTo(eye.x+HOOK_RANGE);
    v.update(null, hand, eye, missPoint(m, HOOK_OUT_S+HOOK_TIP_S+HOOK_RETURN_S/2, hand));
    expect(hook.position.x).toBeCloseTo((m.end.x+hand.x)/2);
    v.update(null, hand, eye, missPoint(m, HOOK_OUT_S+HOOK_TIP_S+HOOK_RETURN_S+.01, hand));
    expect([hook.visible,strand.visible]).toEqual([false,false]);
    expect(hookMiss(x=>x===1,eye,dir,0)).toBeNull();
    expect(hookMiss(x=>x===7,eye,dir,0)).toBeNull();
  });
  it('does not attach on a miss, cancels preview on a fresh cast or cut', () => {
    const g=new Grapple(), miss=hookMiss(()=>false,{x:0,y:0,z:0},{x:0,y:1,z:0},0)!;
    g.press(0,()=>{g.miss=miss;return null;});
    expect(g.rope).toBeNull(); expect(g.mode).toBe('free'); expect(g.release(.05)).toBe('none');
    expect(g.miss).toBe(miss); g.press(.06,()=>rope(4)); expect(g.miss).toBeNull();
    g.cut(); expect(g.rope).toBeNull();
  });
});
