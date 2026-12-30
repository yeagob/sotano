import { readFileSync } from 'node:fs';
import { MAT } from '../src/content/materials';
import { describe, expect, it } from 'vitest';
import { decodeSave } from '../src/save/file';
import { GEN_VERSION } from '../src/core/seed';
import { runAction } from './helpers/run-action';
import { RunAutosave } from '../src/save/run-autosave';
import { NEW_RUN_RULES } from '../src/world/new-run-rules';
import { migrateRun } from '../src/save/run-migrate';
import { runFromPart, runPart } from '../src/save/run-part';
import { encodeRunSnapshot } from '../src/save/run-snapshot';
import { decodeRunSnapshot } from '../src/save/run-snapshot-parse';
import { MemoryRunStore } from '../src/save/run-store';
import { RUN_VERSION } from '../src/save/run-version';
import { OLD_RUNS, oldRun, oldRunPart, stored } from './helpers/old-runs';

type Any = any;
const idOf = (i: Any): string => (typeof i === 'string' ? i : i.id);
const deep = OLD_RUNS.filter(n => n.endsWith('-deep'));
const RICH = deep.at(-1)!;

describe('a run of an older generation, read by this build (#1283)', () => {
  it('has a recorded run of many generations', () => {
    expect(deep.length).toBeGreaterThanOrEqual(16);
  });

  it.each(OLD_RUNS)('%s keeps what belongs to the player and drops the place', async name => {
    const old = await oldRun(name), s = migrateRun(old)!;
    expect(s).not.toBeNull();
    expect(s.header).toMatchObject({ runVersion: RUN_VERSION, genVersion: GEN_VERSION, runId: old.header.runId, playMs: old.header.playMs, floor: old.header.floor });
    expect(s.inputs).toMatchObject({ ...NEW_RUN_RULES, seed: old.inputs.seed, mastery: old.inputs.mastery, rootsPage: old.inputs.rootsPage });
    expect(s.practices.items.map(idOf)).toEqual(old.practices.items.map(idOf));
    expect(s.player).toMatchObject({ hp: old.player.hp, keys: old.player.keys, bombs: old.player.bombs, hand: old.player.hand, layers: old.player.layers });
    expect(s.rooms.maxDepth).toBe(old.rooms.maxDepth);
    expect(s.rooms.bosses.map(b => b.floor)).toEqual(old.rooms.bosses.filter((b: Any) => b.defeated).map((b: Any) => b.floor));
    expect(s.story.flags.heardLesson ?? false).toBe(old.story.flags.heardLesson ?? false);
    expect(s.projections.allies).toMatchObject(old.projections.allies);
    expect(s.world.floors).toEqual([]);
    expect(s.things.pickups).toEqual([]);
    expect(s.projections.list).toEqual([]);
    expect(s.wake).toBe('card');
    expect(decodeRunSnapshot(encodeRunSnapshot(s))).toEqual(s);
  });

  it('maps the old greatest charge to stage four when waking a previous generation', async () => {
    const old = await oldRun(RICH);
    old.player.hand = [MAT.stone, MAT.dirt, MAT.brick];
    old.player.handCharges = [-3, 3, 2];
    delete old.player.handChargeVersion;
    const next = migrateRun(old)!;
    expect(next.player.handCharges).toEqual([-4, 4, 2]);
    expect(next.player.handChargeVersion).toBe(2);
    expect(decodeRunSnapshot(encodeRunSnapshot(next))).toEqual(next);
  });

  it('remembers the Presence that had taken its leave, and only that one', async () => {
    const old = await oldRun(RICH);
    const left = old.story.lists.codex.filter((id: string) => !old.projections.list.some((e: Any) => e.def === id));
    expect(left).toHaveLength(1);
    expect(migrateRun(old)!.story.lists.gone).toEqual(left);
    old.story.lists.departed = ['echo', 'listener'];
    expect(migrateRun(old)!.story.lists.gone).toEqual(['echo']);
  });

  it.each(['stations-v50', 'stations-v51'])('%s, a file a real browser wrote, wakes too', async name => {
    const file = await decodeSave(new Uint8Array(readFileSync(new URL(`./fixtures/${name}.rootsave`, import.meta.url)))) as Any;
    const s = runFromPart(file.run)!;
    expect(s.wake).toBe('card');
    expect(s.header.runId).toBe(file.run.snapshot.header.runId);
    expect(s.practices.items.map(idOf)).toEqual(file.run.snapshot.practices.items.map(idOf));
  });

  it('does not touch the snapshot it reads', async () => {
    const old = await oldRun(RICH), before = structuredClone(old);
    migrateRun(old);
    expect(old).toEqual(before);
  });

  it('drops an unknown piece and keeps the rest', async () => {
    const old = await oldRun(RICH);
    old.practices.items.push('no-such-practice', { id: 'gone-too', stacks: 2 }, 7);
    old.practices.memory['no-such-practice'] = { a: 1 };
    old.player.hand.unshift({ part: 'no-such-part' });
    old.player.hand.push({ potion: 'no-such-potion' }, 'x', 999);
    old.player.activeSlot = 1;
    old.player.layers.push({ kind: 'glass', hp: 1 });
    old.player.potions.push({ potion: 'toString', rooms: 1, locks: 0 });
    old.story.lists.codex.push('nobody');
    old.story.lists.covenant = ['page', 'nothing'];
    old.story.lists.brandNew = ['kept as it is'];
    old.story.counters.spirit = 'lots';
    old.extra.releases = [[2, ['doubt', 'nobody'], ['black', 'red']]];
    old.extra.sources = [{ stat: 'nonsense', layer: 'add', value: 1, source: 'toll' }];
    old.extra.homeMeetings = { met: ['echo', 'nobody'], done: ['echo', 'child'], page: 7 };
    old.extra.worm = 'asleep';
    old.projections.allies.dragon = ['x'];
    old.somethingNew = { deep: true };
    const s = migrateRun(old)!;
    expect(s.practices.items.map(idOf)).not.toContain('no-such-practice');
    expect(s.practices.items.length).toBeGreaterThan(4);
    expect(s.practices.memory).not.toHaveProperty('no-such-practice');
    expect(s.player.hand).toHaveLength(3);
    expect(s.player.activeSlot).toBe(0);
    expect(s.player.layers).toEqual([{ kind: 'stone', hp: 2 }]);
    expect(s.player.potions.map(p => p.potion)).not.toContain('toString');
    expect(s.story.lists.codex).not.toContain('nobody');
    expect(s.story.lists.covenant).toEqual(['page']);
    expect(s.story.lists.brandNew).toEqual(['kept as it is']);
    expect(s.story.counters).not.toHaveProperty('spirit');
    expect(s.extra.releases).toEqual([[2, ['doubt'], ['black']]]);
    expect(s.extra.sources).toEqual([]);
    expect(s.extra.homeMeetings).toEqual({ met: ['echo'], done: ['echo'] });
    expect(s.extra.worm).toBeNull();
    expect(s.projections.allies).not.toHaveProperty('dragon');
  });

  it('survives any missing or broken section but the player and the practices', async () => {
    for (const section of ['inputs', 'world', 'rooms', 'things', 'projections', 'story', 'extra', 'random']) {
      for (const broken of [undefined, null, 7, [], 'x', { a: [{}] }]) {
        const old = await oldRun(RICH);
        old[section] = broken;
        const s = migrateRun(old);
        expect(s, `${section} ${JSON.stringify(broken)}`).not.toBeNull();
        expect(s!.inputs.seed).toBe(42);
        expect(s!.practices.items.length).toBeGreaterThan(4);
      }
    }
    for (const section of ['header', 'player', 'practices']) {
      const old = await oldRun(RICH);
      delete old[section];
      expect(migrateRun(old)).toBeNull();
    }
  });

  it('reads a dead run, a run at the end and a run in the Ego cave as runs that can go on', async () => {
    const old = await oldRun(RICH);
    old.player.hp = -2;
    old.header.floor = 10;
    old.rooms.depth = old.rooms.maxDepth = 9;
    old.rooms.bosses = Array.from({ length: 9 }, (_, i) => ({ floor: i + 1, spawned: true, defeated: true, open: true, asked: false, warned: false, rewarded: true, allyThisRun: true }));
    old.ego = { version: 1, phase: 'cave', position: [0, 2, 1000] };
    const s = migrateRun(old)!;
    expect(s.ego).toBeUndefined();
    expect(s.player.hp).toBe(0);
    expect(s.header.floor).toBe(9);
    expect(s.rooms.bosses).toHaveLength(9);
    expect(s.rooms.bosses.every(b => b.allyThisRun)).toBe(true);
  });

  it('returns to the pools what still lay on the ground, never what the player holds', async () => {
    const old = await oldRun(RICH), held = idOf(old.practices.items[0]);
    old.practices.pools.taken = ['acceptance', 'catharsis', held];
    old.things.pickups = [
      { type: 'item', item: 'acceptance', x: 0, y: 0, z: 0, room: 1, carried: null, heart: 'red' },
      { type: 'item', item: held, x: 0, y: 0, z: 0, room: 1, carried: null, heart: 'red' },
      { type: 'item', item: 'menders-thread', x: 0, y: 0, z: 0, room: 1, carried: null, heart: 'red' },
      { type: 'item', item: 'occamsrazor', x: 0, y: 0, z: 0, room: -1, carried: null, heart: 'red' },
    ];
    old.story.flags.wormKnifeLaid = true;
    old.story.flags.threadDropped = true;
    const s = migrateRun(old)!;
    expect(s.practices.pools.taken).toContain('catharsis');
    expect(s.practices.pools.taken).toContain(held);
    expect(s.practices.pools.taken).not.toContain('acceptance');
    expect(s.practices.items.map(idOf)).toContain('menders-thread');
    expect(s.story.lists.covenant).toContain('thread');
    expect(s.story.flags.wormKnifeLaid).toBeUndefined();
  });

  it('keeps the clouds won, in their order, and never offers a held gift again', async () => {
    const old = await oldRun(RICH);
    old.story.lists.cloudWins = ['panda', 'koala', 'horse'];
    old.story.lists.cloudGifts = ['self-distancing', 'nothing'];
    const s = migrateRun(old)!;
    expect(s.story.lists.cloudWins).toEqual(['panda', 'koala']);
    expect(s.story.lists.cloudGifts).toEqual(['self-distancing']);
  });

  it('refuses a run of this generation, a newer one and what is not a run', async () => {
    const old = await oldRun(RICH);
    expect(migrateRun({ ...old, header: { ...old.header, genVersion: GEN_VERSION } })).toBeNull();
    expect(migrateRun({ ...old, header: { ...old.header, genVersion: GEN_VERSION + 1 } })).toBeNull();
    expect(migrateRun({ ...old, header: { ...old.header, runVersion: RUN_VERSION - 1, genVersion: GEN_VERSION + 1 } })).toBeNull();
    expect(migrateRun({ ...old, header: { ...old.header, runVersion: RUN_VERSION - 1, genVersion: GEN_VERSION } })).not.toBeNull();
    for (const bad of [null, 1, 'x', [], {}, { header: {} }]) expect(migrateRun(bad)).toBeNull();
  });
});

