import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import vigil, { VIGIL_FADES, VIGIL_WELCOME, vigilArrival, type VigilRecord } from '../src/content/presences/vigil';
import type { Enemy } from '../src/enemies/types';
import { HOME_WALK, LAP_SECONDS, LAP_STOPS, lapRoute, VigilLap } from '../src/game/vigil-lap';
import { VigilKeeper, type VigilHost } from '../src/game/vigil-keeper';
import { defaultMeta, loadMeta, mergeMeta, resetMeta, saveMeta } from '../src/game/meta';
import type { FloorResult } from '../src/world/floor';

const at = (template: string, x0: number, z0: number, type = 'normal') => ({ template, x0, z0, type, w: 13, d: 7, y0: 151, hx: x0, hz: z0 });
const rooms = [
  at('roots-hall', 113, 89, 'start'), at('roots-step', 128, 89), at('roots-dig', 128, 80), at('roots-mend', 128, 71), at('roots-pit', 128, 62),
  at('roots-bridge', 113, 62), at('roots-seal', 98, 62), at('roots-crates', 98, 71), at('roots-spring', 98, 80), at('roots-gift', 98, 89), at('roots-door', 113, 98),
];
const floor = { rooms, spawn: [119.5, 152, 92.5] } as unknown as FloorResult;
const quiet = { awoke: false, awake: false, shadow: false, faded: false, fades: 0 };

function table(record?: VigilRecord, still = false) {
  const log: string[] = [];
  const state = { record, read: null as (() => void) | null, run: 'now' };
  const host: VigilHost = {
    root: new THREE.Group(),
    solid: (_x, y) => y < 152,
    spawn: (def, x, y, z, tags) => ({ id: 1, def: def.id, spec: def, alive: true, tags, body: { x, y, z } }) as unknown as Enemy,
    parts: () => [],
    figure: () => undefined, settle: () => undefined, doors: () => undefined,
    record: () => state.record,
    keep: r => { state.record = r; },
    run: () => state.run,
    eye: () => ({ x: 119.5, y: 153.62, z: 92.5, yaw: Math.PI, pitch: 0 }),
    still: () => still,
    hold: () => log.push('hold'), free: () => log.push('free'),
    card: (_n, line, read) => { log.push(line); state.read = read; },
    closeCard: () => { state.read = null; },
    ask: () => log.push('ask'),
    say: line => log.push(line),
    hush: () => undefined, quiet: () => true,
    fade: way => log.push('fade ' + way),
    onLap: on => log.push(on ? 'lap' : 'back'),
  };
  const keeper = new VigilKeeper(host);
  keeper.place(floor);
  return { keeper, log, state };
}
const spawn = { x: 119.5, y: 152, z: 92.5 }, beside = { x: 117.4, y: 152, z: 94.4 };
const wait = (k: VigilKeeper, where: typeof spawn, seconds = 3) => { for (let i = 0; i < seconds * 20; i++) k.update(0.05, where, true); };

describe('the words of an arrival', () => {
  it('welcomes a save that has not met it, whatever came before', () => {
    expect(vigilArrival(undefined, { ...quiet, awake: true, shadow: true, faded: true, fades: 1 })).toEqual({ kind: 'welcome' });
  });

  it('speaks the first line that applies, and the awakening and the Shadow once', () => {
    const now = { awoke: false, awake: true, shadow: true, faded: true, fades: 1 };
    expect(vigilArrival({ run: 'a' }, now)?.line).toBe('presence.vigil.awake');
    expect(vigilArrival({ run: 'a', awake: true }, now)?.line).toBe('presence.vigil.shadow');
    expect(vigilArrival({ run: 'a', awake: true, shadow: true }, now)?.line).toBe(VIGIL_FADES[0]);
    expect(vigilArrival({ run: 'a', awake: true, shadow: true }, { ...now, awoke: true })?.line).toBe('presence.vigil.awake');
    expect(vigilArrival({ run: 'a' }, quiet)).toBeNull();
  });

  it('goes through its three lines one death at a time', () => {
    expect([1, 2, 3, 4].map(fades => vigilArrival({ run: 'a' }, { ...quiet, faded: true, fades })?.line)).toEqual([...VIGIL_FADES, VIGIL_FADES[0]]);
  });
});

