// Where the friendly creatures live outside the rooms (docs/design/built/creatures/HABITATS.md): each of the thirteen
// in one story of the giant tree, and some of them in the Outer Void's biomes. Data only: the planner
// (world/habitats.ts) places the flocks, the life behaviour (enemies/life.ts) moves them.

import type { TreeStory } from '../../world/tree';

/** How a flock lives together: a circle; a circle round one of them; a swarm drifting together round a moving heart;
 *  two together; two at play (one runs round the other as they roam); a file walking from stop to stop. */
export type Social = 'circle' | 'centre' | 'swarm' | 'pair' | 'tag' | 'route';

/** Where in a story a flock stands: on its floor, up on its decks and galleries, or anywhere it can stand. */
export type Level = 'floor' | 'high' | 'any';

/** A kind's way of moving in a habitat. */
export interface Character {
  /** Its walking speed, times its own. */
  pace: number;
  /** Blocks between neighbours in a circle (the circle's radius follows from it and the count). */
  spacing: number;
  /** How far a member of a circle sways in and out of its slot, in blocks. */
  sway: number;
  /** How fast a circle turns, in radians a second (0: it stays put). */
  spin: number;
  /** Seconds a file rests at each stop, and a pair's leader at each spot: [least, most]. */
  pause: readonly [number, number];
  /** It steps away from the player inside this many blocks (0: never). */
  shy: number;
  /** It turns to watch the player inside this many blocks when it is at rest (0: never). */
  curious: number;
  /** Blocks over the ground it flies at (0: it walks). */
  hover: number;
  /** Seconds between its songs (0: silent). Only the Chirper sings. */
  song: number;
  /** Seconds between little hops while it rests (0: none). */
  hop: number;
  /** A circle breathes: its radius swells and shrinks by this share (the Huddlers pressing together). */
  breathe: number;
}

const C = (c: Partial<Character>): Character => ({
  pace: 1, spacing: 1.2, sway: 0.15, spin: 0.05, pause: [2, 5], shy: 0, curious: 0, hover: 0, song: 0, hop: 0, breathe: 0, ...c,
});

/** Each kind's own character, wherever it lives. Hover heights are the ones of its file in this folder. */
export const CHARACTERS: Readonly<Record<string, Character>> = {
  wonder: C({ pace: 1, spacing: 1.6, sway: 0.4, spin: 0.25, pause: [1, 3], shy: 4, hover: 1.1 }),
  rootling: C({ pace: 0.9, spacing: 1.1, sway: 0.1, spin: 0, pause: [3, 6], curious: 6 }),
  mossling: C({ pace: 0.5, spacing: 1.3, sway: 0, spin: 0, pause: [6, 12] }),
  chirper: C({ pace: 1.1, spacing: 1.1, sway: 0.1, spin: 0, pause: [2, 4], curious: 3, hover: 0.6, song: 5 }),
  delver: C({ pace: 1.25, spacing: 1.2, sway: 0.2, spin: 0.3, pause: [1, 3], curious: 5, hop: 2.5 }),
  bubbler: C({ pace: 0.9, spacing: 1.2, sway: 0.3, spin: 0.35, pause: [2, 4], hover: 0.8 }),
  ferryback: C({ pace: 0.6, spacing: 2.4, sway: 0.05, spin: 0.02, pause: [5, 9], curious: 7, hover: 0.4 }),
  drifter: C({ pace: 0.8, spacing: 1.8, sway: 0.5, spin: 0.12, pause: [3, 6], hover: 2.2 }),
  inkmite: C({ pace: 1.2, spacing: 0.8, sway: 0.1, spin: 0.15, pause: [1, 2], shy: 2 }),
  cinderwalker: C({ pace: 0.85, spacing: 1.3, sway: 0.05, spin: 0, pause: [4, 7], curious: 4 }),
  huddler: C({ pace: 0.7, spacing: 0.75, sway: 0.05, spin: 0.03, pause: [4, 8], breathe: 0.18 }),
  leafling: C({ pace: 1, spacing: 1.4, sway: 0.35, spin: 0.2, pause: [2, 4], hover: 1.2 }),
  'star-mite': C({ pace: 0.9, spacing: 1.5, sway: 0.1, spin: 0.08, pause: [3, 6], hover: 2 }),
};

/** One kind of flock in a place. */
export interface HabitatSpec {
  def: string;
  social: Social;
  /** How many flocks: [least, most]. */
  flocks: readonly [number, number];
  /** How many members each: [least, most] (a pair is always two). */
  members: readonly [number, number];
  level: Level;
  /** How this place changes the kind's character. */
  tweak?: Partial<Character>;
}

/** A wide circle: few members far apart, turning slowly, a procession round a place. */
const WIDE: Partial<Character> = { spacing: 2.8, spin: 0.12, sway: 0.2 };

