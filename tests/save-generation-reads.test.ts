// Generation reads the generated world, not what play changed (RUN-SAVE §7). This is INTENTIONAL and owner-accepted:
// the generation's own decisions (the staircase's air test, tree growth) read `genGet` / `generatedAt`, so a block the
// player placed in generated air beside the staircase, lava or a leaf, or a block the player broke, never changes what
// generation makes. Play writes stay in the data array and reach the save through the log; they do not reach generation.
// The order is the game's: the floors are carved, then play writes, then the staircase is carved when it unlocks.
// The control run has no play writes; the play run must produce the same generated world and the same fingerprints.

import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { FIRST_FLOOR, LAST_FLOOR } from '../src/world/floor';
import { STAIR_BOTTOM, STAIR_START_FLOOR, STAIR_TOP, carveStairNow, inWell } from '../src/world/staircase';
import { carveNext, startRun, type CarveRun } from './helpers/carve-run';

const LAVA_ELEMENT = 2; // elements.ts KEY: [null, 'water', 'lava', 'fire']
const NEIGHBOURS: [number, number, number][] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const CAP = 60;

function carvedDungeon(seed: number): CarveRun {
  const run = startRun(seed);
  for (let k = FIRST_FLOOR; k <= LAST_FLOOR; k++) carveNext(run, k);
  return run;
}

function generatedWorld(run: CarveRun): Uint8Array {
  const out = new Uint8Array(run.w.data.length);
  for (let i = 0; i < out.length; i++) out[i] = run.w.generatedAt(i);
  return out;
}

describe('generation reads the generated world, not the play writes (RUN-SAVE §7, intentional)', () => {
  for (const seed of [0xBEEF, 42]) {
    it(`seed ${seed.toString(16)}: play beside the staircase, lava, leaves and at broken blocks does not change generation`, { timeout: 180000 }, () => {
      // the generated world before the staircase: what the staircase's own air test reads
      const control = carvedDungeon(seed);
      const preStair = generatedWorld(control);
      carveStairNow(control.w, control.floors.filter(Boolean), STAIR_START_FLOOR);
      const baseline = generatedWorld(control);

      const played = carvedDungeon(seed);
      const w = played.w;
      const sx = w.sx, sy = w.sy, sz = w.sz;
      const at = (x: number, y: number, z: number) => w.idx(x, y, z);
      const placeInAir: number[] = [], breakSolid: number[] = [];
      for (let z = 1; z < sz - 1; z++) for (let y = 1; y < sy - 1; y++) for (let x = 1; x < sx - 1; x++) {
        const i = at(x, y, z);
        if (preStair[i] === AIR) {
          // every well cell in the stair's height: the staircase's air-tested steps are among them
          const stairSide = inWell(x, z) && y >= STAIR_BOTTOM && y <= STAIR_TOP;
          const leafSide = NEIGHBOURS.some(([dx, dy, dz]) => preStair[at(x + dx, y + dy, z + dz)] === MAT.leaves);
          const lavaSide = NEIGHBOURS.some(([dx, dy, dz]) => control.w.elemAtIndex(at(x + dx, y + dy, z + dz)) === LAVA_ELEMENT);
          if (stairSide || ((leafSide || lavaSide) && placeInAir.length < CAP)) placeInAir.push(i);
        } else if (preStair[i] === MAT.stone && breakSolid.length < CAP) {
          breakSolid.push(i);
        }
      }
      expect(placeInAir.length, 'play targets in generated air').toBeGreaterThan(0);
      expect(breakSolid.length, 'broken blocks').toBeGreaterThan(0);

      w.enableLog();
      for (const i of placeInAir) w.set(...w.coords(i), MAT.stone);
      for (const i of breakSolid) w.set(...w.coords(i), AIR);
      // what generation's own reads see at the play targets: the generated block, not the player's
      for (const i of placeInAir) expect(w.genGet(...w.coords(i)), `genGet at placed cell ${i}`).toBe(preStair[i]);
      for (const i of breakSolid) expect(w.genGet(...w.coords(i)), `genGet at broken cell ${i}`).toBe(preStair[i]);
      carveStairNow(w, played.floors.filter(Boolean), STAIR_START_FLOOR);

      expect(played.fingerprints).toEqual(control.fingerprints);
      const after = generatedWorld(played);
      let diff = -1;
      for (let i = 0; i < after.length; i++) if (after[i] !== baseline[i]) { diff = i; break; }
      expect(diff, 'first generated cell that play changed').toBe(-1);
    });
  }
});
