// The Wanderer's walk and its lap (docs/design/built/presences/WANDERER.md). It walks the cells of its room's circuit in
// order at the player's walking pace, turning at each cell, and never leaves them; a player who follows it within reach for
// one whole lap is owed the gift, a step behind for up to the grace keeps the lap, and letting go longer resets it. The
// walk is driven the way the enemy system drives it: the
// behaviour sets a unit wish, and the body moves at the pace (exact motion here; the physics is the enemy system's).

import { describe, expect, it } from 'vitest';
import { ROOM_TEMPLATES, WANDERER_ROOM } from '../src/content/rooms';
import { PRESENCES } from '../src/content/presences';
import wanderer from '../src/content/presences/wanderer';
import { FOLLOW_GRACE, FOLLOW_REACH, WANDERER_ARRIVE, WANDERER_PACE, WanderLap, circuitCells } from '../src/content/presences/wanderer-walk';
import { WALK } from '../src/physics/jump';
import { walkCircuit } from '../src/enemies/behaviours';
import type { Enemy, EnemyCtx } from '../src/enemies/types';

const room = ROOM_TEMPLATES.find(t => t.id === WANDERER_ROOM)!;
const loop = circuitCells(room, { x0: 0, z0: 0, flipX: false, flipZ: false })!;
const DT = 1 / 60;
const onLoop = (x: number, z: number, cells: readonly (readonly [number, number])[] = loop) =>
  cells.some(([c, r]) => c === Math.floor(x) && r === Math.floor(z));

/** One walker: the Wanderer's behaviour on its own body, moved at the pace each frame. */
function walker(cells: readonly (readonly [number, number])[] = loop, seq = 0) {
  const body = { x: cells[seq][0] + 0.5, z: cells[seq][1] + 0.5 };
  const e = { body, seq, wishX: 0, wishZ: 0, pulse: 0 } as unknown as Enemy;
  const ctx = { circuit: () => cells } as unknown as EnemyCtx;
  const behaviour = walkCircuit({ arrive: WANDERER_ARRIVE });
  return {
    e, body,
    step(dt = DT) {
      behaviour.update(e, ctx);
      body.x += e.wishX * WANDERER_PACE * dt;
      body.z += e.wishZ * WANDERER_PACE * dt;
    },
  };
}

describe('the Wanderer\'s walk: cell by cell, in order', () => {
  it('advances one cell per arrival, and its index returns to the start after the circuit length', () => {
    const w = walker(loop, 0);
    let arrivals = 0, last = w.e.seq;
    for (let t = 0; t < 60 * 60 * 3 && arrivals < loop.length; t++) {
      w.step();
      if (w.e.seq !== last) {
        expect((w.e.seq - last + loop.length) % loop.length).toBe(1);
        arrivals++;
        last = w.e.seq;
      }
    }
    expect(arrivals).toBe(loop.length);
    expect(w.e.seq).toBe(0);
  });

  it('never leaves the cells of its circuit, over two full laps', () => {
    const w = walker(loop, 5);
    let outside = 0;
    for (let t = 0; t < Math.ceil(2 * loop.length / WANDERER_PACE / DT) + 60; t++) {
      w.step();
      if (!onLoop(w.body.x, w.body.z)) outside++;
    }
    expect(outside).toBe(0);
  });

  it('walks only the cells it is given: a small loop of four cells holds it to those four', () => {
    const square: [number, number][] = [[3, 3], [4, 3], [4, 4], [3, 4]];
    const w = walker(square, 0);
    let outside = 0;
    for (let t = 0; t < 60 * 60; t++) {
      w.step();
      if (!onLoop(w.body.x, w.body.z, square)) outside++;
    }
    expect(outside).toBe(0);
    expect(w.e.seq).toBeGreaterThanOrEqual(0);
    expect(w.e.seq).toBeLessThan(square.length);
  });

  it('keeps one steady pace: every frame moves the body WANDERER_PACE blocks a second', () => {
    const w = walker(loop, 0);
    for (let t = 0; t < 600; t++) {
      const before = { x: w.body.x, z: w.body.z };
      w.step();
      expect(Math.hypot(w.body.x - before.x, w.body.z - before.z)).toBeCloseTo(WANDERER_PACE * DT, 9);
    }
  });

  it('stands still when its room has no loop', () => {
    const e = { body: { x: 1, z: 1 }, seq: 0, wishX: 3, wishZ: 3, pulse: 0 } as unknown as Enemy;
    walkCircuit({ arrive: WANDERER_ARRIVE }).update(e, { circuit: () => null } as unknown as EnemyCtx);
    expect(e.wishX).toBe(0);
    expect(e.wishZ).toBe(0);
  });

  it('reads the flips of its room: a mirrored room walks the mirrored cells', () => {
    const mirrored = circuitCells(room, { x0: 10, z0: 5, flipX: true, flipZ: false })!;
    expect(mirrored[0]).toEqual([10 + 12, 5]);
    expect(mirrored.length).toBe(loop.length);
    const both = circuitCells(room, { x0: 0, z0: 0, flipX: true, flipZ: true })!;
    expect(both[0]).toEqual([12, 6]);
  });

  it('is a presence that walks: the Wanderer has a pace and its circuit behaviour, and no other presence moves', () => {
    expect(wanderer.speed).toBe(WANDERER_PACE);
    expect(wanderer.behaviour.name).toBe('circuit');
    expect(WANDERER_PACE).toBeGreaterThan(0);
    expect(WANDERER_ARRIVE).toBeLessThan(0.5);
    for (const def of PRESENCES) {
      if (def.id === 'wanderer') continue;
      expect(def.speed, def.id).toBe(0);
      expect(def.behaviour.name, def.id).toBe('still');
    }
  });
});

