import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'instant-camera',
  name: 'Instant Camera',
  description: 'Every way down is a threshold. Stop on it for one breath and keep what you saw: not to hold on, but to remember that you passed through.',
  effect: 'Each time you pay a toll to go down (not on the Roots floor), the view turns into a square camera: one click takes one photo, hung on the Roots wall the game starts facing. P takes this floor\'s photo on demand (RB or the photo button in the pause menu). One photo per floor, and a new one each time you enter or leave the desert, the ice or the mountain. 24 on the wall at most: a full wall takes no more.',
  inspiredBy: 'Instant photography (Edwin Land\'s one-step film, 1947) and photography as a practice of attention',
  pools: { roots: 1 },
  tags: ['brow', 'mind'],
  color: pal('path.mind.glow'),
  quality: 1,
  icon: {
    rows: [
      '............',
      '.........gg.',
      '.dddddddddd.',
      '.dbbbbbbbbd.',
      '.dbbbdddbbd.',
      '.dbbdggdbbd.',
      '.dbbdggdbbd.',
      '.dbbbdddbbd.',
      '.dddddddddd.',
      '...pppppp...',
      '...pppppp...',
      '............',
    ],
    palette: { d: pal('path.mind.dark'), b: pal('path.mind.base'), g: pal('path.mind.glow'), p: pal('bone.paper') },
  },
  stats: [],
});
