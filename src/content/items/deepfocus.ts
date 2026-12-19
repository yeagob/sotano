import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'deepfocus',
  name: 'Mindful Focus',
  description: 'One thing at a time, with all your attention on it.',
  effect: 'Excavation ×1.5 and Force ×1.2 on the first copy. Each extra copy adds half the previous copy’s bonus.',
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
  copyStatFalloff: 0.5,
  stats: [
    { stat: 'mining', layer: 'mul', value: 1.5 },
    { stat: 'damage', layer: 'mul', value: 1.2 },
  ],
});
