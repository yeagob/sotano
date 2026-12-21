import { furyCharge } from '../../game/fury';
import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'kindling',
  stackable: false,
  name: 'Controlled Fury',
  description: "Anger is a power. Learning to control it is your responsibility.",
  effect: "Each time you lose a full heart, you trigger an explosion with the effects of a bomb of your current polarity. It affects beings and projections only, not blocks.",
  pools: { treasure: 1 },
  tags: ['solar', 'will', 'fire'],
  color: pal('path.will.glow'),
  quality: 3,
  icon: {
    rows: [
      '.....a......',
      '....g.......',
      '.....r......',
      '...oo.oo....',
      '..ohhofho.g.',
      '..ohffffor.a',
      'a.rfffddo...',
      '.g.offdo....',
      '....odo.....',
      '.....r......',
      '......g.....',
      '.....a......',
    ],
    palette: { a: pal('item.fury.ray.tip'), d: pal('item.fury.heart.shade'), h: pal('item.fury.heart.glint'), o: pal('item.fury.heart.edge'), r: pal('item.fury.ray.base'), f: pal('item.fury.heart.fill'), g: pal('item.fury.ray.glow') },
  },
  hooks: [
    hook('playerHeartLoss', (e, api) => {
      const m = api.memory();
      const { count, remainder } = furyCharge(m.damage ?? 0, e.amount);
      m.damage = remainder;
      for (let i = 0; i < count; i++) api.furyBlast?.(e.x, e.y, e.z, e.polarity);
    }, { id: 'release' }),
  ],
});
