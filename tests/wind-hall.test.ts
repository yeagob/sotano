// The wind-hall (issue #556, docs/design/built/levels/rooms/TEMPLATES.md): its stair is on the player's side of the
// obsidian wall, so from every door the walk reaches every open tile of the room, the far side included, in every
// orientation. The plugs in the walls are dug first: a plug is the way through a wall, and building through it is the
// room's intended first step.

import { describe, expect, it } from 'vitest';
import { CELL_STACK, doorApproach, flipped, MARKERS, ROOM_TEMPLATES, validateTemplate, walkReach, type RoomTemplate } from '../src/content/rooms';
import { walkRoute } from './helpers/walker';

const wind = ROOM_TEMPLATES.find(t => t.id === 'wind-hall')!;
const dug = (t: RoomTemplate): RoomTemplate => ({ ...t, rows: t.rows.map(r => r.replace(/E/g, '.')) });
const ORIENTATIONS: [boolean, boolean][] = [[false, false], [true, false], [false, true], [true, true]];

describe('wind-hall: the stair reaches the far side (issue #556)', () => {
  it('the template passes the validator', () => {
    expect(validateTemplate(wind)).toEqual([]);
  });

  for (const [fx, fz] of ORIENTATIONS) {
    it(`flip ${fx ? 'x' : '-'}${fz ? 'z' : '-'}: from every door, every open tile is walkable`, () => {
      const t = dug(wind);
      const ft = flipped(t, fx, fz);
      const open: string[] = [];
      ft.rows.forEach((row, r) => [...row].forEach((ch, c) => { if (MARKERS.has(ch)) open.push(`${c},${r}`); }));
      expect(open.length).toBeGreaterThan(0);
      const doors = Object.entries(doorApproach(ft));
      expect(doors.length).toBeGreaterThan(0);
      for (const [side, tiles] of doors) {
        const [c, r] = tiles![1];
        const reach = walkReach(t, fx, fz, [c, r]);
        expect(open.filter(k => !reach.has(k)), `from the ${side} door`).toEqual([]);
      }
    });
  }

  it('the player walks it: west door, through the dug plugs, up the stair, over the obsidian, down to the far side', () => {
    const t = dug(wind);
    const layer = t.layers![0];
    // a block is solid at its height index; the floor is index -1; the room's outside is wall
    const solid = (x: number, y: number, z: number) => {
      const c = Math.floor(x), r = Math.floor(z), k = Math.floor(y);
      if (k < 0) return true;
      if (c < 0 || r < 0 || c >= t.rows[0].length || r >= t.rows.length) return k < 8;
      if (layer.rows[r][c] === 'b' && k === layer.y) return true;
      const ch = t.rows[r][c];
      if (ch === 'X') return k < 6;
      return k < (CELL_STACK[ch]?.h ?? 0);
    };
    const at = (c: number, r: number, level: number) => ({ x: c + 0.5, y: level, z: r + 0.5 });
    const route = [
      at(11, 3, 0), at(13, 3, 0), at(17, 3, 0), at(22, 3, 0),
      at(23, 4, 1), at(23, 3, 2), at(23, 2, 3), at(23, 1, 4), at(23, 0, 5), at(24, 0, 6), at(24, 3, 6), at(26, 3, 0),
    ];
    expect(walkRoute(solid, { x: 0.5, y: 0, z: 3.5 }, route).ok).toBe(true);
  });
});
