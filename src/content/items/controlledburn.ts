import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

// Fire gathers people. Negative bombs leave a ring of real, temporary fire on the ground around their crater.
// A local shield protects the player. Positive blasts extend only their healing (see Game.loveBlast).
export default defineItem({
  id: 'controlledburn',
  name: 'Gather Around the Fire',
  description: 'The fire you light brings warmth and light; tend it well and keep it bright.',
  effect: 'Negative bomb blasts leave a two-block-wide ring of fire around the crater. You are immune to nearby fire for eight seconds. Positive blasts heal up to two blocks farther.',
  stackable: false,
  pools: { treasure: 1 },
  tags: ['solar', 'will', 'explosive', 'bomb', 'fire'],
  color: pal('path.will.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '.....ww.....',
      '..www..www..',
      '.ww...g..ws.',
      '.ws..gg..ws.',
      '.ws.fggf.ws.',
      '.ws.ffgf.ws.',
      '..w..ff.ws..',
      '...w...ws...',
      '....w.ws....',
      '.....ws.....',
      '............',
    ],
    palette: { s: pal('ink.ash'), w: pal('bone.paper'), f: pal('el.fire.base'), g: pal('el.fire.hi') },
  },
  hooks: [
    hook('bombBlast', (e, api) => {
      // a love explosion sets nothing alight
      if (e.polarity !== 'negative' || e.acted.has('controlledburn')) return;
      e.acted.add('controlledburn');
      const { x, y, z, radius } = e;
      api.shieldFire(x, y, z, radius + 4, 8);
      // Run after the blast has carved the crater, so the ring lands on surviving ground.
      api.defer(() => {
        api.igniteArea(Math.floor(x), Math.floor(y), Math.floor(z), radius);
        api.igniteFireRing?.(x, y, z, radius);
      });
    }, { id: 'burn', priority: 200 }),
  ],
});
