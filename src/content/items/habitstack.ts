import { pal } from '../palette';
import { mat } from '../materials';
import { defineItem, hook } from '../../items/types';

export const NEIGHBOURS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/** A face normal is only valid for a single axis-aligned impact. Directionless
 * breaks (explosion, collapse, aura, etc.) cannot launch a planar spread. */
export type ImpactFace = { x: number; y: number; z: number };
export function impactAxis(face?: ImpactFace): 0 | 1 | 2 | null {
  if (!face || ![face.x, face.y, face.z].every(Number.isInteger) ||
      Math.abs(face.x) + Math.abs(face.y) + Math.abs(face.z) !== 1) return null;
  return face.x ? 0 : face.y ? 1 : 2;
}

/** Both held copies install a hook. The same break context must only launch one wave. */
const launched = new WeakSet<object>();

/** Who breaks blocks on behalf of Chain Reaction (used to stop it from chaining itself). */
export const CHAIN_SOURCE = 'chain';

export default defineItem({
  id: 'habitstack',
  name: 'Chain of Favors',
  description: 'If every favor we receive leads us to do one for someone else, the chain can reach around the world.',
  effect: 'Breaking a block damages a 3×3 square in the impact plane, never deeper.',
  copyEffects: ['The square grows from 3×3 to 5×5. The eight blocks nearest the break take 90% of its strength instead of 60%.'],
  pools: { treasure: 1 },
  maxCopies: 2,
  tags: ['sacral', 'will', 'blocks'],
  color: pal('path.will.glow'),
  quality: 3,
  // Habit Stacking: each falling domino sets the next one in motion.
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '.........................aaaaaa......aaaaaa.....',
      '........................addddda.....addddda.....',
      '.................a......adeedcc.....adeedcc.....',
      '................adaa....adeedcc.....adeedcc.....',
      '................aeedaa..adeedcc.....adeedcc.....',
      '...............aeedddda.adeedcc.....adeedcc.....',
      '...............aeeddda..adeedcc.....adeedcc.....',
      '..............aeeddcca..adeedcc.....adeedcc.....',
      '..............aeedcca...adeedcc.....adeedcc.....',
      '.............aeeddcca...adeedcc.....adeedcc.....',
      '.............aeedcca....adeedcc.....adeedcc.....',
      '............aeeddcca....adeedcc.....adeedcc.....',
      '............aeedcca.....adeedcc.....adeedcc.....',
      '...........aeeddcca.....adeedcc.....adeedcc.....',
      '...........aeedcca......adeedcc.....adeedcc.....',
      '..........abeddcca......abbbbbc.....abbbbbc.....',
      '..........eebbcca.......adeedcc.....adeedcc.....',
      '.........aeeddbba.......adeedcc.....adeedcc.....',
      '.........eeddcca........adeedcc.....adeedcc.....',
      '........aeeddcca........adeedcc.....adeedcc.....',
      '........eeddcca.........adeedcc.....adeedcc.....',
      '.......aeeddcca.........adeedcc.....adeedcc.....',
      '.......eeddcca..........adeedcc.....adeedcc.....',
      '......aeeddcca..........adeedcc.....adeedcc.....',
      '......eeddcca...........adeedcc.....adeedcc.....',
      '.....aeeddcca...........adeedcc.....adeedcc.....',
      '.....eeddcca............adeedcc.....adeedcc.....',
      '....adddddda............adeedcc.....adeedcc.....',
      '....addddda.............adeedcc.....adeedcc.....',
      '....aadddda.............adeedcc.....adeedcc.....',
      '......aada..............addddda.....addddda.....',
      '........aa..............aaaaaa......aaaaaa......',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x282636, 'b': 0x67575a, 'c': 0xbf8d63, 'd': 0xf9e8bb, 'e': 0xfff5d4 },
  },
  hooks: [
    hook('blockBreak', (e, api) => {
      if (e.opening || e.source === CHAIN_SOURCE || e.source.startsWith('enemy:') ||
          e.source.startsWith('explosion:enemy:') || e.cancelled || launched.has(e)) return;
      launched.add(e);
      const originHp = mat(e.material).hp;
      if (!Number.isFinite(originHp) || originHp <= 0) return;
      const axis = impactAxis(e.face);
      if (axis === null) return;
      const radius = api.copies() >= 2 ? 2 : 1;
      api.defer(() => {
        for (let a = -radius; a <= radius; a++) for (let b = -radius; b <= radius; b++) {
          if (a === 0 && b === 0) continue;
          const x = e.x + (axis === 0 ? 0 : a);
          const y = e.y + (axis === 0 ? a : axis === 1 ? 0 : b);
          const z = e.z + (axis === 2 ? 0 : b);
          const target = mat(api.materialAt(x, y, z));
          if (!Number.isFinite(target.hp) || target.hp <= 0) continue;
          const ring = Math.max(Math.abs(a), Math.abs(b));
          const ratio = radius === 1 ? 0.6 : ring === 1 ? 0.9 : 0.6;
          const damage = originHp * ratio;
          api.damageBlock(x, y, z, Math.min(damage + target.armor, damage * 10), 'crush', CHAIN_SOURCE);
        }
      });
    }, { id: 'spread', priority: 200 }),
  ],
});