describe('the Wanderer\'s lap: the gift is owed for one whole lap followed', () => {
  it('a player who follows for one complete lap completes it, on the arrival that brings the index back to the start', () => {
    const w = walker(loop, 3);
    const lap = new WanderLap();
    expect(lap.observe(true, w.e.seq, loop.length, DT)).toBe(false);
    let changes = 0, prev = w.e.seq, doneAt = -1;
    for (let t = 0; t < 60 * 60 * 3 && doneAt < 0; t++) {
      w.step();
      if (w.e.seq !== prev) { changes++; prev = w.e.seq; }
      if (lap.observe(true, w.e.seq, loop.length, DT)) doneAt = changes;
    }
    expect(doneAt).toBe(loop.length);
    expect(w.e.seq).toBe(3);
    expect(lap.walked).toBe(loop.length);
  });

  it('a lap one cell short is not complete, and it is not complete again until the lap is walked', () => {
    const lap = new WanderLap();
    expect(lap.observe(true, 0, loop.length, DT)).toBe(false);
    for (let i = 1; i < loop.length; i++) expect(lap.observe(true, i, loop.length, DT), `cell ${i}`).toBe(false);
    expect(lap.observe(true, 0, loop.length, DT)).toBe(true);
  });

  it('letting go for longer than the grace ends the lap: the count is lost, and a new lap starts where the player comes back', () => {
    const w = walker(loop, 0);
    const lap = new WanderLap();
    lap.observe(true, w.e.seq, loop.length, DT);
    let walked = 0;
    for (let t = 0; t < 60 * 60 && walked < 20; t++) {
      const prev = w.e.seq;
      w.step();
      if (w.e.seq !== prev) walked++;
      lap.observe(true, w.e.seq, loop.length, DT);
    }
    expect(walked).toBe(20);
    expect(lap.walked).toBeGreaterThan(0);
    // out of reach for longer than the grace: the lap is gone
    for (let t = 0; t <= Math.ceil(FOLLOW_GRACE / DT) + 1; t++) { w.step(); lap.observe(false, w.e.seq, loop.length, DT); }
    expect(lap.walked).toBe(0);
    // back in reach: the lap starts again on the cell the Wanderer walks to now, and needs a full lap from there
    const restart = w.e.seq;
    lap.observe(true, restart, loop.length, DT);
    let changes = 0, prev = restart, doneAt = -1;
    for (let t = 0; t < 60 * 60 * 3 && doneAt < 0; t++) {
      w.step();
      if (w.e.seq !== prev) { changes++; prev = w.e.seq; }
      if (lap.observe(true, w.e.seq, loop.length, DT)) doneAt = changes;
    }
    expect(doneAt).toBe(loop.length);
  });

  it('a step behind for a moment keeps the lap: the cells walked while the player is just out of reach still count', () => {
    const w = walker(loop, 0);
    const lap = new WanderLap();
    lap.observe(true, w.e.seq, loop.length, DT);
    let changes = 0, prev = w.e.seq, doneAt = -1;
    for (let t = 0; t < 60 * 60 * 3 && doneAt < 0; t++) {
      w.step();
      // out of reach for one second in every four: never longer than the grace, so the lap goes on
      const inReach = t % 240 >= 60;
      if (w.e.seq !== prev) { changes++; prev = w.e.seq; }
      if (lap.observe(inReach, w.e.seq, loop.length, DT)) doneAt = changes;
    }
    expect(doneAt).toBe(loop.length);
  });

  it('the lap is complete only with the player in reach, and it stays complete until they are', () => {
    const lap = new WanderLap();
    lap.observe(true, 0, loop.length, DT);
    for (let i = 1; i < loop.length; i++) lap.observe(true, i, loop.length, DT);
    expect(lap.observe(false, 0, loop.length, DT)).toBe(false);
    expect(lap.observe(true, 0, loop.length, DT)).toBe(true);
  });

  it('a player who never comes within reach never completes a lap', () => {
    const w = walker(loop, 0);
    const lap = new WanderLap();
    for (let t = 0; t < 60 * 60 * 2; t++) {
      w.step();
      expect(lap.observe(false, w.e.seq, loop.length, DT)).toBe(false);
    }
  });

  it('the reach is a few blocks, and a lost step has a grace of two seconds: the constants are named and the lap uses them', () => {
    expect(FOLLOW_REACH).toBe(3);
    expect(FOLLOW_GRACE).toBe(2);
  });

  it('walks at the player base walking speed (issue #468), so a player keeps up without sprinting', () => {
    expect(WANDERER_PACE).toBe(WALK);
    expect(WALK).toBe(4.6);
  });
});
