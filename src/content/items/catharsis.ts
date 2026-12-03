import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

/** Cube tag: explodes on its next hard impact. */
export const VOLATILE = 'volatile';

export default defineItem({
  id: 'catharsis',
  name: 'Symbolic Act',
  description: 'A symbolic act reaches what words cannot: blocks you throw burst on impact.',
  effect: 'Blocks you throw explode when they hit something (radius 1.8, can hurt you). Throw strength ×1.3.',
  inspiredBy: 'Psychomagic (Alejandro Jodorowsky); catharsis in psychodrama (J. L. Moreno)',
  pools: { treasure: 1 },
  tags: ['sacral', 'emotion', 'blocks', 'explosive'],
  color: pal('path.emotion.glow'),
  quality: 3,
  icon: {
    rows: [
      'a..........a',
      '.a........a.',
      '..a......a..',
      '...bbbbbb...',
      '...bccccb...',
      '...bccccb...',
      '...bccccb...',
      '...bccccb...',
      '...bbbbbb...',
      '..a......a..',
      '.a........a.',
      'a..........a',
    ],
    palette: { a: pal('path.will.glow'), b: pal('path.will.base'), c: pal('sky.horizon') },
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
        api.explode(e.x, e.y, e.z, 1.8, 14, 'volatile');
        // the block that burst is spent: it does not survive the blast as a loose block to throw again (#407)
        e.destroy = true;
      }
    }, { id: 'explode' }),
  ],
});
