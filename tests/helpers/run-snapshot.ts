// A full, valid run snapshot for the save tests (RUN-SAVE §6): every part filled, every kind of field present.

import { RUNTIME_STREAMS } from '../../src/core/rng';
import { GEN_VERSION } from '../../src/core/seed';
import { packVoxels, type RunSnapshot } from '../../src/save/run-snapshot';
import { RUN_VERSION } from '../../src/save/run-version';

export function sampleSnapshot(): RunSnapshot {
  const random = {} as RunSnapshot['random'];
  RUNTIME_STREAMS.forEach((name, i) => { random[name] = [i, i + 1, 0xffffffff, 7]; });
  return {
    header: { runVersion: RUN_VERSION, genVersion: GEN_VERSION, runId: '0badf00d', savedAt: 1764780000000, floor: 2, seedLabel: 'ABCD EFGH · v46', playMs: 123456 },
    inputs: { seed: 0xbeef, mastery: 12, difficulty: 1.12, rootsPage: 3, echoFloor: 4, echoKept: { kind: 'practice', item: 'kairos' }, staircase: true },
    world: { floors: [0, 1, 2], fingerprints: [1, 2, 3], stories: [0, 1], voxels: packVoxels([[5, 3], [900, 0]]), terrain: [{ chunk: [-40, 2, 7], li: 12, m: 4, kind: 3 }] },
    rooms: {
      visited: [10, 11], activated: [0, 1],
      rooms: [{ id: 10, cleared: true, started: true }, { id: 11, cleared: false, started: false }],
      challenges: [{ room: 12, entries: 1, done: false }],
      bosses: [{ floor: 1, spawned: true, defeated: true, open: true, asked: false, warned: true, rewarded: true }],
      room: 11, depth: 1, maxDepth: 2,
    },
    things: {
      chests: [{ opened: true, refused: false }], doors: [{ locked: false, broken: true }],
      pickups: [
        { type: 'item', x: 1.5, y: 2, z: 3.5, room: 10, item: 'kairos', carried: null, heart: 'red' },
        { type: 'part', x: 4, y: 5, z: 6, room: 11, item: null, carried: { part: 'doubt-eye' }, heart: 'red' },
      ],
      respawn: { x: 1, y: 2, z: 3 },
      labs: [{ at: 99, bulb: [7, { potion: 'clarity', iced: true }], brews: 2 }], kitchens: [{ at: 100, cooks: 1 }],
    },
    projections: {
      list: [{ id: 4, def: 'doubt', tier: 'yellow', faction: 'self', room: 10, x: 1, y: 2, z: 3, yaw: 0.5, hp: 5, maxHp: 10, scale: 1, tags: ['asleep'] }],
      spawnSeq: [[10, 3]], projectionTier: [[4, 'yellow']], byId: { presenceReplies: [[6, [2]]] }, allies: { projection: ['doubt'] },
    },
    player: {
      x: 1, y: 2, z: 3, yaw: 0.1, pitch: -0.2, hp: 20, layers: [{ kind: 'blue', hp: 8 }], starT: 0, blood: null, breath: 8,
      keys: 2, bombs: 3, hand: [4, { part: 'doubt-eye' }, { potion: 'clarity', echo: 'x' }], activeSlot: -1, polarity: 'negative', berserk: false,
      statuses: [['phase', 2.5]], potions: [{ potion: 'clarity', rooms: 2, locks: 0 }],
    },
    practices: {
      items: ['kairos', { id: 'stack-item', stacks: 2 }], memory: { kairos: { charge: 3 } },
      pools: { taken: ['kairos'], reserved: [['12', 'other']], reservedIds: ['other'] },
    },
    story: { flags: { guilt: false }, counters: { spirit: 3 }, lists: { codex: ['elder'] }, numbers: { charted: [1, 2] } },
    extra: {
      tunnels: [[4100, [150, 151, 152]]], releases: [[1, ['doubt', 'fear'], ['black', 'red']]],
      elder: { page: 'p3', at: 2, left: false, enemyId: 9 }, wanderLaps: [[7, true, 3, 5]], summoner: [[11, 12]],
      projectionSeq: [[4, 0]],
      worm: { state: 'hidden', warmth: 1, tamed: false, rodeTame: false, rewarded: false, walked: 12.5, appearances: 1, windows: [3.5], rng: [1, 2, 3, 4] },
      serpent: 1, rootsGuards: [['1,2,3', [5, 6, 7, 8]]], lavaSpent: 0.5,
      phase: { box: { x0: 1, y0: 2, z0: 3, x1: 4, y1: 5, z1: 6 }, room: 10, interior: { x0: 2, y0: 2, z0: 3, x1: 3, y1: 5, z1: 5 } },
      sources: [{ stat: 'maxHearts', layer: 'add', value: 1, source: 'blood-slot' }],
      book: { visited: ['a', 'b'], shown: 2, last: 'b', steps: 1, painted: [['a', 2]], here: 'b', ended: false },
    },
    random,
  };
}
