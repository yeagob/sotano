import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'comparison-burden',
  name: "Comparison",
  description: "An unfair mirror shrinks a part of you.",
  effect: "Each hostile projection here multiplies Force, fire rate, movement or mining by 0.96 (minimum ×0.8 each). Defeat it, befriend it or leave to lift its effect.",
  teaching: "One thing someone else does well takes nothing away from what you can do.",
  inspiredBy: 'The Roots · Santiago Dopazo (#803)',
  hideVisibleCredit: true,
  pools: { unlock: 1 },
  harmful: true,
  stackable: false,
  tags: ['brow', 'mind'],
  color: pal('path.mind.glow'),
  quality: 1,
  icon: {
    rows: [
      '.bb.........',
      'bcbc......bb',
      'bccb.....bbc',
      '.bb......bcb',
      '.aa......ba.',
      '.aaabbd..b..',
      '.aaaa....bb.',
      '.ba......bb.',
      '.bb......bb.',
      '.b.b....b.b.',
      '.a.a....a.a.',
      'bb.bb..bb.bb',
    ],
    palette: { a: pal('rock.f3.hi'), b: pal('bone.faded'), c: pal('bone.dim'), d: pal('mat.youngleaf.hi') },
  },
});
