import { pal } from '../palette';
import { AIR, mat } from '../materials';
import { defineItem, hook } from '../../items/types';

export const NEIGHBOURS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/** The 26 neighbours sharing a face, an edge or a corner. The separate six-face list remains
 * exported above for the existing Total Expansion synergy (id `flooding`). */
const CUBE_NEIGHBOURS: readonly (readonly [number, number, number])[] = Array.from({ length: 27 }, (_, i) =>
  [Math.floor(i / 9) - 1, Math.floor(i / 3) % 3 - 1, i % 3 - 1] as const)
  .filter(([x, y, z]) => x !== 0 || y !== 0 || z !== 0);

/** Both held copies install a hook. The same break context must only launch one wave. */
const launched = new WeakSet<object>();

/** Who breaks blocks on behalf of Chain Reaction (used to stop it from chaining itself). */
export const CHAIN_SOURCE = 'chain';

export default defineItem({
  id: 'habitstack',
  name: 'Chain of Favors',
  description: 'If every favor we receive leads us to do one for someone else, the chain can reach around the world.',
  effect: 'Breaking a block damages connected blocks around it in two waves, including diagonals.',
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
      if (e.source === CHAIN_SOURCE || e.source.startsWith('enemy:') ||
          e.source.startsWith('explosion:enemy:') || e.cancelled || launched.has(e)) return;
      launched.add(e);
      const originHp = mat(e.material).hp;
      if (!Number.isFinite(originHp) || originHp <= 0) return;
      const ratios = api.copies() >= 2 ? [0.9, 0.6, 0.3] : [0.6, 0.3];
      const origin: [number, number, number] = [e.x, e.y, e.z];
      api.defer(() => {
        // Collect the connected wave before damaging it: a block destroyed by an inner ring
        // must not disconnect the next ring, and multiple paths must never hit it twice.
        const seen = new Set([origin.join(',')]);
        let frontier: [number, number, number][] = [origin];
        const rings: [number, number, number][][] = [];
        for (let depth = 0; depth < ratios.length; depth++) {
          const next: [number, number, number][] = [];
          for (const [x, y, z] of frontier) for (const [dx, dy, dz] of CUBE_NEIGHBOURS) {
            const point: [number, number, number] = [x + dx, y + dy, z + dz];
            const key = point.join(',');
            if (seen.has(key)) continue;
            seen.add(key);
            if (api.materialAt(...point) !== AIR) next.push(point);
          }
          rings.push(next);
          frontier = next;
        }
        for (let i = 0; i < rings.length; i++) for (const [x, y, z] of rings[i]) {
          const target = mat(api.materialAt(x, y, z));
          if (!Number.isFinite(target.hp) || target.hp <= 0) continue;
          const damage = originHp * ratios[i];
          // damageBlock normally applies target armor. Compensate so the propagated HP
          // loss is the requested percentage of the original block's full hardness.
          const beforeArmor = Math.min(damage + target.armor, damage * 10);
          api.damageBlock(x, y, z, beforeArmor, 'crush', CHAIN_SOURCE);
        }
      });
    }, { id: 'spread', priority: 200 }),
  ],
});
