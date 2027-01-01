import { describe, expect, it } from 'vitest';
import { AchievementKeeper } from '../src/game/achievement-keeper';
import { loadMeta, mergeMeta, resetMeta, type MetaStore } from '../src/game/meta';
import { rootsGateDoor, rootsGateOf, rootsLapHalfway, rootsRightDoor, rootsThresholdPractice } from '../src/game/roots-onboarding';
import type { FloorResult } from '../src/world/floor';

const rooms = [
  { id: 8, type: 'start', template: 'roots-hall', floor: 0 },
  { id: 7, type: 'treasure', template: 'roots-gift', floor: 0 },
  { id: 9, type: 'normal', template: 'roots-step-easy', floor: 0 },
  { id: 10, type: 'boss', template: 'roots-door', floor: 0 },
  { id: 0, type: 'normal', template: 'roots-bridge-easy', floor: 0 },
];
const doors = [[8, 7], [8, 9], [8, 10], [0, 9]].map((rooms, id) => ({ id, rooms }));
const floor = { rooms, doors, hole: { room: 10 }, pedestals: [{ room: 10, chest: false }, { room: 7, chest: true }] } as unknown as FloorResult;

describe('the guided first lap', () => {
  it('only closes the initial left-hand and descent doors, not the right-hand door or another lesson', () => {
    expect(rootsRightDoor(floor)?.id).toBe(0);
    expect(floor.doors.filter(d => rootsGateDoor(floor, d)).map(d => d.id)).toEqual([1, 2]);
    expect(floor.doors.map(d => rootsGateOf(floor, d))).toEqual([undefined, 'left', 'threshold', undefined]);
  });

  it('releases the initial doors on the halfway bridge in both home variants, never on a lower floor', () => {
    expect(rootsLapHalfway({ floor: 0, template: 'roots-bridge' })).toBe(true);
    expect(rootsLapHalfway(rooms[4]!)).toBe(true);
    expect(rootsLapHalfway({ floor: 1, template: 'roots-bridge' })).toBe(false);
    expect(rootsLapHalfway(rooms[1]!)).toBe(false);
  });

  it('recognises the threshold practice, not a practice from the first meditation or another room', () => {
    expect(rootsThresholdPractice(floor, 10)).toBe(true);
    expect(rootsThresholdPractice(floor, 7)).toBe(false);
    expect(rootsThresholdPractice(undefined, 10)).toBe(false);
  });

  it('remembers each broken gate across reloads, tabs and imports, never from a debug run', () => {
    let save: string | null = null;
    const store: MetaStore = { read: () => save, write: data => { save = data; } };
    const game = new AchievementKeeper(loadMeta(store), store), stale = new AchievementKeeper(loadMeta(store), store);
    game.debugRun = true;
    game.recordGateBroken('left');
    game.debugRun = false;
    game.recordGateBroken(undefined);
    expect(save).toBeNull();
    game.recordGateBroken('threshold');
    expect(loadMeta(store).brokenGates).toEqual(['threshold']);
    stale.recordGateBroken('left');
    expect(loadMeta(store).brokenGates).toEqual(['left', 'threshold']);
    expect(new AchievementKeeper(loadMeta(store), store).gateBroken('threshold')).toBe(true);
    expect(mergeMeta(loadMeta(store), loadMeta({ read: () => null, write: () => {} })).brokenGates).toEqual(['left', 'threshold']);
    expect(loadMeta({ read: () => JSON.stringify({ v: 4, brokenGates: ['other', 3, 'left', 'left'] }), write: () => {} }).brokenGates).toEqual(['left']);
    expect(resetMeta(loadMeta(store), store).brokenGates).toBeUndefined();
  });

  it('remembers the successful first toll once per profile across reloads, tabs and merged imports', () => {
    let save: string | null = null;
    const store: MetaStore = { read: () => save, write: data => { save = data; } };
    const game = new AchievementKeeper(loadMeta(store), store), stale = new AchievementKeeper(loadMeta(store), store);
    game.live = false;
    expect(game.firstTollLesson()).toBe(false);
    expect(save).toBeNull();
    game.live = true; game.debugRun = true;
    expect(game.firstTollLesson()).toBe(false);
    game.debugRun = false;
    expect(game.firstTollLesson()).toBe(true);
    expect(loadMeta(store).tollLessonSeen).toBe(true);
    expect(game.firstTollLesson()).toBe(false);
    expect(stale.firstTollLesson()).toBe(false);
    expect(new AchievementKeeper(loadMeta(store), store).firstTollLesson()).toBe(false);
    expect(mergeMeta(loadMeta(store), loadMeta({ read: () => null, write: () => {} })).tollLessonSeen).toBe(true);
    expect(resetMeta(loadMeta(store), store).tollLessonSeen).toBe(true);
  });
});
