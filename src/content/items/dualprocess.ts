import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'dualprocess',
  name: 'Dual Process',
  description: 'Two ways of seeing at once: a quick glance and a careful look.',
  effect: 'Each shot fires two intentions; the second carries 60% of the force and mining.',
  inspiredBy: 'Dual-process theory (Daniel Kahneman, Thinking, Fast and Slow, 2011)',
  pools: { treasure: 1 },
  tags: ['brow', 'mind', 'intent'],
  color: pal('path.mind.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '.......ppp..',
      '......pgggb.',
      '..bbbbggpgbd',
      'dddddbbgggbd',
      '......dbbbd.',
      '............',
      '.....pp.....',
      '.bbbbggbd...',
      'dddddbbd....',
      '............',
      '............',
    ],
    palette: { p: pal('bone.paper'), g: pal('chakra.brow.base'), b: pal('path.mind.base'), d: pal('path.mind.shadow') },
  },
  hooks: [
    hook('fire', e => { e.intent.volley += 1; }, { id: 'second-look', priority: 20 }),
  ],
});
