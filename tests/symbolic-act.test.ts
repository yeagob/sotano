import { describe, expect, it, vi } from 'vitest';
import catharsis, { VOLATILE } from '../src/content/items/catharsis';
import grounding from '../src/content/items/grounding';
import { SYNERGIES } from '../src/content/synergies';
import { Rng } from '../src/core/rng';
import { StatSheet } from '../src/core/stats';
import { createBus, type GameBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import type { HostApi, ItemDef } from '../src/items/types';

// Symbolic Act (catharsis): only the blocks the player THROWS explode. A block that is kicked
// (a block that falls on you while your hands are full is kicked by the core) must not be armed,
// and a block that keeps its tag from an earlier throw must lose it when kicked.

function rig(catalog: readonly ItemDef[], symbolicBomb?: (...args: any[]) => void) {
  const bus: GameBus = createBus();
  const stats = new StatSheet();
  const explode = vi.fn();
  const api = {
    bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn),
    heal: () => {}, collect: () => true, damagePlayer: () => {}, rng: () => new Rng(1), message: () => {},
    toast: () => {}, explode, symbolicBomb,
  } as unknown as HostApi;
  const inv = new Inventory(new Map(catalog.map(i => [i.id, i])), SYNERGIES, stats, () => bus, () => api);
  return { bus, inv, explode };
}

const throwCube = (bus: GameBus, cube: number) =>
  bus.emit('throw', { cube, material: 1, speed: 9, lift: 2, tags: new Set<string>() });

const kickCube = (bus: GameBus, cube: number, tags: Set<string>) =>
  bus.emit('kick', { cube, material: 1, speed: 6, lift: 3.2, tags: new Set(tags) });

const land = (bus: GameBus, cube: number, tags: Set<string>) =>
  bus.emit('debrisImpact', { cube, x: 1, y: 1, z: 1, material: 1, speed: 8, tags, keepTags: false });

describe('Symbolic Act', () => {
  it('a thrown block is armed and explodes when it lands', () => {
    const { bus, inv, explode } = rig([catharsis]);
    inv.gain('catharsis');
    const thrown = throwCube(bus, 1);
    expect(thrown.tags.has(VOLATILE)).toBe(true);
    land(bus, 1, thrown.tags);
    expect(explode).toHaveBeenCalledTimes(1);
    expect(explode.mock.calls[0][3]).toBeCloseTo(1.8 * 1.1);
    expect(explode.mock.calls[0][4]).toBeCloseTo(14 * 1.1);
    expect(explode.mock.calls[0][6]).toBeCloseTo(1.1);
  });

  it('a thrown block is spent by its blast: the event asks the game to destroy the cube (#407)', () => {
    const { bus, inv } = rig([catharsis]);
    inv.gain('catharsis');
    const thrown = throwCube(bus, 5);
    const ev = { cube: 5, x: 1, y: 1, z: 1, material: 1, speed: 8, tags: thrown.tags, keepTags: false, destroy: false };
    bus.emit('debrisImpact', ev);
    expect(ev.destroy).toBe(true);
  });

  it('a block that falls on you with full hands is kicked, not charged: it does not explode', () => {
    const { bus, inv, explode } = rig([catharsis]);
    inv.gain('catharsis');
    const kick = kickCube(bus, 2, new Set());
    expect(kick.tags.has(VOLATILE)).toBe(false);
    land(bus, 2, kick.tags);
    expect(explode).not.toHaveBeenCalled();
  });

  it('a thrown block that is kicked later loses its charge: it does not explode', () => {
    const { bus, inv, explode } = rig([catharsis]);
    inv.gain('catharsis');
    const armed = throwCube(bus, 3).tags;
    const kick = kickCube(bus, 3, armed);
    expect(kick.tags.has(VOLATILE)).toBe(false);
    land(bus, 3, kick.tags);
    expect(explode).not.toHaveBeenCalled();
  });

  it('other tags survive a kick: only the Symbolic Act charge is removed', () => {
    const { bus, inv } = rig([catharsis]);
    inv.gain('catharsis');
    const kick = kickCube(bus, 4, new Set([VOLATILE, 'charged']));
    expect([...kick.tags]).toEqual(['charged']);
  });

  it('with Grounding too, kicked blocks burst (Somatic Release)', () => {
    const { bus, inv, explode } = rig([catharsis, grounding]);
    inv.gain('catharsis');
    inv.gain('grounding');
    const kick = kickCube(bus, 5, new Set());
    expect(kick.tags.has(VOLATILE)).toBe(true);
    land(bus, 5, kick.tags);
    expect(explode).toHaveBeenCalledTimes(1);
    expect(explode.mock.calls[0][3]).toBeCloseTo(1.8 * 1.1);
    expect(explode.mock.calls[0][4]).toBeCloseTo(14 * 1.1);
    expect(explode.mock.calls[0][6]).toBeCloseTo(1.1);
  });
});

