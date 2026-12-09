import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { SandFall } from '../src/world/sand-fall';
import { VoxelWorld } from '../src/world/world';

describe('pre-landmark exterior compatibility', () => {
  it('the v50/v51 queue still consumes its whole removal budget on old sand and cannot bore hard terrain', () => {
    const w = new VoxelWorld(16, 16, 16), fall = new SandFall();
    w.onChange = (x,y,z)=>fall.changed(w,x,y,z);
    for (let x=1;x<8;x++) {
      w.set(x,2,1,MAT.stone); w.set(x,3,1,MAT.sand);
      fall.remove(x,3,1);
    }
    w.set(9,3,1,MAT.obsidian);
    fall.remove(9,3,1);
    // Opposite sides of the world: a waiting fall must not change the old removal-first schedule.
    w.set(12,2,1,MAT.stone); w.set(12,4,1,MAT.sand); fall.changed(w,12,3,1);
    expect(fall.step(w,3,undefined,false)).toBe(3);
    expect(w.get(3,3,1)).toBe(AIR);
    expect(w.get(12,4,1)).toBe(MAT.sand);
    while(fall.pending)fall.step(w,3,undefined,false);
    expect(w.get(9,3,1)).toBe(MAT.obsidian);
    expect(w.get(12,3,1)).toBe(MAT.sand);
  });
});
