import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'lionsmane',
  name: 'Use Your Head',
  description: 'The sky is the limit.',
  effect: 'Jump height ×2. Hitting a ceiling breaks soft blocks and wears down harder ones. Doorframes and indestructible blocks are unaffected.',
  pools: { treasure: 1, boss: 2 },
  tags: ['brow', 'body', 'movement'],
  color: pal('path.body.glow'),
  quality: 3,
  stackable: false,
  icon: {
    rows: [
      '...hhkhhh...',
      '...bskksb...',
      '...ss.sss...',
      '.....yy.....',
      '...yyoooy...',
      '..yooooooy..',
      '..oooooooo..',
      '...ssssss...',
      '.....pp.....',
      '.....pp.....',
      '..h......h..',
      '....h..h....',
    ],
    palette: { h: pal('mat.stone.hi'), b: pal('mat.stone.base'), s: pal('mat.stone.dark'), k: pal('mat.bedrock.base'), y: pal('el.fire.hi'), o: pal('el.fire.base'), p: pal('bone.paper') },
  },
  stats: [
    { stat: 'jump', layer: 'mul', value: 2 },
  ],
});
