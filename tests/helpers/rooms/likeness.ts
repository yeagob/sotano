import { familyOf, flipped, type RoomTemplate } from '../../../src/content/rooms';

const FLIPS: [boolean, boolean][] = [[false, false], [true, false], [false, true], [true, true]];

function shape(t: RoomTemplate): string[] {
  return t.rows.flatMap((row, r) => [...row].map((ch, c) => {
    const ground = 'PKT.'.includes(ch) ? '.' : 'rcdoi?~!b1'.includes(ch) ? '1' : 'RC2'.includes(ch) ? '2' : ch;
    const above = (t.layers ?? []).map(l => [l.y, l.rows[r]?.[c] ?? '.'] as const).filter(([, q]) => q !== '.').map(([y, q]) => `${y}${'fw'.includes(q) ? q : ''}`).join();
    return ground === '.' && !above ? '' : `${ground}${above}`;
  }));
}

export class Likeness {
  private readonly known: { t: RoomTemplate; flips: string[][] }[];
  constructor(templates: readonly RoomTemplate[]) { this.known = templates.map(t => ({ t, flips: FLIPS.map(([x, z]) => shape(flipped(t, x, z))) })); }

  closest(t: RoomTemplate): { id: string; share: number } {
    const own = shape(t);
    let id = '', share = 0;
    for (const { t: other, flips } of this.known) {
      if (familyOf(other) === familyOf(t)) continue;
      for (const theirs of flips) {
        if (theirs.length !== own.length) continue;
        let same = 0, any = 0;
        for (let i = 0; i < own.length; i++) if (own[i] || theirs[i]) { any++; if (own[i] === theirs[i]) same++; }
        if (any && same / any > share) { share = same / any; id = other.id; }
      }
    }
    return { id, share };
  }
}
