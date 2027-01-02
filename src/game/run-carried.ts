// Carried things and projection definitions to and from the run snapshot's plain form (RUN-SAVE §6.2). The snapshot
// keeps ids; these helpers turn them back into the catalogue's objects, or say the id is unknown (the run is then
// discarded whole, RUN-SAVE §8).

import { PART_BY_ID } from '../content/parts';
import { POTIONS, type Flask, type PotionId } from '../content/potions';
import { ENEMY_BY_ID } from '../content/enemies';
import { CREATURE_BY_ID } from '../content/creatures';
import { PRESENCE_BY_ID } from '../content/presences';
import boundaryDef from '../content/presences/boundary';
import type { Carried } from '../entities/player';
import type { EnemyDef } from '../enemies/types';
import type { CarriedPlain } from '../save/run-snapshot';

/** A carried thing as the snapshot keeps it. */
export function carriedPlain(c: Carried): CarriedPlain {
  if (typeof c === 'number') return c;
  if ('potion' in c) {
    const f: CarriedPlain = { potion: c.potion, ...(c.unexpectedSpent ? { unexpectedSpent: true as const } : {}) };
    if (c.iced) f.iced = true;
    if (c.extraSeconds) f.extraSeconds = c.extraSeconds;
    if (c.echo !== undefined) f.echo = c.echo;
    if (c.sips !== undefined) f.sips = c.sips;
    return f;
  }
  return { part: c.id, ...(c.unexpectedSpent ? { unexpectedSpent: true as const } : {}) };
}

/** A saved carried thing back to the catalogue's object, or undefined when its id is not in this build. */
export function carriedFrom(p: CarriedPlain): Carried | undefined {
  if (typeof p === 'number') return p;
  if ('part' in p) {
    const part = PART_BY_ID.get(p.part);
    return part && p.unexpectedSpent ? { ...part, unexpectedSpent: true } : part;
  }
  if (!(p.potion in POTIONS)) return undefined;
  const f: Flask = { potion: p.potion as PotionId, ...(p.unexpectedSpent ? { unexpectedSpent: true as const } : {}) };
  if (p.iced) f.iced = true;
  if (p.extraSeconds) f.extraSeconds = p.extraSeconds;
  if (p.echo !== undefined) f.echo = p.echo;
  if (p.sips !== undefined) f.sips = p.sips;
  return f;
}

/** Any being the dungeon spawns (a projection, a boss, a creature, a presence, the Boundary), by its id. */
export function beingDef(id: string): EnemyDef | undefined {
  if (id === boundaryDef.id) return boundaryDef;
  return ENEMY_BY_ID.get(id) ?? CREATURE_BY_ID.get(id) ?? PRESENCE_BY_ID.get(id);
}
