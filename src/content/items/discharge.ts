import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

/** A fall this fast (block units per second) counts as a long one: about two blocks. */
const LONG_FALL = 10;
/** Area about twice the old 3 blocks (3 × √2 ≈ 4.24). */
const WAVE_RADIUS = 4.25;
/** Twice the old 4 points. */
const WAVE_DAMAGE = 8;
/** Twice the old knock. */
const WAVE_KNOCK = 24;
/** Extra copies add these shares of the first copy, without compounding. */
const RADIUS_PER_COPY = 0.25;
const KNOCK_PER_COPY = 0.5;
/** Block damage per long landing, as a share of the player's excavation strength (the `mining` stat). */
const MARK_SHARE = 0.1;

export default defineItem({
  id: 'discharge',
  name: 'Attitude',
  description: 'Step strongly as you walk; your attitude transforms who you really are.',
  effect: 'Landing from about two blocks or higher sends a shockwave: 4.25 blocks of radius, 8 damage and a push that weakens with distance. Your landing lightly marks the block below; a first landing cannot break an intact block.',
  copyEffects: ['The shockwave gains 25% of its base radius and 50% of its base push. Its damage stays the same.'],
  pools: { treasure: 1 },
  tags: ['root', 'body', 'electric'],
  color: pal('path.body.glow'),
  quality: 2,
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '..................bbbbbbbbbb....................',
      '..................bbbbbbbbbb....................',
      '.................bbdffffffdbb...................',
      '.................bbdffffffdbb...................',
      '.................bbffffffffdbb..................',
      '................bbdffffffffdbb..................',
      '................bbdffffffffdbb..................',
      '................bbffffffffffdbb.................',
      '...............bbdfffffbffffdbb.................',
      '...............bbdfffffbffffdbb.................',
      '...............bbfffffbbbffffdbb................',
      '..............bbdfffffbbbffffdbb................',
      '..............bbdfffffbbbffffddbb...............',
      '..............bbfffffbbbbbffffdbb...............',
      '.............bbdfffffbbbbbffffdbb...............',
      '.............bbdffffbbbbbbbfffddbb..............',
      '............bbdfffffbbbbbbbffffdbb..............',
      '............bbdffffffffffffffffdbb..............',
      '............bbffffffffffffffffffdbb.............',
      '...........bbdffffffffffffffffffdbb.............',
      '...........bbdffffffffffffffffffddbb............',
      '...........bbfffffbbbbbbbbbbfffffdbb............',
      '..........bbdfffffbbbbbbbbbbfffffdbb............',
      '..........bbdffffdbb.......bbffffddbb...........',
      '..........bbfffffbb.........bfffffdbb...........',
      '.........bbdffffdbb.........bbffffdbb...........',
      '.........bbdffffbb...........bffffddbb..........',
      '.........bbffffdbb...........bbffffdbb..........',
      '........bbbffffbb.............bffffbbbb.........',
      '...aaaaabbbbbbbbbaaeaaaaaaaaeabbbbbbbbbaaaaaa...',
      '...cccccccccecccccecaaaaaaaaaeccccceccccccccc...',
      '...cccccccceccccccecccaaaaccccecccccecccccccc...',
      '...aaaaaaaeaaaaaaeaaaccccccaaaeaaaaaaeaaaaaaa...',
      '...aaaaaaaeaaaaaaeaaaaacaaaaaaaeaaaaaaeeaaaaa...',
      '...aaaeeeeaaaaaaaaeaaaaaaaaaaaeaaaaaaaaaeeeaa...',
      '...aaeaaaaaaaaaaaaeaaaaaaaaaaaeaaaaaaaaaaaaea...',
      '...aaeaaaaaaaaaaaaaeaaaaaaaaaeaaaaaaaaaaaaaae...',
      '...aeaaaaaaaaaaaaaeaaaaaaaaaaaeeaaaaaaaaaaaaae..',
      '...aaaaaaaaaaaaaaaeaaaaaaaaaaaaaeeaaaaaaaaaaa...',
      '.................e................e.............',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x285749, 'b': 0x291f3f, 'c': 0x8cba6c, 'd': 0x9b795a, 'e': 0xffcf70, 'f': 0xfff0c8 },
  },
  hooks: [
    hook('land', (e, api) => {
      if (e.fallSpeed < LONG_FALL) return;
      const acted = e.acted ??= new Set<string>();
      if (acted.has('discharge')) return;
      acted.add('discharge');
      // All copies contribute to one wave, one hit per projection and one mark per landing.
      const extra = Math.max(0, api.copies() - 1);
      const radius = WAVE_RADIUS * (1 + RADIUS_PER_COPY * extra);
      const knock = WAVE_KNOCK * (1 + KNOCK_PER_COPY * extra);
      api.pulse(e.x, e.y, e.z, radius, WAVE_DAMAGE, knock, pal('light.core'), 'discharge', true);
      // the cell the feet landed on (the body's y is the top of that block): light, cumulative wear
      api.damageBlock(Math.floor(e.x), Math.floor(e.y - 0.01), Math.floor(e.z), api.stats().mining * MARK_SHARE, 'item', 'discharge');
    }, { id: 'shockwave', priority: 200 }),
  ],
});