describe('the guide in the start room', () => {
  it('reads its four cards once and offers no lap on that first run', () => {
    const { keeper, log, state } = table();
    keeper.arrive(quiet);
    wait(keeper, spawn);
    for (let i = 0; i < VIGIL_WELCOME.length; i++) state.read!();
    expect(log).toEqual(['hold', ...VIGIL_WELCOME, 'free']);
    expect(state.record).toEqual({ run: 'now' });
    wait(keeper, beside);
    expect(log).not.toContain('ask');
  });

  it('closes every card at once and counts them as read', () => {
    const { keeper, log, state } = table();
    keeper.arrive(quiet);
    wait(keeper, spawn);
    keeper.leaveWords();
    expect(log).toEqual(['hold', VIGIL_WELCOME[0], 'free']);
    expect(state.record).toEqual({ run: 'now' });
  });

  it('offers the lap once a run, and again when a good intention reaches it', () => {
    const { keeper, log } = table({ run: 'before' });
    keeper.arrive(quiet);
    wait(keeper, spawn);
    expect(log).toEqual([]);
    wait(keeper, beside);
    keeper.answer(false);
    wait(keeper, spawn);
    wait(keeper, beside);
    expect(log).toEqual(['ask']);
    keeper.hear(true, 0.5, true, true);
    expect(log).toEqual(['ask', 'ask']);
  });

  it('grows small under a bad intention, says so once, and a good one lifts it', () => {
    const { keeper, log } = table({ run: 'before' });
    keeper.hear(false, 1, true, true);
    keeper.hear(false, 1, true, true);
    wait(keeper, beside);
    expect(log).toEqual(['presence.vigil.hushed']);
    keeper.hear(true, 5, true, true);
    wait(keeper, beside);
    expect(log).toEqual(['presence.vigil.hushed', 'ask']);
  });

  it.each([false, true])('leaves with the lap and comes back within thirty seconds (still views: %s)', still => {
    const { keeper, log } = table({ run: 'before' }, still);
    keeper.answer(true);
    let t = 0;
    while (keeper.walking && t < 40) { keeper.step(0.05, false); t += 0.05; }
    expect(t).toBeLessThanOrEqual(LAP_SECONDS + 0.2);
    expect(log.filter(l => l.startsWith('presence'))).toEqual(LAP_STOPS.map(s => s.line));
    expect(log.at(-2)).toBe('back');
    expect(log.at(-1)).toBe('fade in');
    expect(log.filter(l => l === 'fade out')).toHaveLength(still ? 6 : 1);
  });

  it.each([false, true])('guides the opening west round the house, to the way down and back to the spawn (still views: %s)', still => {
    const { keeper, log } = table(undefined, still);
    const said: string[] = [];
    expect(keeper.guide({ say: line => said.push(line), hush: () => undefined, done: () => said.push('done') })).toBe(true);
    if (!still) expect(keeper.view).toEqual(keeper.greeting);
    let last = keeper.view!, t = 0, west = Infinity, south = -Infinity;
    while (keeper.walking && t < 60) {
      last = keeper.view!;
      if (t < 8) west = Math.min(west, last.x);
      south = Math.max(south, last.z);
      keeper.step(0.05, false);
      t += 0.05;
    }
    expect(t).toBeLessThanOrEqual(HOME_WALK.seconds + 0.2);
    expect(west).toBeLessThan(111);
    expect(south).toBeGreaterThan(96.5);
    expect(Math.hypot(last.x - 119.5, last.z - 92.5)).toBeLessThan(0.01);
    expect(last.pitch).toBeCloseTo(0, 2);
    expect(said).toEqual([...HOME_WALK.stops.map(s => s.line), 'done']);
    expect(log.filter(l => !l.startsWith('fade'))).toEqual([]);
  });

  it('goes down the hole before the view turns back', () => {
    const lap = new VigilLap(lapRoute(rooms, true)!, 152, { x: 119.5, y: 153.62, z: 92.5, yaw: Math.PI, pitch: 0 }, [117.4, 95.5], false, HOME_WALK);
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
    keeper.step(0.5, false);
    keeper.endLap();
    expect(keeper.walking).toBe(false);
    expect(said).toEqual([HOME_WALK.stops[0].line]);
    expect(log).toEqual([]);
  });

  it('ends the lap with any key', () => {
    const { keeper } = table({ run: 'before' });
    keeper.answer(true);
    for (let i = 0; i < 40; i++) keeper.step(0.05, false);
    keeper.step(0.05, true);
    for (let i = 0; i < 10; i++) keeper.step(0.05, false);
    expect(keeper.walking).toBe(false);
  });
});

describe('the path of the lap', () => {
  const from = { x: 119.5, y: 153.62, z: 92.5, yaw: Math.PI, pitch: 0 };
  it('leaves from the eyes of the player, never jumps, and keeps the flame ahead', () => {
    const lap = new VigilLap(lapRoute(rooms)!, 152, from, [117.4, 95.5], false);
    let last = lap.view;
    expect([last.x, last.y, last.z]).toEqual([from.x, from.y, from.z]);
    for (let t = 0; t < LAP_SECONDS - 0.5; t += 1 / 60) {
      lap.step(1 / 60);
      const v = lap.view, f = lap.flame;
      expect(Math.hypot(v.x - last.x, v.z - last.z)).toBeLessThan(0.25);
      if (t > 2) expect(Math.hypot(f.x - v.x, f.z - v.z)).toBeLessThan(4);
      last = v;
    }
  });

  it('is not offered on a floor without the ring', () => {
    expect(lapRoute(rooms.slice(0, 5))).toBeNull();
  });
});

describe('the save remembers the guide', () => {
  it('keeps the first meeting and both lines through a merge and a reset, and drops a broken one', () => {
    const a = { ...defaultMeta(), vigil: { run: 'a', awake: true as const } }, b = { ...defaultMeta(), vigil: { run: 'b', shadow: true as const } };
    expect(mergeMeta(a, b).vigil).toEqual({ run: 'a', awake: true, shadow: true });
    let held: string | null = null;
    const store = { read: () => held, write: (s: string) => { held = s; } };
    saveMeta(a, store);
    expect(loadMeta(store).vigil).toEqual({ run: 'a', awake: true });
    expect(resetMeta(loadMeta(store), store).vigil).toEqual({ run: 'a', awake: true });
    held = JSON.stringify({ ...defaultMeta(), vigil: { run: 3 } });
    expect(loadMeta(store).vigil).toBeUndefined();
  });
});

it('is a being of the light with a flame of its own', () => {
  expect(vigil.model.filter(p => p.name === 'vigil-flame')).toHaveLength(8);
  expect(vigil.presence).toBe(true);
});
