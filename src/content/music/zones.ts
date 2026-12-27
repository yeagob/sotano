// What music plays where (issue #217, the sotano-music skill §4, docs/design/built/feel/music/ZONES.md).
// This is the one table to edit to change a zone's music: a zone names a pool for exploring, one for a fight and one for a
// boss, with their chances. A pool is a set of segments (public/audio/music/manifest.json) chosen by song and energy, so
// one song can fill many zones. The ids are the code's: level keys (src/content/levels.ts), the tree's story keys
// (src/world/tree.ts), the Outer Void's biomes (src/world/biomes.ts), the sky's animals (src/sky/types.ts).

/** A segment's loudness class, from the segmentation script: 1 quiet, 2 moving, 3 full. */
export type Energy = 1 | 2 | 3;

/** A set of segments: every segment of these songs, optionally only of these energies. */
export interface PoolDef {
  readonly tracks: readonly string[];
  readonly energy?: readonly Energy[];
  readonly loop?: boolean;
}

export const POOLS = {
  /** Weightless Dawn, the calm song: the default for exploring. */
  dawn: { tracks: ['weightless-dawn', 'between-the-roots'] },
  /** Its quiet and moving parts: the stiller places. */
  dawnSoft: { tracks: ['weightless-dawn'], energy: [1, 2] },
  /** The Quiet Before Dawn, the strong song: fights. */
  beforeDawn: { tracks: ['quiet-before-dawn', 'what-faces-you'] },
  /** Its quieter parts, with the calm song's: the deep, hot and tense places. */
  deep: { tracks: ['quiet-before-dawn', 'weightless-dawn'], energy: [1, 2] },
  /** The Weight of Silence, the boss song. */
  weight: { tracks: ['weight-of-silence'] },
  epic: { tracks: ['weight-of-silence'], energy: [2], loop: true },
  /** The epic alternative is for boss fights, not a guardian floor's ambience or port diving. */
  bossFight: { tracks: ['weight-of-silence', 'weight-of-the-threshold'] },
} as const satisfies Record<string, PoolDef>;

export type PoolId = keyof typeof POOLS;

export interface ZoneMusic {
  /** Exploring: the pool, and the chance of a long silence between two extracts. */
  readonly ambient: { readonly pool: PoolId; readonly silence: number };
  /** A fight that starts here (a room seals with projections): the pool and the chance it plays. */
  readonly combat: { readonly pool: PoolId; readonly chance: number };
  /** A boss fight here: the pool and the chance it plays (the first boss of a run always plays). */
  readonly boss: { readonly pool: PoolId; readonly chance: number };
  /** The chance that arriving here starts with a long silence. 1 keeps the zone quiet. */
  readonly silence: number;
}

/** The owner's numbers (#217): a fight plays 75-85 % of the time, a boss about 95 %. */
export const COMBAT_CHANCE = 0.8;
export const BOSS_CHANCE = 0.95;
/** How often exploring falls quiet between two extracts, and how often arriving somewhere starts quiet. */
export const AMBIENT_SILENCE = 0.4;
export const ARRIVAL_SILENCE = 0.3;

const zone = (ambient: PoolId, o: { silence?: number; gap?: number; combat?: PoolId; boss?: PoolId } = {}): ZoneMusic => ({
  ambient: { pool: ambient, silence: o.gap ?? AMBIENT_SILENCE },
  combat: { pool: o.combat ?? 'beforeDawn', chance: COMBAT_CHANCE },
  boss: { pool: o.boss ?? 'bossFight', chance: BOSS_CHANCE },
  silence: o.silence ?? ARRIVAL_SILENCE,
});

/** Every zone of the game and its music. */
export const MUSIC_ZONES = {
  // menus and the Sanctuary
  landing: zone('dawnSoft'),
  /** After a sitting the music comes back from this pool, at a random point, after a random pause. */
  sanctuary: zone('dawnSoft'),
  // the floors below (level keys): the Roots and their teaching rooms, the Tree-of-Life floors 1-5, the circles 6-9
  roots: zone('dawn'),
  circle1: zone('dawn'),
  circle2: zone('dawn'),
  circle3: zone('dawn'),
  circle4: zone('dawn'),
  circle5: zone('deep'),
  circle6: zone('deep'),
  circle7: zone('deep'),
  circle8: zone('deep'),
  circle9: zone('dawnSoft', { gap: 0.6, silence: 0.5 }),
  /** The chamber of silence under the ninth circle: the music leaves too. */
  silence: zone('dawnSoft', { gap: 1, silence: 1 }),
  /** The rock between floors 5 to 9, where the lava lies (outside every room). */
  'lava-below': zone('deep'),
  /** A boss room whose boss is overcome: the way down and its toll. */
  toll: zone('dawnSoft'),
  // element rooms (a room whose template is mostly water, lava or fire)
  'room.water': zone('dawnSoft'),
  'room.lava': zone('deep'),
  'room.fire': zone('deep'),
  // the surface and the Outer Void (biomes.ts: void, sea, desert, mountains, ice; structures: village, temple)
  surface: zone('dawn'),
  void: zone('dawn'),
  lakes: zone('dawnSoft'),
  'lava-trap': zone('deep'),
  sea: zone('dawn'),
  village: zone('dawnSoft'),
  desert: zone('deep'),
  'worm-desert': zone('deep', { combat: 'weight' }),
  mountains: zone('dawn'),
  temple: zone('dawnSoft', { gap: 0.6 }),
  ice: zone('dawnSoft', { gap: 0.5 }),
  // the giant tree, story by story (tree.ts TREE_STORIES; the bark is the trunk's, the wind blows in the stars)
  'tree.roots': zone('dawn'),
  'tree.rings': zone('dawn'),
  'tree.galleries': zone('dawn'),
  'tree.hollows': zone('dawn'),
  'tree.branches': zone('dawn'),
  'tree.canopy': zone('dawnSoft'),
  'tree.leaves': zone('dawnSoft'),
  'tree.stars': zone('dawnSoft', { gap: 0.5 }),
  // the sky: the deck, the five guardians' floors (a deity is a boss: its floor plays the boss song), Totality
  'sky.deck': zone('dawn'),
  'sky.panda': zone('weight', { gap: 0.3 }),
  'sky.koala': zone('weight', { gap: 0.3 }),
  'sky.elephant': zone('weight', { gap: 0.3 }),
  'sky.lion': zone('weight', { gap: 0.3 }),
  'sky.horse': zone('weight', { gap: 0.3 }),
  'sky.totality': zone('dawnSoft', { gap: 0.5 }),
} as const satisfies Record<string, ZoneMusic>;

export type ZoneId = keyof typeof MUSIC_ZONES;

export function zoneMusic(id: string): ZoneMusic {
  return (MUSIC_ZONES as Record<string, ZoneMusic>)[id] ?? MUSIC_ZONES.surface;
}
