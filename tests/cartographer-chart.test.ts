// The Cartographer's chart (CARTOGRAPHER.md): a part of the mind charts the whole floor, on the star map, as if walked.

import { describe, expect, it } from 'vitest';
import { floorStarMap, NO_MARKS, type FloorInput } from '../src/game/star-map';

// Three rooms in a row: 1 - 2 - 3, linked by the plan (room indices 0..2 hold ids 1..3).
const floor: FloorInput = {
  plan: { w: 3, h: 1, rooms: [{ links: { e: 1 } }, { links: { w: 0, e: 2 } }, { links: { w: 1 } }] },
  rooms: [
    { id: 1, gx: 0, gz: 0, type: 'normal' },
    { id: 2, gx: 1, gz: 0, type: 'normal' },
    { id: 3, gx: 2, gz: 0, type: 'vault' },
  ],
};

describe('the Cartographer charts the whole floor (CARTOGRAPHER.md)', () => {
  it('without a chart, only the rooms walked and their neighbours are on the star map', () => {
    const map = floorStarMap(floor, 1, new Set([1]), 1, NO_MARKS);
    expect(map.stars.map(s => s.id).sort()).toEqual([1, 2]);
  });

  it('a chart puts every room of the floor on the star map, linked as the walked ones are', () => {
    const marks = { ...NO_MARKS, charted: new Set([1, 2, 3]) };
    const map = floorStarMap(floor, 1, new Set(), 1, marks);
    expect(map.stars.map(s => s.id).sort()).toEqual([1, 2, 3]);
    expect(map.stars.find(s => s.id === 3)?.state).toBe('known');
    expect(map.lines.length).toBe(2);
  });

  it('a room walked keeps its visited state when the floor is charted', () => {
    const marks = { ...NO_MARKS, charted: new Set([1, 2, 3]) };
    const map = floorStarMap(floor, 1, new Set([2]), 2, marks);
    expect(map.stars.find(s => s.id === 2)?.state).toBe('here');
    expect(map.stars.find(s => s.id === 1)?.state).toBe('known');
  });
});
