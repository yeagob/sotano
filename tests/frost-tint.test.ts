// The frost coat (issue #674): one rule for every being drawn from a voxel model. While its `frozen` seconds are above
// zero its lit body boxes are mixed toward frost white with a faint cold lift; its lights (eyes, tells) and inlays keep
// their colours; the coat goes the frame it thaws; a refresh keeps it on with no repaint. Driven through the real
// Enemies.update (the dungeon's path) and the sky's CreatureView.

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Enemies, type EnemyHost, type View } from '../src/entities/enemies';
import { ENEMY_BY_ID } from '../src/content/enemies';
import { CREATURE_BY_ID } from '../src/content/creatures';
import { FROST_GLOW, FROST_MIX, FROST_WHITE, frostColour, isFrosted, takesFrost } from '../src/render/frost-tint';
import { CreatureView } from '../src/sky/render/creature-view';
import type { Actor } from '../src/entities/actors';
import type { EnemyDef } from '../src/enemies/types';
import type { MinionModel, SkyActor } from '../src/sky/types';

const host = (): EnemyHost => ({
  draw: () => 0.5, solid: () => false, worldVersion: () => 1, actors: () => [] as Actor[], actor: () => undefined,
  room: () => ({ id: 0, x0: 0, y0: 0, z0: 0, w: 13, d: 7, hx: 0, hz: 0 }), elemVersion: () => 0,
  pickupsIn: () => [],
  hazard: () => null, contact: () => {}, practices: () => [], health: () => 48, bombs: () => 0, placeBomb: () => {}, projectileHit: () => {}, projectileBlock: () => false,
  smash: () => false, burst: () => {}, died: () => {}, particles: () => {}, hurtActor: () => {},
  affectActor: () => {}, arena: () => {}, summon: () => {}, cue: () => {}, quake: () => {}, drop: () => {}, suffocate: () => {},
} as EnemyHost);

const DT = 1 / 60;

function rig() {
  const en = new Enemies(new THREE.Scene(), host());
  const spawn = (def: EnemyDef, id: number, faction: Actor['faction']) => {
    const e = en.spawn(def, id, 0, 3 + id, 0, 3, def.hp ?? 10, def.speed, 0, new Set(def.kind === 'creature' ? ['creature'] : []));
    e.faction = faction;
    e.spawning = 0;
    return e;
  };
  return { en, spawn };
}

/** The view's body paints (they take the coat) and its kept paints (lights and inlays). */
const split = (v: View) => ({ body: v.paints.filter(p => p.frosts), kept: v.paints.filter(p => !p.frosts) });
const hexes = (v: View) => v.paints.map(p => p.mat.color.getHex());

function expectFrosted(v: View) {
  expect(v.frost).toBe(true);
  const { body, kept } = split(v);
  expect(body.length).toBeGreaterThan(0);
  for (const p of body) expect(p.mat.color.getHex()).toBe(frostColour(p.hostile, new THREE.Color()).getHex());
  // lights and inlays keep their own colour (a tell may move toward its telegraph colour on its own)
  for (const p of kept) if (!v.tells.includes(p.mat as THREE.MeshBasicMaterial)) expect(p.mat.color.getHex()).toBe(p.hostile.getHex());
  expect(kept.length).toBeGreaterThan(0);
  for (const p of body) expect((p.mat as THREE.MeshLambertMaterial).emissive.getHex()).toBe(FROST_GLOW.getHex());
}

function expectClear(v: View) {
  expect(v.frost).toBe(false);
  for (const p of split(v).body) expect(p.mat.color.getHex()).toBe(p.hostile.getHex());
  // a friend keeps its own breath of light; no part keeps the frost lift
  for (const m of v.mats) expect(m.emissive.getHex()).not.toBe(FROST_GLOW.getHex());
}

describe('frost coat: the rule', () => {
  it('is driven by the frozen seconds alone', () => {
    expect(isFrosted({ frozen: 0.01 })).toBe(true);
    expect(isFrosted({ frozen: 0 })).toBe(false);
  });

  it('mixes a colour halfway toward frost white, so two parts keep half their difference (not a flat white)', () => {
    const dark = new THREE.Color(0x101418), pale = new THREE.Color(0x707a88);
    const a = frostColour(dark, new THREE.Color()), b = frostColour(pale, new THREE.Color());
    expect(FROST_MIX).toBe(0.5);
    expect(a.getHex()).not.toBe(FROST_WHITE.getHex());
    expect(a.getHex()).not.toBe(b.getHex());
    const lum = (c: THREE.Color) => { const o = { r: 0, g: 0, b: 0 }; c.getRGB(o, THREE.SRGBColorSpace); return o.r + o.g + o.b; };
    expect(lum(a)).toBeGreaterThan(lum(dark));
    expect(lum(b) - lum(a)).toBeCloseTo((lum(pale) - lum(dark)) * FROST_MIX, 2);
  });

  it('leaves lights and inlays alone', () => {
    expect(takesFrost({})).toBe(true);
    expect(takesFrost({ glow: true })).toBe(false);
    expect(takesFrost({ inlay: true })).toBe(false);
  });
});

