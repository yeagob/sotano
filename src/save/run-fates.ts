import type { RunSnapshot } from './run-snapshot';

export type Fate = 'kept' | 'rebuilt';
type Fields<T> = { readonly [K in keyof Required<T>]: Fate };

export interface RunFates {
  readonly header: Fields<RunSnapshot['header']>;
  readonly inputs: Fields<RunSnapshot['inputs']>;
  readonly world: Fields<RunSnapshot['world']>;
  readonly rooms: Fields<RunSnapshot['rooms']>;
  readonly things: Fields<RunSnapshot['things']>;
  readonly projections: Fields<RunSnapshot['projections']>;
  readonly player: Fields<RunSnapshot['player']>;
  readonly practices: Fields<RunSnapshot['practices']>;
  readonly story: Fields<RunSnapshot['story']>;
  readonly extra: Fields<RunSnapshot['extra']>;
  readonly random: Fields<RunSnapshot['random']>;
}

export const RUN_FATES: RunFates = {
  header: {
    runVersion: 'rebuilt', genVersion: 'rebuilt', seedLabel: 'rebuilt',
    runId: 'kept', savedAt: 'kept', floor: 'kept', playMs: 'kept',
  },
  inputs: {
    seed: 'kept', mastery: 'kept', difficulty: 'kept', rootsPage: 'kept', echoFloor: 'kept', echoKept: 'kept',
    staircase: 'kept', lucidUnlocked: 'kept',
    treeLayout: 'rebuilt', rootsCurve: 'rebuilt', branchMobilityOnly: 'rebuilt', wallSlideBranchOnly: 'rebuilt',
    finiteExterior: 'rebuilt', rapportTierThree: 'rebuilt', rootsExitAltarBehind: 'rebuilt', rootsHome: 'rebuilt', rootsOnboarding: 'rebuilt', ascent: 'rebuilt',
  },
  world: { floors: 'rebuilt', fingerprints: 'rebuilt', stories: 'rebuilt', voxels: 'rebuilt', terrain: 'rebuilt' },
  rooms: {
    maxDepth: 'kept', bosses: 'kept',
    liftSpent: 'rebuilt', visited: 'rebuilt', activated: 'rebuilt', rooms: 'rebuilt', challenges: 'rebuilt',
    room: 'rebuilt', depth: 'rebuilt',
  },
  things: {
    openedOuterChests: 'kept',
    chests: 'rebuilt', doors: 'rebuilt', pickups: 'rebuilt', respawn: 'rebuilt', labs: 'rebuilt', kitchens: 'rebuilt',
  },
  projections: {
    nextAllyGiftSlot: 'kept', allies: 'kept', byId: 'kept',
    list: 'rebuilt', spawnSeq: 'rebuilt', projectionTier: 'rebuilt',
  },
  player: {
    hp: 'kept', layers: 'kept', starT: 'kept', blood: 'kept', keys: 'kept', bombs: 'kept', hand: 'kept',
    handCharges: 'kept', handChargeVersion: 'kept', activeSlot: 'kept', polarity: 'kept', berserk: 'kept', potions: 'kept',
    x: 'rebuilt', y: 'rebuilt', z: 'rebuilt', yaw: 'rebuilt', pitch: 'rebuilt', breath: 'rebuilt', statuses: 'rebuilt', affirmationCooldownMs: 'kept',
  },
  practices: { items: 'kept', memory: 'kept', pools: 'kept' },
  story: { flags: 'kept', counters: 'kept', lists: 'kept', numbers: 'kept' },
  extra: {
    exteriorPartClaims: 'kept', harbourSpent: 'kept', homeMeetings: 'kept', mountainWildlife: 'kept', releases: 'kept',
    worm: 'kept', lavaSpent: 'kept', sources: 'kept', book: 'kept',
    habitatMemory: 'rebuilt', iceGuards: 'rebuilt', iceSquadCount: 'rebuilt', iceBeamBlocks: 'rebuilt', tunnels: 'rebuilt',
    elder: 'rebuilt', wanderLaps: 'rebuilt', summoner: 'rebuilt', projectionSeq: 'rebuilt', serpent: 'rebuilt', rootsGuards: 'rebuilt',
  },
  random: { drops: 'kept', loot: 'kept', ai: 'kept', guard: 'kept', hearts: 'kept', gifts: 'kept', echo: 'kept' },
};

export const REBUILT_NAMES: Readonly<Record<'byId' | 'flags' | 'counters' | 'lists' | 'numbers', readonly string[]>> = {
  byId: ['presenceReplies', 'childBuilds'],
  flags: ['stoneGone'],
  counters: ['rootsHearts'],
  lists: ['rootsDrawn'],
  numbers: ['charted'],
};