/** The seven stories, each a natural habitat (HABITATS.md): every creature lives in exactly one. */
export const TREE_HABITATS: Readonly<Record<TreeStory['key'], readonly HabitatSpec[]>> = {
  // the foot: the clearing, the great roots, the light of the doorways. Mosslings sleep round an old one, Rootlings
  // walk in files and in a slow procession round the clearing, Wonders flutter in twos and in loose clouds
  roots: [
    { def: 'mossling', social: 'centre', flocks: [2, 3], members: [5, 7], level: 'floor' },
    { def: 'mossling', social: 'circle', flocks: [1, 2], members: [4, 5], level: 'floor' },
    { def: 'rootling', social: 'route', flocks: [2, 3], members: [3, 5], level: 'floor' },
    { def: 'rootling', social: 'circle', flocks: [1, 1], members: [6, 8], level: 'floor', tweak: WIDE },
    { def: 'wonder', social: 'pair', flocks: [5, 6], members: [2, 2], level: 'any' },
    { def: 'wonder', social: 'swarm', flocks: [1, 2], members: [4, 6], level: 'floor', tweak: { shy: 3 } },
  ],
  // the rings: Huddlers press together and warm one in their middle, a chorus of Chirpers sings round a singer, and
  // the Delvers play: they run round each other, or race in files from ring to ring
  rings: [
    { def: 'huddler', social: 'circle', flocks: [2, 3], members: [6, 8], level: 'floor' },
    { def: 'huddler', social: 'centre', flocks: [1, 2], members: [6, 8], level: 'floor', tweak: { breathe: 0.25 } },
    { def: 'chirper', social: 'centre', flocks: [2, 2], members: [5, 7], level: 'floor', tweak: { song: 4 } },
    { def: 'chirper', social: 'pair', flocks: [2, 3], members: [2, 2], level: 'floor', tweak: { song: 7 } },
    { def: 'delver', social: 'tag', flocks: [3, 4], members: [2, 2], level: 'floor' },
    { def: 'delver', social: 'route', flocks: [1, 2], members: [3, 4], level: 'floor', tweak: { pace: 1.4 } },
  ],
  // the galleries: schools of Bubblers, a whirl of them by the waterfall, and Ferrybacks slow on the walkway
  galleries: [
    { def: 'bubbler', social: 'swarm', flocks: [3, 4], members: [5, 8], level: 'floor' },
    { def: 'bubbler', social: 'circle', flocks: [1, 1], members: [8, 10], level: 'floor', tweak: { spacing: 1.8, spin: 0.55 } },
    { def: 'bubbler', social: 'pair', flocks: [2, 3], members: [2, 2], level: 'floor' },
    { def: 'ferryback', social: 'route', flocks: [2, 2], members: [2, 3], level: 'high' },
    { def: 'ferryback', social: 'pair', flocks: [1, 1], members: [2, 2], level: 'floor', tweak: { pause: [8, 14] } },
  ],
  // the hollows: Inkmites scurry in swarms and sit in rings in the dark under the decks, and walk the decks in twos;
  // Cinderwalkers keep their routes between the posts and gather round an ember-keeper
  hollows: [
    { def: 'inkmite', social: 'swarm', flocks: [3, 4], members: [6, 9], level: 'floor', tweak: { pace: 1.5 } },
    { def: 'inkmite', social: 'circle', flocks: [2, 2], members: [5, 7], level: 'floor' },
    { def: 'inkmite', social: 'pair', flocks: [2, 3], members: [2, 2], level: 'high' },
    { def: 'cinderwalker', social: 'route', flocks: [2, 2], members: [3, 4], level: 'floor' },
    { def: 'cinderwalker', social: 'centre', flocks: [1, 1], members: [5, 6], level: 'floor' },
    { def: 'cinderwalker', social: 'pair', flocks: [2, 2], members: [2, 2], level: 'floor' },
  ],
  // the branches: Drifters turn in great slow rings in the hall's air, in twos, and in a loose drift
  branches: [
    { def: 'drifter', social: 'circle', flocks: [2, 2], members: [5, 6], level: 'floor', tweak: WIDE },
    { def: 'drifter', social: 'pair', flocks: [3, 4], members: [2, 2], level: 'any' },
    { def: 'drifter', social: 'swarm', flocks: [1, 1], members: [4, 5], level: 'floor' },
  ],
  // the leaves: Leaflings dance in quick rings, flutter in clouds, play in twos
  canopy: [
    { def: 'leafling', social: 'swarm', flocks: [3, 4], members: [6, 9], level: 'floor' },
    { def: 'leafling', social: 'circle', flocks: [2, 3], members: [5, 7], level: 'floor', tweak: { spin: 0.4 } },
    { def: 'leafling', social: 'pair', flocks: [4, 5], members: [2, 2], level: 'any' },
    { def: 'leafling', social: 'tag', flocks: [2, 2], members: [2, 2], level: 'floor' },
  ],
  // heaven: on the pads, small constellations of Star-mites, some round a bright one (the stair fills the disc)
  stars: [
    { def: 'star-mite', social: 'circle', flocks: [3, 4], members: [4, 5], level: 'any', tweak: { spacing: 1.1 } },
    { def: 'star-mite', social: 'centre', flocks: [1, 2], members: [5, 6], level: 'any' },
    { def: 'star-mite', social: 'pair', flocks: [4, 5], members: [2, 2], level: 'any' },
  ],
};

