import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'teachers',
  name: "Teachers",
  description: "Someone once held a light where you could not see.",
  effect: "Befriend a boss to gain or upgrade your single companion. It echoes ordinary shots at ×1.2 speed, ×1.3 Force and ×1.3 straight-line distance.",
  teaching: "Think of something you learned from someone else. Who could you teach it to today?",
  inspiredBy: 'The Roots · Santiago Dopazo (#799)',
  hideVisibleCredit: true,
  pools: { unlock: 1 },
  rarity: 'special',
  companion: { speed: 1.2, force: 1.3, distance: 1.3 },
  stackable: false,
  tags: ['crown', 'will'],
  color: pal('path.will.glow'),
  quality: 3,
  icon: {
    rows: [
      '.....dd.....',
      '..c..dd..c..',
      '.dc.cbbc.cd.',
      '.acdcddcdca.',
      '..abccccba..',
      '...cdaadc...',
      'd..cdccdc..d',
      '.cd.bccb.dc.',
      '..bccddccb..',
      '...abccba...',
      '.....cc.....',
      '.....dd.....',
    ],
    palette: { a: pal('path.will.shadow'), b: pal('path.will.base'), c: pal('path.will.glow'), d: pal('bone.paper') },
  },
});
