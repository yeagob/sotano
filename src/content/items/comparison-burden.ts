import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'comparison-burden',
  name: 'Comparing Yourself',
  description: 'An unfair mirror that makes a part of you smaller.',
  effect: "Each hostile projection here multiplies Force, fire rate, movement or mining by 0.96 (minimum ×0.8 each). Defeat it, befriend it or leave to lift its effect.",
  teaching: "One thing someone else does well takes nothing away from what you can do.",
  hideVisibleCredit: true,
  pools: { unlock: 1 },
  harmful: true,
  stackable: false,
  tags: ['brow', 'mind'],
  color: pal('path.mind.glow'),
  quality: 1,
  icon: {
    rows: [
      '......bbbb..',
      '.....bccccb.',
      '.aa..bbaaab.',
      '.aa..baaacb.',
      '..a..baaacb.',
      '.aaa.bbcccb.',
      '.aaa.bccacb.',
      'a.a.a.bacb..',
      '..a...babc..',
      '.a.a..bbcb..',
      '.a.a..bbbb..',
      'aa.aa..bb...',
    ],
    palette: { a: pal('bone.paper'), b: pal('bone.faded'), c: pal('path.mind.shadow') },
  },
});