describe('the store and a file with an older run (#1283)', () => {
  it('offers Continue and leaves the stored bytes alone until the run is adopted', async () => {
    const store = new MemoryRunStore(), run = await stored(await oldRun(RICH));
    await store.write(run);
    const save = new RunAutosave(store, () => 9000), found = await save.open();
    expect(found.kind).toBe('resumable');
    expect(save.writable).toBe(false);
    expect(save.saveNow({ snapshot: () => (found as Any).snapshot })).toBe(false);
    await save.discard();
    expect(await store.read()).toEqual(run);
    save.allowReplacingOlder();
    expect(save.adopt((found as Any).snapshot)).toBe(true);
    await save.flush();
    expect((await store.read())!.header.genVersion).toBe(GEN_VERSION);
  });

  it('keeps the wake until the card is read, then stays in the clouds without it', async () => {
    const store = new MemoryRunStore();
    await store.write(await stored(await oldRun(RICH)));
    const save = new RunAutosave(store), s = (await save.open() as Any).snapshot;
    save.allowReplacingOlder();
    save.adopt(s);
    await save.flush();
    expect((await new RunAutosave(store).open() as Any).snapshot.wake).toBe('card');
    expect(save.woken('another')).toBe(false);
    expect(save.woken(s.header.runId)).toBe(true);
    expect(save.woken(s.header.runId)).toBe(false);
    await save.flush();
    expect((await new RunAutosave(store).open() as Any).snapshot.wake).toBe('quiet');
  });

  it('keeps an older run that cannot be read protected, and a refused write leaves it as it was', async () => {
    const store = new MemoryRunStore(), run = await stored(await oldRun(RICH));
    const broken = { header: run.header, bytes: run.bytes.slice(0, 40) };
    await store.write(broken);
    const save = new RunAutosave(store);
    expect((await save.open()).kind).toBe('unsupported');
    expect(save.writable).toBe(false);
    expect(await store.read()).toEqual(broken);

    await store.write({ header: { ...run.header, runId: 'someone' }, bytes: run.bytes });
    expect((await new RunAutosave(store).open()).kind).toBe('unsupported');

    await store.write(run);
    const second = new RunAutosave(store), found = await second.open() as Any;
    store.write = async () => false;
    second.allowReplacingOlder();
    second.adopt(found.snapshot);
    await second.flush();
    expect(await store.read()).toEqual(run);
  });

  it('exports and imports the run', async () => {
    const store = new MemoryRunStore();
    await store.write(await stored(await oldRun(RICH)));
    const save = new RunAutosave(store);
    await save.open();
    const out = runPart((await save.savedRun())!);
    expect(out.genVersion).toBe(GEN_VERSION);
    expect(runFromPart(JSON.parse(JSON.stringify(out)))!.wake).toBe('card');
    const part = await oldRunPart(RICH);
    expect(runAction(part)).toBe('replace');
    expect(runFromPart(part)!.header.runId).toBe('a1b2c3d4');
    expect(runFromPart({ ...part, genVersion: part.genVersion - 1 })).toBeNull();
    expect(runFromPart({ ...part, snapshot: { header: part.snapshot.header } })).toBeNull();
  });
});
