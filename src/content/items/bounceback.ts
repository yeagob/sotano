import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

// One penalty per rebound, even when the practice is held more than once.
const reducedRebounds = new WeakSet<object>();
const boostedFires = new WeakSet<object>();

export default defineItem({
  id: 'bounceback',
  name: 'Bounce Back',
  description: 'Falling is part of the way; getting up is the way.',
  effect: 'Intentions that don\'t break a block bounce off it, up to 2 times, keeping 75% of their speed and force each time. Each additional copy adds one bounce.',
  inspiredBy: 'Resilience (developmental psychology: bouncing back from setbacks)',
  pools: { treasure: 1 },
  tags: ['sacral', 'will', 'intent'],
  color: pal('path.will.glow'),
  quality: 2,
  // Bounce Back: the blue arc bends at the amber impact and the pearl rises.
  icon: {
    rows: [
      '............',
      '........cc..',
      '.......cccb.',
      '.bb....bcbb.',
      '.bb.....bb..',
      '..bb...bb...',
      '...bb..bb...',
      '...bb.bb....',
      '....bbb.....',
      '..d.ddd.d...',
      '.dddcccddda.',
      '............',
    ],
    palette: { a: pal('rock.f2.dark'), b: pal('path.emotion.glow'), c: pal('bone.paper'), d: pal('path.will.glow') },
  },
  hooks: [
    hook('fire', e => {
      e.intent.bounces += 1;
      if (!boostedFires.has(e)) { boostedFires.add(e); e.intent.bounces += 1; }
    }, { id: 'rebound', priority: 20 }),
    hook('intentBounce', e => {
      if (reducedRebounds.has(e)) return;
      reducedRebounds.add(e);
      e.intent.damage *= 0.75;
    }, { id: 'rebound-force', priority: 10 }),
  ],
});
