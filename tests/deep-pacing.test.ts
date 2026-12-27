// The deep circles' pacing (issue #488, docs/design/built/levels/floors/PACING.md): quiet rooms break long runs of fights
// on floors 8 and 9, every other one a crossing that needs building, each with a chest; the random floors keep a Listener.
// Introduced at QUIET_DEEP_GENERATION; generation 63 builds none and generation 65 retains it.
import { describe, expect, it } from 'vitest';
import { buildRun } from './helpers';
import { level } from '../src/content/levels';
import { needsBuilding, needsBuildingIn, ROOM_TEMPLATES } from '../src/content/rooms';
import { GEN_VERSION, QUIET_DEEP_GENERATION, PRACTICES_REVIEW_GENERATION, usesQuietDeep } from '../src/core/seed';
import { RunRandom } from '../src/core/rng';
import { planDungeon, quietRoomsIn } from '../src/world/floor';

const SEEDS = [13, 7932, 15851];

describe('deep pacing (#488)', () => {
  it('is enabled in the current generation, and leaves generation 63 untouched', () => {
    expect(QUIET_DEEP_GENERATION).toBe(64);
    expect(GEN_VERSION).toBeGreaterThan(PRACTICES_REVIEW_GENERATION);
    expect(usesQuietDeep(GEN_VERSION)).toBe(true);
    expect(usesQuietDeep(QUIET_DEEP_GENERATION - 1)).toBe(false);
    for (const seed of SEEDS) {
      const rr = new RunRandom(seed, QUIET_DEEP_GENERATION - 1);
      const dungeon = planDungeon(rr);
      for (let k = 0; k < dungeon.plans.length; k++) expect(quietRoomsIn(rr, k, dungeon.plans[k])).toEqual([]);
    }
  });

  it('only floors with calm get quiet rooms', () => {
    const rr = new RunRandom(SEEDS[0], QUIET_DEEP_GENERATION);
    const dungeon = planDungeon(rr);
    for (let k = 0; k < dungeon.plans.length; k++) {
      const quiet = quietRoomsIn(rr, k, dungeon.plans[k]);
      if (level(k).calm) expect(quiet.length).toBeGreaterThan(0);
      else expect(quiet).toEqual([]);
    }
  });

  for (const seed of SEEDS) it(`paces floors 8 and 9 and keeps a Listener on 6 to 9 (seed ${seed})`, () => {
    const run = buildRun(seed, 10);
    const tally = [0, 0];
    for (const k of [8, 9]) {
      const f = run.floors[k], plan = run.dungeon.plans[k];
      const quiet = quietRoomsIn(run.rr, k, plan);
      const calm = level(k).calm!;
      for (const i of quiet) {
        expect(f.rooms[i].type).toBe('normal');
        expect(f.rooms[i].enemies).toEqual([]);
      }
      // a chest in every quiet room that has a free tile for one (a room of pools and pits may have none)
      const withChest = quiet.filter(i => f.chests.some(c => c.room === f.rooms[i].id)).length;
      expect(withChest).toBeGreaterThanOrEqual(Math.ceil(quiet.length * 0.75));
      // every other quiet room is a crossing: a template that needs building
      const crossings = quiet.filter((_, n) => n % 2 === 0).map(i => ROOM_TEMPLATES.find(t => t.id === f.rooms[i].template)!);
      expect(crossings.filter(t => needsBuilding(t)).length).toBeGreaterThan(0);
      // no walk from the start meets more than `calm` fights in a row, but at boss and challenge rooms, which always fight
      const fight = (i: number) => f.rooms[i].enemies.length > 0 || f.rooms[i].type === 'challenge' || f.rooms[i].type === 'boss';
      const runOf = new Array<number>(plan.rooms.length).fill(-1);
      runOf[plan.start] = 0;
      const queue = [plan.start];
      while (queue.length) {
        const i = queue.shift()!;
        for (const j of Object.values(plan.rooms[i].links) as number[]) {
          if (runOf[j] >= 0) continue;
          runOf[j] = fight(j) ? runOf[i] + 1 : 0;
          if (f.rooms[j].type === 'normal' || f.rooms[j].type === 'path') expect(runOf[j]).toBeLessThanOrEqual(calm);
          queue.push(j);
        }
      }
      expect(f.hole).toBeTruthy();
      // the crossings take building rooms, but the rooms that still fight keep half of them needing building (§5b)
      const fighting = f.rooms.filter(r => r.type === 'normal' && r.enemies.length > 0 && Object.keys(r.doors).length >= 2);
      const building = fighting.filter(r => needsBuildingIn(ROOM_TEMPLATES.find(t => t.id === r.template)!, r.flipX, r.flipZ, Object.keys(r.doors))).length;
      tally[0] += fighting.length; tally[1] += building;
    }
    expect(tally[1] / tally[0], `${tally[1]} of ${tally[0]} fighting rooms need building`).toBeGreaterThanOrEqual(0.5);
    for (const k of [6, 7, 8, 9]) {
      const listener = run.floors[k].rooms.filter(r => r.presence === 'listener');
      expect(listener.length).toBe(1);
      expect(listener[0].enemies).toEqual([]);
    }
  }, 120000);
});
