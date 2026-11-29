// Which music zone (zones.ts) the player is in, from plain facts the game already knows (issue #217).
// Pure: the game fills a PlaceQuery once in a while and hands the answer to the music player.

import { CELL_ELEMENT, type RoomTemplate } from '../rooms';
import { level } from '../levels';
import type { ZoneId } from './zones';

export interface PlaceQuery {
  realm: 'dungeon' | 'sky';
  /** In the sky: 0 the deck, 1-5 a guardian floor, 6 Totality; and that floor's guardian. */
  skyFloor?: number;
  skyAnimal?: string;
  /** `bandOf(y)`: -1 the surface band (and everything above it), 0 the Roots, 1-9 the circles. */
  band: number;
  inSilence: boolean;
  /** Underground: the room the body is in (null in the rock), whether it is a boss room whose boss is overcome. */
  room?: { template: string; tollOpen: boolean } | null;
  /** Above ground: the Outer Void's biome name and structure, the worm's desert, the lava trap, standing in water. */
  outer?: { biome: string; structure?: string | null; wormDesert: boolean; lavaTrap: boolean; inWater: boolean } | null;
  /** Above ground near the tree: the tree story the body is in (null on the grass), and whether it is in the Leaves. */
  treeStory?: string | null;
  inLeaves?: boolean;
}

/** The first floor whose rock holds lava between floors (LAVA-BELOW.md). */
export const LAVA_ROCK_FROM = 5;
/** Cells of one element a template needs to be an element room. */
export const ELEMENT_ROOM_CELLS = 8;

const elementCache = new Map<string, 'water' | 'lava' | 'fire' | null>();

/** The element a room template is built around (the most cells of water, lava or fire), or null. */
export function templateElement(t: Pick<RoomTemplate, 'id' | 'rows' | 'layers'>): 'water' | 'lava' | 'fire' | null {
  const hit = elementCache.get(t.id);
  if (hit !== undefined) return hit;
  const count = { water: 0, lava: 0, fire: 0 };
  for (const row of [...t.rows, ...(t.layers ?? []).flatMap(l => l.rows)]) for (const ch of row) {
    const el = CELL_ELEMENT[ch]?.el;
    if (el) count[el]++;
  }
  const best = (Object.keys(count) as (keyof typeof count)[]).reduce((a, b) => (count[b] > count[a] ? b : a));
  const el = count[best] >= ELEMENT_ROOM_CELLS ? best : null;
  elementCache.set(t.id, el);
  return el;
}

/** The music zone of a place. `templates` resolves a room's template id (ROOM_TEMPLATES). */
export function musicZoneOf(q: PlaceQuery, templates: (id: string) => RoomTemplate | undefined): ZoneId {
  if (q.realm === 'sky') {
    if (q.skyFloor === 6) return 'sky.totality';
    if (!q.skyFloor || !q.skyAnimal) return 'sky.deck';
    const id = `sky.${q.skyAnimal}`;
    return (['sky.panda', 'sky.koala', 'sky.elephant', 'sky.lion', 'sky.horse'] as const).find(z => z === id) ?? 'sky.deck';
  }
  if (q.inSilence) return 'silence';
  if (q.band >= 0) {
    const room = q.room;
    if (room) {
      const t = templates(room.template);
      const el = t ? templateElement(t) : null;
      if (el) return `room.${el}`;
      if (room.tollOpen) return 'toll';
    } else if (q.band >= LAVA_ROCK_FROM) return 'lava-below';
    return level(q.band).key as ZoneId;
  }
  const o = q.outer;
  if (o) {
    if (o.wormDesert) return 'worm-desert';
    if (o.lavaTrap) return 'lava-trap';
    if (o.structure === 'village' || o.structure === 'temple') return o.structure;
    if (o.biome === 'void') return o.inWater ? 'lakes' : 'void';
    if (o.biome === 'sea' || o.biome === 'desert' || o.biome === 'mountains' || o.biome === 'ice') return o.biome;
    return 'void';
  }
  if (q.inLeaves) return 'tree.leaves';
  if (q.treeStory) {
    const id = `tree.${q.treeStory}`;
    return (['tree.roots', 'tree.rings', 'tree.galleries', 'tree.hollows', 'tree.branches', 'tree.canopy', 'tree.stars'] as const).find(z => z === id) ?? 'surface';
  }
  return 'surface';
}
