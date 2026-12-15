import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'triangulation',
  name: 'Triangulation',
  description: 'Three points of view, and the truth sits where they cross.',
  effect: 'Each shot fires three intentions in a fan; the two extra ones carry 60% of the force and mining.',
  inspiredBy: 'Triangulation: seeing a thing from several places at once (surveying, and reasoning)',
  pools: { treasure: 1, vault: 2 },
  tags: ['brow', 'mind', 'intent'],
  color: pal('path.mind.glow'),
  quality: 4,
  icon: {
    rows: [
      '........pgb.',
      '.......pgbd.',
      '......bbb...',
      '.....bbd....',
      '....bb...pg.',
      '...bbbbbgggb',
      '...bbbbbgggb',
      '....bb...gb.',
      '.....bbd....',
      '......bbb...',
      '.......pgbd.',
      '........pgb.',
    ],
    palette: { p: pal('bone.paper'), g: pal('chakra.brow.base'), b: pal('path.mind.base'), d: pal('path.mind.shadow') },
  },
  hooks: [
    hook('fire', e => { e.intent.volley += 2; }, { id: 'fan-out', priority: 20 }),
  ],
});
