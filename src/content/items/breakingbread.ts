import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';
import { POTIONS } from '../potions';
import { amt, stackOf } from './stacking';

export default defineItem({
  id: 'breakingbread',
  name: 'Share Your Food',
  description: 'When you share your food, friendship grows. A shared table is a little peace.',
  effect: 'You and your allied projections gain +0.35 force on pickup and with each meal, up to six times per copy.',
  inspiredBy: 'Sharing a meal as reconciliation (many traditions)',
  pools: { treasure: 0.5 },
  tags: ['heart', 'emotion', 'meal', 'nourish'],
  color: pal('path.emotion.glow'),
  quality: 1,
  icon: {
    rows: [
      '............',
      '....c...w...',
      '..c.w.w.cw..',
      '...c..w.....',
      '...ccw.wcc..',
      '..cwcw.wwcc.',
      '.cwdww.wwdc.',
      '.cdwww.wwwc.',
      '.ccwwc.cwcc.',
      '..dccc.ccdd.',
      '...dd...dd..',
      '............',
    ],
    palette: { d: pal('rock.f4.base'), w: pal('bone.paper'), c: pal('copper.hi') },
  },
  stack: stackOf(6, [{ stat: 'damage', layer: 'add', value: 0.35 }]),
  hooks: [
    hook('drink', (e, api) => {
      if (!POTIONS[e.potion as keyof typeof POTIONS]?.meal) return;
      const before = api.stackCount(), force = api.stats().damage;
      const n = api.addStack(1);
      if (n <= before) return;
      api.toast(api.stats().damage > force ? 'stack' : 'allies', { n, value: amt(n, 0.35) });
    }, { id: 'stack', priority: 60 }),
    hook('actorDamage', (e, api) => {
      if (e.ally && api.isAlliedProjection?.(e.owner)) e.amount += api.stackCount() * 0.35;
    }, { id: 'share-force', priority: 20, target: 'projection' }),
  ],
  messages: { stack: 'Share Your Food ×{n}: your force and allied projections’ force increase (bonus +{value})', allies: 'Share Your Food ×{n}: allied projections’ force increases (bonus +{value})' },
  onGain: api => { api.addStack(1); },
});
