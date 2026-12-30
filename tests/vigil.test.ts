import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import vigil from '../src/content/presences/vigil';
import { HOME_WALK, lapRoute, VigilLap } from '../src/game/vigil-lap';
import { VigilKeeper, type VigilHost } from '../src/game/vigil-keeper';
import { locales } from '../src/i18n';
import type { FloorResult } from '../src/world/floor';

const at = (template: string, x0: number, z0: number, type = 'normal') => ({ template, x0, z0, type, w: 13, d: 7, y0: 151, hx: x0, hz: z0 });
const rooms = [
  at('roots-hall', 113, 89, 'start'), at('roots-step', 128, 89), at('roots-dig', 128, 80), at('roots-mend', 128, 71), at('roots-pit', 128, 62),
  at('roots-bridge', 113, 62), at('roots-seal', 98, 62), at('roots-crates', 98, 71), at('roots-spring', 98, 80), at('roots-gift', 98, 89), at('roots-door', 113, 98),
];
const floor = { rooms, spawn: [119.5, 152, 92.5] } as unknown as FloorResult;

function table(still = false) {
  const log: string[] = [];
  const root = new THREE.Group();
  const host: VigilHost = {
    root,
    solid: (_x, y) => y < 152,
    doors: shown => log.push(shown ? 'doors' : 'no doors'),
    eye: () => ({ x: 119.5, y: 153.62, z: 92.5, yaw: Math.PI, pitch: 0 }),
    still: () => still,
    fade: way => log.push('fade ' + way),
  };
  const keeper = new VigilKeeper(host);
  keeper.place(floor);
  return { keeper, log, root };
}

describe('the guide of the opening', () => {
  it('puts nothing in the start room until the opening wakes it, and nothing after', () => {
    const { keeper, root } = table();
    expect(root.children).toHaveLength(0);
    keeper.dawn(0.1, 1);
    expect(root.children).toHaveLength(1);
    keeper.guide({ say: () => undefined, hush: () => undefined, done: () => undefined });
    for (let t = 0; keeper.walking && t < 60; t += 0.05) keeper.step(0.05);
    expect(keeper.walking).toBe(false);
    expect(root.children).toHaveLength(0);
  });

  it('has the returning guide’s first toll card in every language', () => {
    for (const words of Object.values(locales)) {
      expect(words['presence.vigil.toll.name']).toBeTruthy();
      expect(words['presence.vigil.toll.line']).toBeTruthy();
    }
  });

  it('holds the first toll figure until the card ends and never seals other doors', () => {
    const { keeper, root, log } = table();
    keeper.appearForToll();
    expect(keeper.tollShowing).toBe(true);
    expect(root.children).toHaveLength(1);
    expect(keeper.walking).toBe(false);
    keeper.endToll();
    expect(keeper.tollShowing).toBe(false);
    expect(root.children).toHaveLength(0);
    expect(log).toEqual([]);
  });

  it('fades above a sealed threshold without clipping through its floor', () => {
    const at = { x: 119.5, y: 153.62, z: 92.5, yaw: Math.PI, pitch: 0 };
    const lap = new VigilLap(lapRoute(rooms)!, 152, at, [117.4, 95.5], false, at, 0.4, false);
    for (let t = 0; t < HOME_WALK.back! - 0.05; t += 0.05) lap.step(0.05);
    expect(lap.size).toBe(0);
    expect(lap.flame.y).toBeGreaterThan(152);
  });

  it.each([false, true])('guides the opening west round the house, to the way down and back to the spawn (still views: %s)', still => {
    const { keeper, log } = table(still);
    const said: string[] = [];
    expect(keeper.guide({ say: line => said.push(line), hush: () => undefined, done: () => said.push('done') })).toBe(true);
    if (!still) expect(keeper.view).toEqual(keeper.greeting);
    let last = keeper.view!, t = 0, west = Infinity, south = -Infinity;
    while (keeper.walking && t < 60) {
      last = keeper.view!;
      if (t < 8) west = Math.min(west, last.x);
      south = Math.max(south, last.z);
      keeper.step(0.05);
      t += 0.05;
    }
    expect(t).toBeLessThanOrEqual(HOME_WALK.seconds + 0.2);
    expect(west).toBeLessThan(111);
    expect(south).toBeGreaterThan(96.5);
    expect(Math.hypot(last.x - 119.5, last.z - 92.5)).toBeLessThan(0.01);
    expect(last.pitch).toBeCloseTo(0, 2);
    expect(said).toEqual([...HOME_WALK.stops.map(s => s.line), 'done']);
    expect(log.filter(l => !l.startsWith('fade'))).toEqual(['no doors', 'doors']);
  });

  it('goes down the hole before the view turns back', () => {
    const lap = new VigilLap(lapRoute(rooms)!, 152, { x: 119.5, y: 153.62, z: 92.5, yaw: Math.PI, pitch: 0 }, [117.4, 95.5], false);
    for (let t = 0; t < HOME_WALK.back! - 0.05; t += 0.05) lap.step(0.05);
    expect(lap.size).toBe(0);
    expect(lap.flame.y).toBeLessThan(152);
    lap.step(3);
    expect(lap.size).toBe(0);
  });

  it('leaves the walk at once when the opening is skipped', () => {
    const { keeper, log } = table();
    const said: string[] = [];
    keeper.guide({ say: line => said.push(line), hush: () => undefined, done: () => said.push('done') });
    keeper.step(0.5);
    keeper.endLap();
    expect(keeper.walking).toBe(false);
    expect(said).toEqual([HOME_WALK.stops[0].line]);
    expect(log).toEqual(['no doors', 'doors']);
  });
});

describe('the path of the walk', () => {
  const from = { x: 119.5, y: 153.62, z: 92.5, yaw: Math.PI, pitch: 0 };
  it('leaves from the eyes of the player, never jumps, and keeps the flame ahead', () => {
    const lap = new VigilLap(lapRoute(rooms)!, 152, from, [117.4, 95.5], false);
    let last = lap.view;
    expect([last.x, last.y, last.z]).toEqual([from.x, from.y, from.z]);
    for (let t = 0; t < HOME_WALK.travel; t += 1 / 60) {
      lap.step(1 / 60);
      const v = lap.view, f = lap.flame;
      expect(Math.hypot(v.x - last.x, v.z - last.z)).toBeLessThan(0.25);
      if (t > 2) expect(Math.hypot(f.x - v.x, f.z - v.z)).toBeLessThan(4);
      last = v;
    }
  });

  it('has no path on a floor without the ring', () => {
    expect(lapRoute(rooms.slice(0, 5))).toBeNull();
  });
});

it('is a being of the light with a flame of its own', () => {
  expect(vigil.model.filter(p => p.joint === 'flame' || p.joint === 'tip')).toHaveLength(8);
  expect(vigil.presence).toBe(true);
});
