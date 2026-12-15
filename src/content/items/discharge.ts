import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

/** A fall this fast (block units per second) counts as a long one: about two blocks. */
const LONG_FALL = 10;
/** Area about twice the old 3 blocks (3 × √2 ≈ 4.24). */
const WAVE_RADIUS = 4.25;
/** Twice the old 4 points. */
const WAVE_DAMAGE = 8;
/** Twice the old knock. */
const WAVE_KNOCK = 12;
/** Block damage per long landing, as a share of the player's excavation strength (the `mining` stat). */
const MARK_SHARE = 0.1;

export default defineItem({
  id: 'discharge',
  name: 'Discharge',
  description: 'Stored energy leaves the body through the ground it lands on.',
  effect: 'Landing from a fall of about two blocks or more sends a shockwave out of your feet: 4.25 blocks, 8 points to every projection in it, shoved back hard. The ground under your feet takes a light mark, 10% of your excavation strength. The first landing cracks an intact block but never breaks it; later landings can break it.',
  inspiredBy: 'Somatic Experiencing (Peter Levine, Waking the Tiger, 1997)',
  pools: { treasure: 1 },
  tags: ['root', 'body', 'electric'],
  color: pal('path.body.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '.....cc.....',
      '.....cc.....',
      '...ddccdd...',
      '....dccd....',
      '.....dd.....',
      '..d......d..',
      '.db.cccc.bd.',
      '.d.cc..cc.d.',
      '..b..dd..b..',
      '.a..baab..a.',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  hooks: [
    hook('land', (e, api) => {
      if (e.fallSpeed < LONG_FALL) return;
      // one wave per landing: each projection in it is hit and shoved once
      api.pulse(e.x, e.y, e.z, WAVE_RADIUS, WAVE_DAMAGE, WAVE_KNOCK, pal('light.core'), 'discharge', true);
      // the cell the feet landed on (the body's y is the top of that block): light, cumulative wear
      api.damageBlock(Math.floor(e.x), Math.floor(e.y - 0.01), Math.floor(e.z), api.stats().mining * MARK_SHARE, 'item', 'discharge');
    }, { id: 'shockwave', priority: 200 }),
  ],
});