describe('Symbolic Act: hardness', () => {
  it('scales the volatile blast with material HP without losing the dirt baseline', () => {
    const { bus, inv, explode } = rig([catharsis]);
    inv.gain('catharsis');
    for (const material of [1, 4, 7, 59]) {
      bus.emit('debrisImpact', { cube: material, x: 1, y: 1, z: 1, material, speed: 8,
        tags: new Set([VOLATILE]), keepTags: false });
    }
    const calls = explode.mock.calls;
    expect(calls[0][3]).toBeCloseTo(1.8 * 1.1);
    expect(calls[0][4]).toBeCloseTo(14 * 1.1);
    for (let i = 1; i < calls.length; i++) {
      expect(calls[i][4]).toBeGreaterThan(calls[i - 1][4]);
      expect(calls[i][3]).toBeGreaterThanOrEqual(calls[i - 1][3]);
      expect(calls[i][3]).toBeLessThanOrEqual(3 * 1.1);
      expect(calls[i][6]).toBeGreaterThan(1.1);
      expect(calls[i][6]).toBeLessThanOrEqual(2 * 1.1);
    }
  });
});


describe('Symbolic Act: copies', () => {
  it.each([1, 2, 3])('scales both damage and radius once for %i copies', copies => {
    const { bus, inv, explode } = rig([catharsis]);
    for (let i = 0; i < copies; i++) inv.gain('catharsis');
    for (const material of [1, 7]) {
      bus.emit('debrisImpact', { cube: material, x: 1, y: 1, z: 1, material, speed: 8,
        tags: new Set([VOLATILE]), keepTags: false });
    }
    expect(explode).toHaveBeenCalledTimes(2);
    const bonus = 1 + copies * 0.1;
    const soft = explode.mock.calls[0];
    expect(soft[3]).toBeCloseTo(1.8 * bonus);
    expect(soft[4]).toBeCloseTo(14 * bonus);
    expect(soft[6]).toBeCloseTo(bonus);
    const hard = explode.mock.calls[1];
    expect(hard[3]).toBeGreaterThan(soft[3]);
    expect(hard[4]).toBeGreaterThan(soft[4]);
    expect(hard[6]).toBeGreaterThan(soft[6]);
  });
  it('detonates a kicked cube just once with three copies and Grounding', () => {
    const { bus, inv, explode } = rig([catharsis, grounding]);
    for (let i = 0; i < 3; i++) inv.gain('catharsis');
    inv.gain('grounding');
    const tags = kickCube(bus, 4, new Set()).tags;
    expect(tags.has(VOLATILE)).toBe(true);
    land(bus, 4, tags);
    expect(explode).toHaveBeenCalledTimes(1);
    expect(explode.mock.calls[0][3]).toBeCloseTo(1.8 * 1.3);
  });
});


describe('Symbolic Act: polarity', () => {
  it.each(['positive', 'negative'] as const)('captures %s at the time of throw', polarity => {
    const symbolicBomb = vi.fn();
    const { bus, inv } = rig([catharsis], symbolicBomb);
    inv.gain('catharsis');
    const thrown = bus.emit('throw', { cube: 9, material: 1, speed: 9, lift: 2, tags: new Set<string>(), polarity });
    land(bus, 9, thrown.tags);
    expect(symbolicBomb).toHaveBeenCalledTimes(1);
    expect(symbolicBomb.mock.calls[0][6]).toBe(polarity);
  });
  it('uses the polarity at the time of a Somatic Release kick', () => {
    const symbolicBomb = vi.fn();
    const { bus, inv } = rig([catharsis, grounding], symbolicBomb);
    inv.gain('catharsis'); inv.gain('grounding');
    const kicked = bus.emit('kick', { cube: 9, material: 1, speed: 6, lift: 3, tags: new Set<string>(), polarity: 'positive' });
    land(bus, 9, kicked.tags);
    expect(symbolicBomb).toHaveBeenCalledTimes(1);
    expect(symbolicBomb.mock.calls[0][6]).toBe('positive');
  });
});
