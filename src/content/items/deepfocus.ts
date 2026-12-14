import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'deepfocus',
  name: 'Deep Focus',
  description: 'Undistracted effort breaks through obstacles twice as fast, at some cost to force.',
  effect: 'Breaks blocks twice as fast (mining ×2). Force ×0.8.',
  inspiredBy: 'Deep Work (Cal Newport)',
  pools: { treasure: 1, boss: 1 },
  tags: ['brow', 'mind', 'will', 'mining'],
  color: pal('path.mind.glow'),
  quality: 2,
  icon: {
    rows: [
      '..ppppp.....',
      '.pbbbbbp....',
      'pbd..gdbp...',
      'pb..gggbb...',
      'pb...g.db...',
      'pbd...dbb...',
      '.bbdddbbd...',
      '..bbbbbpbd..',
      '.......bpbd.',
      '........bpbd',
      '.........bbd',
      '..........d.',
    ],
    palette: { p: pal('bone.paper'), b: pal('path.mind.base'), d: pal('path.mind.shadow'), g: pal('chakra.brow.base') },
  },
  stats: [
    { stat: 'mining', layer: 'mul', value: 2 },
    { stat: 'damage', layer: 'mul', value: 0.8 },
  ],
});
