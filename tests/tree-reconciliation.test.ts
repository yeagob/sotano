import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AchievementKeeper } from '../src/game/achievement-keeper';
import { loadMeta, resetMeta, type MetaStore } from '../src/game/meta';
import { floorY } from '../src/world/floor';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, sfxWorld: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: silent, unlockAudio: () => {} };
});
let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  ({ Game } = await import('../src/game/game'));
  vi.unstubAllGlobals();
}, 60000);

function memory(): MetaStore {
  let value: string | null = null;
  return { read: () => value, write: text => { value = text; } };
}

describe('Tree reconciliation', () => {
  it('merges room memories between tabs and preserves them through reset', () => {
    const store = memory();
    const a = new AchievementKeeper(loadMeta(store), store);
    const b = new AchievementKeeper(loadMeta(store), store);
    a.recordRoom('1/2/3'); b.recordRoom('2/4/5');
    const after = loadMeta(store);
    expect(after.alliedRooms?.sort()).toEqual(['1/2/3', '2/4/5']);
    expect(resetMeta(after, store).alliedRooms?.sort()).toEqual(['1/2/3', '2/4/5']);
  });

  it('remembers a room only when the whole original roster is alive and friendly', () => {
    const g: any = Object.create(Game.prototype);
    const room = { floor: 2, gx: 2, gz: 3, type: 'normal', enemies: ['a', 'b'] };
    const friend = (faction: string, alive = true) => ({ alive, faction, tags: new Set(['tree-room:2/2/3']) });
    const recordRoom = vi.fn();
    Object.assign(g, { enemies: { list: [friend('self'), friend('projection')] }, keeper: { recordRoom }, checkTreeFloors() {} });
    g.rememberFriendlyRoom(room);
    expect(recordRoom).not.toHaveBeenCalled();
    g.enemies.list[1].faction = 'self';
    g.enemies.list[1].alive = false;
    g.rememberFriendlyRoom(room);
    expect(recordRoom).not.toHaveBeenCalled();
    g.enemies.list[1].alive = true;
    g.rememberFriendlyRoom(room);
    expect(recordRoom).toHaveBeenCalledWith('2/2/3');
  });

  it('does not record or materialise profile friendships on floor five', () => {
    const g: any = Object.create(Game.prototype);
    const room = { floor: 5, gx: 2, gz: 3, type: 'normal', enemies: ['a'] };
    const recordRoom = vi.fn(), roomAllied = vi.fn(() => true), checkTreeFloors = vi.fn();
    Object.assign(g, { enemies: { list: [{ alive: true, faction: 'self', tags: new Set(['tree-room:5/2/3']) }] },
      keeper: { recordRoom, roomAllied }, checkTreeFloors });
    g.rememberFriendlyRoom(room);
    expect(recordRoom).not.toHaveBeenCalled();
    expect(checkTreeFloors).toHaveBeenCalledTimes(1);
    g.visitTreeRoom(room);
    expect(roomAllied).not.toHaveBeenCalled();
  });

  it('awards Yin and Yang on floor five only after same-run alliance to the four earlier bosses', () => {
    const g: any = Object.create(Game.prototype);
    const floors = new Map(Array.from({ length: 5 }, (_, i) => [i + 1, {
      boss: `boss${i}`, rooms: [{ floor: i + 1, gx: 2, gz: 3, type: 'normal', enemies: ['a'] }],
    }]));
    const bossRooms = new Map(Array.from({ length: 5 }, (_, i) => [i + 1, { defeated: true, allyThisRun: false }]));
    const emit = vi.fn();
    const keeper = {
      live: true, debugRun: false, bossAllied: () => true, roomAllied: () => false,
      unlocked: (id: string) => id === 'tree.one-voice',
    };
    Object.assign(g, { floors, bossRooms, bus: { emit }, keeper, journalAuthentic: () => false });
    g.checkTreeFloors(); // inherited alliances do not count
    g.creditBossAlly(5); // arriving too early does not award
    for (let floor = 1; floor < 5; floor++) g.creditBossAlly(floor);
    expect(emit).not.toHaveBeenCalled(); // the last missing boss was an earlier one, not the fifth
    bossRooms.get(5)!.defeated = false;
    g.creditBossAlly(5);
    expect(emit).not.toHaveBeenCalled();
    bossRooms.get(5)!.defeated = true;
    keeper.debugRun = true;
    g.creditBossAlly(5);
    expect(emit).not.toHaveBeenCalled();
    keeper.debugRun = false;
    g.creditBossAlly(5); // reaffirm the fifth once the four previous alliances are in place
    expect(emit).toHaveBeenCalledExactlyOnceWith('treeReconciled', { kind: 'five-bosses' });
  });

  it('a deep boss made friendly returns to its shadow faction on departure; a deep projection stays friendly, in older saves too', () => {
    const g: any = Object.create(Game.prototype);
    const room = { id: 700, floor: 7 };
    const being = (id: number, kind: string) => ({ id, def: 'doubt', kind: 'projection', room: room.id, alive: true,
      faction: 'projection', targetId: 1, tags: new Set<string>(), hp: 100, maxHp: 100, spec: { kind } });
    const enemy = being(3, 'boss'), friend = being(4, 'projection'), old = being(5, 'projection');
    Object.assign(g, { rooms: new Map([[room.id, room]]), enemies: { list: [enemy, friend, old] }, bus: { emit() {} } });
    for (const e of [enemy, friend, old]) g.setFaction(e, 'self', 'mender');
    old.tags.add('shadow-visit');
    expect(enemy.tags.has('shadow-visit')).toBe(true);
    g.leaveShadowRoom(room);
    expect(enemy.faction).toBe('projection');
    expect([friend.faction, old.faction]).toEqual(['self', 'self']);
    expect(enemy.tags.has('shadow-visit')).toBe(false);
  });

  it('raises from the landing, lets the player fall from the lip, and rearms only after leaving', () => {
    const g: any = Object.create(Game.prototype);
    const bottom = floorY(1), top = bottom + 15;
    const hole = { x: 10, z: 10, size: 2, yTop: top - 1 };
    const b = { x: 11, z: 11, y: bottom, hw: .3, vy: 0, onGround: true };
    Object.assign(g, { player: { body: b }, floors: new Map([[0, { hole }]]),
      bossRooms: new Map([[0, { open: true }], [1, { lift: true }]]),
      particles: { mote() {} }, liftMotesAt: 0, ridingLift: null, liftSpent: null, time: 1 });
    g.liftWind(); expect(b.vy).toBe(7);
    b.y = top; b.vy = 0; g.liftWind();
    b.y = top - 1; b.vy = -4; b.onGround = false; g.liftWind(); expect(b.vy).toBe(-4);
    b.y = bottom; b.onGround = true; b.vy = 0; g.liftWind(); expect(b.vy).toBe(0);
    b.x = 14; g.liftWind();
    b.x = 11; g.liftWind(); expect(b.vy).toBe(7);
  });
});
