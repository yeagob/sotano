import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export const CHUNK = 'chunk';
const DEPTH = 'chunk-depth:';
// One impact is dispatched once per held copy: only its first hook may split it.
const splitImpacts = new WeakSet<object>();

export default defineItem({
  id: 'chunking',
  name: 'Connect the Dots',
  description: 'Bring unlikely ideas together; between them a new path can appear.',
  effect: 'Intentions split into two upon impact. Each keeps half of the strength and block-breaking power, and 60% of the speed. It lets you carry one more block.',
  copyEffects: ['The pieces split in two once more when they hit.'],
  pools: { treasure: 1 },
  tags: ['brow', 'mind', 'intent'],
  color: pal('path.mind.glow'),
  quality: 3,
  stats: [{ stat: 'carry', layer: 'add', value: 1 }],
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '...........iiiii................iiiii...........',
      '.........iiiiiiiii............iiiiiiiii.........',
      '.......iiiibbbbbiiii........iiiibbbbbiiii.......',
      '......iiibbbaaabbbiii......iiibbbaaabbbiii......',
      '......iibbaaahaaabbii......iibbaaajaaabbii......',
      '.....iibbaahhhhhaabbii....iibbaajjjjjaabbii.....',
      '.....iiaahhhhhhhhhaaii....iiaajjjjjjjjjaaii.....',
      '....iibaaehhhhhhhaaabii..iibaagjjjjjjjaaabii....',
      '....iibaaeeehhhaaeaabiiddiibaagggjjjaagaabii....',
      '....iibaaeeeeaaeeeaabiiiiiibaaggggaagggaabii....',
      '....iibaaeeeeaeeeeaabiiddiibaaggggaggggaabii....',
      '....iibaaeeeeaeeeeaabii..iibaaggggaggggaabii....',
      '.....iiaaaaeeaeeaaaaii....iiaaaaggaggaaaaii.....',
      '.....iibbaaaeaeaaabbii....iibbaaagagaaabbii.....',
      '......iibbaaaaaaabbii......iibbaaaaaaabbii......',
      '......iiibbbaaabbbiii......iiibbbaaabbbiii......',
      '.......iiiibbbbbiiii........iiiibbbbbiiii.......',
      '.........iiiiiiiiid..........diiiiiiiii.........',
      '...........iiiii.did.........didiiiii...........',
      '.................did........did.................',
      '..................did.......did.................',
      '..................did.iiiiidid..................',
      '...................diiiiiiiiid..................',
      '..................iiiibbbbbiiii.................',
      '.................iiibbbaaabbbiii................',
      '.................iibbaaafaaabbii................',
      '................iibbaafffffaabbii...............',
      '................iiaafffffffffaaii...............',
      '...............iibaacfffffffaaabii..............',
      '...............iibaacccfffaacaabii..............',
      '...............iibaaccccaacccaabii..............',
      '...............iibaaccccaccccaabii..............',
      '...............iibaaccccaccccaabii..............',
      '................iiaaaaccaccaaaaii...............',
      '................iibbaaacacaaabbii...............',
      '.................iibbaaaaaaabbii................',
      '.................iiibbbaaabbbiii................',
      '..................iiiibbbbbiiii.................',
      '....................iiiiiiiii...................',
      '......................iiiii.....................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x291f3f, 'b': 0x432d52, 'c': 0x6595e0, 'd': 0x6b4496, 'e': 0x8cba6c, 'f': 0x8cdbed, 'g': 0xa86cf2, 'h': 0xb8e4a5, 'i': 0xd2a3ff, 'j': 0xf4ddff },
  },
  hooks: [
    hook('intentHit', (e, api) => {
      if (e.kind === 'cube' || splitImpacts.has(e)) return;
      splitImpacts.add(e);
      const { intent, x, y, z } = e;
      const depthTag = [...intent.tags].find(tag => tag.startsWith(DEPTH));
      const depth = depthTag ? Number(depthTag.slice(DEPTH.length)) : (intent.tags.has(CHUNK) ? 1 : 0);
      if (depth >= api.copies()) return;
      for (const turn of [-0.6, 0.6]) {
        const c = Math.cos(turn), s = Math.sin(turn);
        const dx = e.vx * c - e.vz * s, dy = e.vy, dz = e.vx * s + e.vz * c;
        const l = Math.hypot(dx, dy, dz) || 1;
        const tags = new Set([...intent.tags].filter(tag => !tag.startsWith(DEPTH)));
        tags.add(CHUNK);
        tags.add(`${DEPTH}${depth + 1}`);
        const child = { ...intent, damage: intent.damage / 2, mining: intent.mining / 2, speed: intent.speed * 0.6, volley: 1, tags };
        api.defer(() => api.launch(child, x + dx / l * 0.35, y + dy / l * 0.35, z + dz / l * 0.35, dx, dy, dz));
      }
    }, { id: 'split', priority: 200 }),
  ],
});
