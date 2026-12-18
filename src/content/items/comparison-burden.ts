import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'comparison-burden',
  name: 'Comparing Yourself',
  description: 'An unfair mirror that makes a part of you smaller.',
  effect: "Each hostile projection here multiplies Force, fire rate, movement or mining by 0.96 (minimum ×0.8 each). Defeat it, befriend it or leave to lift its effect.",
  teaching: "One thing someone else does well takes nothing away from what you can do.",
  inspiredBy: '',
  hideVisibleCredit: true,
  pools: { unlock: 1 },
  harmful: true,
  stackable: false,
  tags: ['brow', 'mind'],
  color: pal('path.mind.glow'),
  quality: 1,
  icon: {
    rows: [
      '.......bbb..',
      '......bcccb.',
      '......bcacb.',
      '.......bcb..',
      '.bbb...bbb..',
      '.bcb..aadda.',
      '..b...aaddab',
      'aadaa.aaddab',
      'aadaa..adda.',
      '.aba...b..b.',
      '.b.b...b..b.',
      'bb.bb..bb.bb',
    ],
    palette: { a: pal('rock.f3.hi'), b: pal('bone.faded'), c: pal('bone.dim'), d: pal('path.emotion.dark') },
  },
});
