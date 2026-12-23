import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HeartStrip } from '../src/game/heart-strip';
import type { BloodCharge, HeartLayer } from '../src/entities/hearts';
import { STAR_SECONDS, BLOOD_CHARGE_SECONDS } from '../src/entities/hearts';

class Element {
  children: Element[] = []; parent: Element | null = null; className = ''; dataset: Record<string, string> = {};
  style = { clipPath: '' }; animations: { frames: Keyframe[]; cancel: () => void }[] = [];
  append(node: Element) { this.insertBefore(node, null); }
  insertBefore(node: Element, anchor: Element | null) {
    node.remove();
    this.children.splice(anchor ? this.children.indexOf(anchor) : this.children.length, 0, node); node.parent = this;
  }
  remove() {
    if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1);
    this.parent = null;
  }
  replaceChildren() { this.children.forEach(n => n.parent = null); this.children = []; }
  animate(frames: Keyframe[]) { const anim = { frames, cancel: vi.fn() }; this.animations.push(anim); return anim; }
}
const state = () => ({ hp: 11, layers: [] as HeartLayer[], blood: null as BloodCharge | null, starT: 0 });
let el: Element; let hud: HeartStrip;
beforeEach(() => {
  vi.stubGlobal('document', { createElement: () => new Element() });
  el = new Element(); hud = new HeartStrip(el as unknown as HTMLElement);
});
afterEach(() => vi.unstubAllGlobals());

describe('heart strip presents actual gains without changing health', () => {
  it('only pulses affected hearts and fills from their old pixel quarter; even a sub-quarter gain pulses', () => {
    const p = state(); hud.update(1, 3, p);
    const [full, half, empty] = el.children;
    expect(el.children.every(n => !n.animations.length)).toBe(true);
    p.hp = 12; hud.update(1, 3, p);
    expect(half.animations).toHaveLength(1);
    expect(half.children[0].animations).toHaveLength(0); // same visible quarter
    p.hp = 18; hud.update(1, 3, p);
    expect(full.animations).toHaveLength(0);
    expect(half.animations).toHaveLength(2); expect(empty.animations).toHaveLength(1);
    expect(half.children[0].animations[0].frames[1].clipPath).toBe('inset(0 0.0% 0 0)');
    expect(empty.children[0].animations[0].frames[0].clipPath).toBe('inset(0 100.0% 0 0)');
    hud.update(1, 3, p); expect(empty.animations).toHaveLength(1);
    p.hp = 11; hud.update(1, 3, p); expect(empty.animations[0].cancel).toHaveBeenCalled();
    expect(p.hp).toBe(11); expect(el.children).toEqual([full, half, empty]);
  });
  it('keeps shield identities when adding a red container; losing one layer never pulses its neighbors', () => {
    const p = state(); p.layers.push({ kind: 'blue', hp: 8 }); hud.update(1, 3, p);
    const blue = el.children[3]; p.layers.push({ kind: 'stone', hp: 8 }); hud.update(1, 4, p);
    expect(el.children[4]).toBe(blue); expect(blue.animations).toHaveLength(0);
    expect(el.children[3].animations).toHaveLength(1); expect(el.children[5].animations).toHaveLength(1);
    p.layers.pop(); p.layers[0].hp = 3; hud.update(1, 4, p);
    expect(el.children[4]).toBe(blue); expect(blue.animations).toHaveLength(0);
    // same kind/amount and position, but an actually new physical heart
    p.layers[0] = { kind: 'blue', hp: 3 }; hud.update(1, 4, p);
    expect(el.children[4]).not.toBe(blue); expect(el.children[4].animations).toHaveLength(1);
  });
  it('restoring and full health never replay; distinct pickups have distinct gestures', () => {
    const p = state(); hud.update(1, 3, p);
    for (const kind of ['blue', 'black', 'berserker', 'stone'] as const) {
      p.layers.push({ kind, hp: 8 }); hud.update(1, 3, p);
    }
    const gestures = el.children.slice(3).map(n => n.animations[0].frames[1].transform);
    expect(new Set(gestures).size).toBe(4);
    p.hp = 24; hud.update(2, 3, p); hud.update(2, 3, p);
    expect(el.children.every(n => !n.animations.length)).toBe(true);
  });
  it('shows star as a sixteenth, timed glyph; drains on game time, pauses, refreshes and leaves without touching slots', () => {
    const p = state(); p.hp = 120; hud.update(1, 15, p);
    p.starT = STAR_SECONDS; hud.update(1, 15, p);
    const star = el.children[15]; expect(star.dataset.heart).toBe('star');
    expect(star.animations).toHaveLength(1);
    p.starT /= 2; hud.update(1, 15, p); hud.update(1, 15, p);
    expect(star.children[0].style.clipPath).toBe('inset(50% 0 0 0)'); expect(star.animations).toHaveLength(1);
    p.starT = STAR_SECONDS; hud.update(1, 15, p);
    expect(star.animations).toHaveLength(2); expect(star.children[0].style.clipPath).toBe('inset(0% 0 0 0)');
    p.starT = 0; hud.update(1, 15, p);
    expect(el.children).toHaveLength(15); expect(el.children.every(n => !n.animations.length)).toBe(true);
  });
  it('blood fills silently over time, and the earned empty container enters only once', () => {
    const p = state(); hud.update(1, 3, p);
    p.blood = { t: 0 }; hud.update(1, 3, p);
    const blood = el.children[3]; expect(blood.animations).toHaveLength(1);
    p.blood.t = BLOOD_CHARGE_SECONDS / 2; hud.update(1, 3, p);
    expect(blood.children[0].style.clipPath).toBe('inset(50% 0 0 0)'); expect(blood.animations).toHaveLength(1);
    p.blood = null; hud.update(1, 4, p); expect(el.children[3].dataset.heart).toBe('red');
    expect(el.children[3].animations).toHaveLength(1); expect(el.children[3].children[0].style.clipPath).toBe('inset(0 100.0% 0 0)');
  });
});
