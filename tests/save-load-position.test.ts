import { describe, expect, it } from 'vitest';
import { recoveredLoadPosition } from '../src/game/load-position';
import { boxHits } from '../src/physics/voxel-collide';

const body = { x: 4.8, y: 1.4, z: 5.2, hw: .3, h: 1.8 };
const clear = () => false;

describe('restoring the player after world edits', () => {
  it('keeps a valid airborne, grounded or swimming position exactly', () => {
    expect(recoveredLoadPosition(clear, () => true, body, 100)).toEqual({ x: body.x, y: body.y, z: body.z });
  });
  it('checks the full footprint and finds the nearest head-clear height, not the top of a higher stack', () => {
    const solid = (x: number, y: number, z: number) => x === 5 && z === 5 && (y < 6 || y === 7 || y >= 11);
    const at = recoveredLoadPosition(solid, clear, body, 14);
    expect(at).toEqual({ x: body.x, y: 8, z: body.z });
    expect(boxHits(solid, at!.x, at!.y, at!.z, body.hw, body.h)).toBe(false);
  });
  it('searches well past a 24-block stack and does not place the player into hazardous cells', () => {
    const solid = (x: number, y: number) => x === 5 && (y < 40 || y === 43);
    const unsafe = (_x: number, y: number) => y === 40;
    expect(recoveredLoadPosition(solid, unsafe, body, 60)).toEqual({ x: body.x, y: 44, z: body.z });
  });
  it('uses a safe fallback only when the original column is fully blocked and refuses if there is none', () => {
    const solid = (x: number, y: number) => x === 5 || y < 0;
    const fallback = { x: 9.5, y: 0, z: 7.5 };
    expect(recoveredLoadPosition(solid, clear, body, 12, [fallback])).toEqual(fallback);
    expect(recoveredLoadPosition(solid, clear, body, 12)).toBeNull();
  });
});