/** The outer zones where creatures live (never the plain Void, never the sea). */
export type BiomeZone = 'forest' | 'heights' | 'ice' | 'desert';

/** A zone's flocks: `chance` is the share of its 44-block cells that hold one; `weight` picks which. */
export const BIOME_HABITATS: Readonly<Record<BiomeZone, { chance: number; flocks: readonly (HabitatSpec & { weight: number })[] }>> = {
  // the mountains' foothills, grass and trees
  forest: {
    chance: 0.7,
    flocks: [
      { def: 'leafling', social: 'swarm', flocks: [1, 1], members: [6, 9], level: 'floor', weight: 3, tweak: { hover: 1.8 } },
      { def: 'leafling', social: 'circle', flocks: [1, 1], members: [5, 7], level: 'floor', weight: 2, tweak: { hover: 1.6 } },
      { def: 'chirper', social: 'centre', flocks: [1, 1], members: [5, 7], level: 'floor', weight: 3, tweak: { song: 6 } },
      { def: 'chirper', social: 'pair', flocks: [1, 1], members: [2, 2], level: 'floor', weight: 1 },
      { def: 'mossling', social: 'centre', flocks: [1, 1], members: [4, 6], level: 'floor', weight: 2 },
      { def: 'rootling', social: 'route', flocks: [1, 1], members: [3, 5], level: 'floor', weight: 2, tweak: { pace: 1 } },
      { def: 'rootling', social: 'circle', flocks: [1, 1], members: [6, 8], level: 'floor', weight: 1, tweak: WIDE },
      { def: 'wonder', social: 'pair', flocks: [1, 1], members: [2, 2], level: 'floor', weight: 2, tweak: { shy: 6 } },
      { def: 'wonder', social: 'swarm', flocks: [1, 1], members: [4, 6], level: 'floor', weight: 1, tweak: { shy: 5 } },
    ],
  },
  // the bare stone and the ice caps of the massif
  heights: {
    chance: 0.5,
    flocks: [
      { def: 'delver', social: 'route', flocks: [1, 1], members: [3, 4], level: 'floor', weight: 2 },
      { def: 'delver', social: 'tag', flocks: [1, 1], members: [2, 2], level: 'floor', weight: 2 },
      { def: 'drifter', social: 'circle', flocks: [1, 1], members: [4, 6], level: 'floor', weight: 2, tweak: { ...WIDE, hover: 3.5 } },
      { def: 'drifter', social: 'pair', flocks: [1, 1], members: [2, 2], level: 'floor', weight: 1, tweak: { hover: 3.5 } },
    ],
  },
  // the frozen north: warmth shared
  ice: {
    chance: 0.6,
    flocks: [
      { def: 'huddler', social: 'circle', flocks: [1, 1], members: [6, 9], level: 'floor', weight: 3, tweak: { breathe: 0.25 } },
      { def: 'huddler', social: 'centre', flocks: [1, 1], members: [7, 9], level: 'floor', weight: 3, tweak: { breathe: 0.3 } },
      { def: 'huddler', social: 'route', flocks: [1, 1], members: [4, 6], level: 'floor', weight: 2, tweak: { pace: 0.8 } },
    ],
  },
  // the dunes: caravans that walk through heat without being consumed
  desert: {
    chance: 0.4,
    flocks: [
      { def: 'cinderwalker', social: 'route', flocks: [1, 1], members: [4, 6], level: 'floor', weight: 3, tweak: { pause: [6, 10] } },
      { def: 'cinderwalker', social: 'centre', flocks: [1, 1], members: [5, 6], level: 'floor', weight: 1 },
      { def: 'cinderwalker', social: 'pair', flocks: [1, 1], members: [2, 2], level: 'floor', weight: 2 },
    ],
  },
};

/** The character of a kind in a habitat: its own, changed by the place. */
export function characterOf(spec: Pick<HabitatSpec, 'def' | 'tweak'>): Character {
  return { ...CHARACTERS[spec.def], ...spec.tweak };
}
