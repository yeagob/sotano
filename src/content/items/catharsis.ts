import { pal } from '../palette';
import { mat } from '../materials';
import { defineItem, hook } from '../../items/types';

/** Cube tag: explodes on its next hard impact. */
export const VOLATILE = 'volatile';

export default defineItem({
  id: 'catharsis',
  name: 'Symbolic Act',
  description: 'A symbolic act reaches what words cannot: blocks you throw burst on impact.',
  effect: 'Blocks you throw explode when they hit something; harder blocks make a stronger blast. It can hurt you. Throw strength ×1.3.',
  inspiredBy: 'Psychomagic (Alejandro Jodorowsky); catharsis in psychodrama (J. L. Moreno)',
  pools: { treasure: 1 },
  tags: ['heart', 'emotion', 'blocks', 'explosive'],
  color: pal('path.emotion.glow'),
  quality: 3,
  icon: {
    rows: [
      '............',
      '.....a...w..',
      '..w..a..wa..',
      '..wa....aa..',
      '....wwww....',
      '....wvvv.aa.',
      '.aa.vvvd....',
      '....vvdd....',
      '..aa....aa..',
      '..wa..a..ww.',
      '..w...a.....',
      '............',
    ],
    palette: { d: pal('rock.f4.base'), v: pal('path.mind.base'), w: pal('bone.paper'), a: pal('path.will.glow') },
  },
  causes: ['volatile'],
  stats: [{ stat: 'throw', layer: 'mul', value: 1.3 }],
  hooks: [
    // mark the cube; the explosion is a separate hook so synergies can reuse the tag
    hook('throw', e => { e.tags.add(VOLATILE); }, { id: 'arm' }),
    // a kicked block (or one that falls on you and is kicked) keeps no throw charge. It runs before
    // the synergies' kick hooks, so Somatic Release can still arm kicks at the default priority.
    hook('kick', e => { e.tags.delete(VOLATILE); }, { id: 'disarm-kicks', priority: 10 }),
    hook('debrisImpact', (e, api) => {
      if (e.tags.has(VOLATILE)) {
        // Dirt keeps the familiar baseline. Harder cubes carry more force, with a bounded radius.
        const hp = mat(e.material).hp;
        const scale = Math.sqrt(Math.max(3, Math.min(Number.isFinite(hp) ? hp : 160, 160)) / 3);
        const actorMultiplier = Math.min(2, Math.sqrt(scale));
        if (actorMultiplier === 1) api.explode(e.x, e.y, e.z, 1.8, 14, 'volatile');
        else api.explode(e.x, e.y, e.z, Math.min(3, 1.8 * Math.sqrt(scale)), 14 * scale, 'volatile', actorMultiplier);
        // the block that burst is spent: it does not survive the blast as a loose block to throw again (#407)
        e.destroy = true;
      }
    }, { id: 'explode' }),
  ],
});
