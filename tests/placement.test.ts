import { describe, expect, it } from 'vitest';
import { cellOverlap, PLACE_NUDGE_MAX, placementShift } from '../src/game/placement';
import { boxHits } from '../src/physics/voxel-collide';

// A body 0.6 wide and 1.8 tall, standing on the floor at the origin (its centre on x, z).
const body = (x: number, z: number) => ({ x, y: 0, z, hw: 0.3, h: 1.8 });

describe('placing a block where the body stands', () => {
  it('finds no overlap when the body is clear of the cell', () => {
    expect(cellOverlap(body(0.5, 0.5), 1, 0, 0)).toBeNull();
  });

  it('finds no overlap when the body only touches the cell face', () => {
    // body reaches x=0.8; the cell starts at x=0.8
    expect(cellOverlap(body(0.5, 0.5), 0.8, 0, 0.5)).toBeNull();
  });

  it('reports a shallow overlap and the way out along the shallowest axis', () => {
    // body x spans 0.0..0.6 center 0.3; cell at x=0.5 (cell x 0.5..1.5): overlap 0.1 on x
    const o = cellOverlap(body(0.3, 0.5), 0.5, 0, 0.5)!;
    expect(o.axis).toBe(0);
    expect(o.depth).toBeCloseTo(0.1);
    expect(o.dir).toBe(-1); // the body is on the cell's low side, so it is pushed toward -x
  });

  it('pushes along z when z is the shallow axis', () => {
    // body z spans 0.0..0.6, the cell starts at z=0.5: 0.1 deep, pushed toward -z
    const o = cellOverlap(body(0.5, 0.3), 0, 0, 0.5)!;
    expect(o.axis).toBe(2);
    expect(o.depth).toBeCloseTo(0.1);
    expect(o.dir).toBe(-1);
  });

  it('a quarter of a block or less is nudgeable, deeper is not', () => {
    // body x spans 0.1..0.7 (0.2 into the cell at x=0.5): nudgeable
    expect(cellOverlap(body(0.4, 0.5), 0.5, 0, 0.5)!.depth).toBeLessThanOrEqual(PLACE_NUDGE_MAX);
    // body x spans 0.5..1.1 and z 0.4..1.0: both overlaps are 0.5 deep, so the body is refused
    expect(cellOverlap(body(0.8, 0.7), 0.5, 0, 0.5)!.depth).toBeGreaterThan(PLACE_NUDGE_MAX);
  });

  it('ignores a cell above the body\'s head', () => {
    expect(cellOverlap(body(0.5, 0.5), 0, 2, 0)).toBeNull();
  });
});

describe('making room for a block placed on the body', () => {
  type Solid = (x: number, y: number, z: number) => boolean;
  const ground: Solid = (_x, y) => y < 0;
  const wall: Solid = (x, y, z) => ground(x, y, z) || z < 0;
  const stand = (x: number, z: number, y = 0) => ({ x, y, z, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: y === 0 });
  const back = { x: 0, z: 1 };
  const safe = () => true;
  const settled = (solid: Solid, b: ReturnType<typeof stand>, cell: [number, number, number], s: { x: number; y: number; z: number }) =>
    !boxHits((x, y, z) => solid(x, y, z) || (x === cell[0] && y === cell[1] && z === cell[2]), b.x + s.x, b.y + s.y, b.z + s.z, b.hw, b.h);

  it('lifts the body onto a block placed underfoot or at the foot of a wall', () => {
    for (const b of [stand(0.5, 0.5), stand(0.5, 0.31)]) {
      const s = placementShift(wall, safe, b, 0, 0, 0, back)!;
      expect(s).toMatchObject({ x: 0, y: 1, z: 0 });
      expect(settled(wall, b, [0, 0, 0], s)).toBe(true);
    }
  });

  it('lifts a jumping body only by what is missing', () => {
    expect(placementShift(ground, safe, stand(0.5, 0.5, 0.6), 0, 0, 0, back)!.y).toBeCloseTo(0.4);
  });

  it('pushes the body away from the wall when there is no room above or the block is at the head', () => {
    const low: Solid = (x, y, z) => wall(x, y, z) || y === 2;
    for (const [solid, y] of [[low, 0], [wall, 1]] as const) {
      const b = stand(0.5, 0.31), s = placementShift(solid, safe, b, 0, y, 0, back)!;
      expect(s).toMatchObject({ x: 0, y: 0 });
      expect(b.z + s.z).toBeCloseTo(1.31);
      expect(settled(solid, b, [0, y, 0], s)).toBe(true);
    }
  });

  it('never pushes over a drop, into harm or through a block, and refuses with nowhere to go', () => {
    const ledge: Solid = (_x, y, z) => (y < 0 && z < 1) || z < 0 || y === 2;
    const b = stand(0.5, 0.31);
    const s = placementShift(ledge, safe, b, 0, 0, 0, back)!;
    expect(s.z).toBe(0);
    expect(Math.abs(s.x)).toBeGreaterThan(0);
    const shaft: Solid = (x, y, z) => y < 0 || y === 2 || x !== 0 || z !== 0;
    expect(placementShift(shaft, safe, b, 0, 0, 0, back)).toBeNull();
    expect(placementShift(wall, () => false, b, 0, 0, 0, back)).toBeNull();
  });

  it('keeps the small nudge, and the old refusal for what is not a block', () => {
    const s = placementShift(ground, safe, stand(0.5, 1.2), 0, 0, 0, back)!;
    expect(s.y).toBe(0);
    expect(s.z).toBeCloseTo(0.11);
    expect(placementShift(ground, safe, stand(0.5, 0.5), 0, 0, 0, back, false)).toBeNull();
  });
});
