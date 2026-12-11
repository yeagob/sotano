import { describe, expect, it } from 'vitest';
import { outerMapSlice, outerMapZone, outerMapSampleDue, outerMapNextSample, OUTER_MAP_RADIUS } from '../src/game/outer-local-map';
import { starMapSvg, starMapTitle } from '../src/game/star-map';
import { BIOME } from '../src/world/biomes';
import { outerMapInk } from '../src/game/outer-local-map';
import { createIceTemple } from '../src/world/ice-temple';

describe('exterior landmark map', () => {
  it('switches to the castle at its actual bounds and returns to ordinary map outside', () => {
    const ice = createIceTemple(42, 0, 0), s = ice.structure;
    expect(outerMapZone({ ice }, 100, ice.entrance.x, 100 + ice.entrance.d, ice.entrance.z)).toBe('ice');
    expect(outerMapZone({ ice }, 100, s.x1 + 10, 100 + ice.entrance.d, s.z0)).toBe('ice');
    expect(outerMapZone({ ice }, 100, s.x1 + 50, 100, s.z0)).toBeNull();
    expect(outerMapZone(undefined, 100, 0, 100, 0)).toBeNull();
  });
  it('follows the player and reflects a broken wall without saved map metadata', () => {
    let blocked = true;
    const solid = (x: number, y: number, z: number) => blocked && x === 103 && y === 5 && z === 200;
    const before = outerMapSlice(100.5, 5, 200.5, solid);
    expect(before).toHaveLength((OUTER_MAP_RADIUS * 2 + 1) ** 2);
    expect(before.find(c => c.x === 3 && c.z === 0)?.wall).toBe(true);
    blocked = false;
    expect(outerMapSlice(100.5, 5, 200.5, solid).find(c => c.x === 3 && c.z === 0)?.wall).toBe(false);
    blocked = true;
    expect(outerMapSlice(101.5, 5, 200.5, solid).find(c => c.x === 2 && c.z === 0)?.wall).toBe(true);
  });
  it('renders the same local slice in the large map without secret markers', () => {
    const cells = outerMapSlice(2, 5, 2, (x, y, z) => x === 3 && y === 5 && z === 2);
    const map = { kind: 'outer' as const, cells };
    expect(starMapTitle(map)).toBeTruthy();
    expect(starMapSvg(map)).toContain('viewBox="0 0 31 31"');
  });

  it('uses the seed-specific biome on all four approaches even outside authored bounds or above the tree foot', () => {
    for (const [kind, zone] of [[BIOME.sea,'port'],[BIOME.desert,'desert'],[BIOME.mountains,'mountain'],[BIOME.ice,'ice']] as const)
      expect(outerMapZone({},100,3200,130,-824,kind)).toBe(zone);
  });
  it('distinguishes a current-floor path, overlapping upper story, wall and drop in a single bounded slice', () => {
    let calls = 0;
    const cells = outerMapSlice(2.4,8.0,2.4,(x,y) => { calls++; return y === 10 || (x === 3 && y === 9) || (x === 2 && y === 7); });
    const ink = (x:number) => outerMapInk(cells.find(c => c.x === x && c.z === 0)!);
    expect([ink(0),ink(1),ink(2)]).toEqual(['bone.paper','bone.faded','ink.void']);
    expect(calls).toBeLessThanOrEqual(3 * 31 ** 2);
  });

  it('limits voxel reads while moving or turning', () => {
    let wait = 0, samples = 0;
    for (let frame = 0; frame < 600; frame++) {
      wait -= 1 / 60;
      if (outerMapSampleDue(wait)) { samples++; wait = outerMapNextSample(true); }
    }
    expect(samples).toBeLessThanOrEqual(50);
    expect(outerMapNextSample(false)).toBe(0.5);
  });

});
