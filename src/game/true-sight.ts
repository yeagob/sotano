import { variationId } from './completion';
import { BEINGS, looksOf } from './bestiary';

export const SIGHT_EVERY_S = 0.2;
export const SIGHT_RANGE = 48;

const SIGHT_IDS: ReadonlySet<string> = new Set(BEINGS.flatMap(b => {
  const looks = looksOf(b);
  return looks.length > 1 ? looks.map(l => variationId(b.id, l.tier, l.ally)) : [b.id];
}));

export interface SightBody { readonly x: number; readonly y: number; readonly z: number; readonly hw: number; readonly h: number }
export interface SightCandidate { readonly id: string; readonly body: SightBody; readonly range?: number }

export interface SightEyes {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  inFrame(b: SightBody): boolean;
  clear(x: number, y: number, z: number): boolean;
}

export function seesBody(eyes: SightEyes, b: SightBody, range = SIGHT_RANGE): boolean {
  if (Math.hypot(b.x - eyes.x, b.y + b.h / 2 - eyes.y, b.z - eyes.z) > range + b.hw || !eyes.inFrame(b)) return false;
  return [0.85, 0.5, 0.15].some(f => eyes.clear(b.x, b.y + b.h * f, b.z));
}

export function trulySeen(eyes: SightEyes, candidates: Iterable<SightCandidate>, known: ReadonlySet<string>): string[] {
  const found = new Set<string>();
  for (const c of candidates) {
    if (known.has(c.id) || found.has(c.id) || !SIGHT_IDS.has(c.id)) continue;
    if (seesBody(eyes, c.body, c.range)) found.add(c.id);
  }
  return [...found];
}