describe('frost coat: on every being of the dungeon', () => {
  const kinds: [string, EnemyDef, Actor['faction']][] = [
    ['a projection', ENEMY_BY_ID.get('doubt')!, 'projection'],
    ['a creature', CREATURE_BY_ID.get('rootling')!, 'neutral'],
  ];

  for (const [label, def, faction] of kinds) {
    it(`${label}: on while frozen, off the frame it thaws`, () => {
      const { en, spawn } = rig();
      const e = spawn(def, 1, faction);
      en.update(DT);
      const v = en.viewOf(e.id)!;
      expectClear(v);
      e.frozen = 2;
      en.update(DT);
      expectFrosted(v);
      // the last frame of the freeze: frozen reaches zero in this update, and the coat is gone in the same draw
      e.frozen = DT / 2;
      en.update(DT);
      expect(e.frozen).toBe(0);
      expectClear(v);
    });

    it(`${label}: a refresh keeps the coat on, with no frame off and no repaint`, () => {
      const { en, spawn } = rig();
      const e = spawn(def, 1, faction);
      e.frozen = 0.1;
      en.update(DT);
      const v = en.viewOf(e.id)!;
      const coated = hexes(v);
      for (let k = 0; k < 30; k++) {
        if (k === 4) e.frozen = 2; // refreshed while still frozen
        en.update(DT);
        expect(v.frost).toBe(true);
        expect(hexes(v)).toEqual(coated);
      }
    });
  }

  it('two beings of one kind: only the frozen one is coated', () => {
    const { en, spawn } = rig();
    const def = ENEMY_BY_ID.get('doubt')!;
    const a = spawn(def, 1, 'projection'), b = spawn(def, 2, 'projection');
    a.frozen = 2;
    en.update(DT);
    expectFrosted(en.viewOf(a.id)!);
    expectClear(en.viewOf(b.id)!);
  });

  it('two beings built from one model: the coat never reaches the unfrozen one through a shared material', () => {
    const { en, spawn } = rig();
    const def = ENEMY_BY_ID.get('doubt')!;
    const a = spawn(def, 1, 'projection'), b = spawn(def, 2, 'projection');
    en.update(DT);
    const va = en.viewOf(a.id)!, vb = en.viewOf(b.id)!;
    const materials = (v: View) => {
      const out = new Set<THREE.Material>();
      v.group.traverse(o => { if (o instanceof THREE.Mesh) out.add(o.material as THREE.Material); });
      return out;
    };
    const vertexColours = (v: View) => {
      const out: number[] = [];
      v.group.traverse(o => {
        const c = o instanceof THREE.Mesh ? (o.geometry as THREE.BufferGeometry).getAttribute('color') : undefined;
        if (c) out.push(...(c.array as Float32Array));
      });
      return out;
    };
    const shared = [...materials(va)].filter(m => materials(vb).has(m));
    expect(shared).toEqual([]);
    const before = { colours: hexes(vb), emissive: vb.mats.map(m => m.emissive.getHex()), vertex: vertexColours(vb) };
    a.frozen = 2;
    for (let k = 0; k < 5; k++) en.update(DT);
    expectFrosted(va);
    expect(hexes(vb)).toEqual(before.colours);
    expect(vb.mats.map(m => m.emissive.getHex())).toEqual(before.emissive);
    expect(vertexColours(vb)).toEqual(before.vertex);
    expect(vertexColours(va)).not.toEqual(before.vertex);
  });

  it('the hit flash still shows on a frozen body, and the coat comes back after it', () => {
    const { en, spawn } = rig();
    const e = spawn(ENEMY_BY_ID.get('doubt')!, 1, 'projection');
    e.frozen = 2;
    en.hurt(e, 0.01, 0, 0);
    en.update(DT);
    const v = en.viewOf(e.id)!;
    expect(v.frost).toBe(true);
    for (const m of v.mats) expect(m.emissive.getHex()).not.toBe(FROST_GLOW.getHex());
    for (let k = 0; k < 20; k++) en.update(DT);
    expectFrosted(v);
  });

  it('an ally keeps its inverted colours under the coat and loses the coat on thaw', () => {
    const { en, spawn } = rig();
    const e = spawn(ENEMY_BY_ID.get('doubt')!, 1, 'self');
    en.update(DT);
    const v = en.viewOf(e.id)!;
    const ally = hexes(v);
    e.frozen = 2;
    en.update(DT);
    expect(v.frost).toBe(true);
    v.paints.forEach((p, i) => {
      if (p.frosts) expect(p.mat.color.getHex()).toBe(frostColour(new THREE.Color(ally[i]), new THREE.Color()).getHex());
      else expect(p.mat.color.getHex()).toBe(ally[i]);
    });
    e.frozen = DT / 2;
    en.update(DT);
    expect(hexes(v)).toEqual(ally);
  });
});

describe('frost coat: on a creature of the sky', () => {
  it('follows the frozen lookup, the same rule', () => {
    const view = new CreatureView(new THREE.Group());
    const model = { parts: [...ENEMY_BY_ID.get('doubt')!.model] } as unknown as MinionModel;
    const actor = { id: 7, body: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1, onGround: true }, parked: false } as unknown as SkyActor;
    view.add(actor, model);
    const v = (view as unknown as { items: Map<number, { view: View }> }).items.get(7)!.view;
    let frozen = 0;
    view.update(DT, [actor], () => isFrosted({ frozen }));
    expectClear(v);
    frozen = 1;
    view.update(DT, [actor], () => isFrosted({ frozen }));
    expectFrosted(v);
    frozen = 0;
    view.update(DT, [actor], () => isFrosted({ frozen }));
    expectClear(v);
  });
});
