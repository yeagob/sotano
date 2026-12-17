import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

/**
 * Dowsing is paused until its redesign (#997). While true:
 * - it is in no pool and no grant path (index.ts keeps it out of ITEMS and ITEM_BY_ID), so it is never gained;
 * - a copy saved in a run is restored and stays held, but it is inert: no hooks, no tags (so it counts toward no
 *   chakra), no toast. Flip this to `false` with the redesign and the effect below is live again.
 */
export const DOWSING_PAUSED = true;

// Dowsing and Eye Contact both steer intentions. Only one of them guides at a time: the hooks run in
// acquisition order, so the one gained last writes `homingTarget` last (tests/aim-practices.test.ts).
export default defineItem({
  id: 'dowsing',
  name: 'Dowsing',
  description: 'Finding what lies hidden in the ground by trusting a quiet pull.',
  effect: 'Intentions curve toward the nearest block within 6 blocks. If you also carry Eye Contact, the one you got last is the one that guides.',
  inspiredBy: 'Dowsing, the folk practice of finding water and ore with a rod',
  pools: { treasure: 1 },
  tags: DOWSING_PAUSED ? [] : ['brow', 'mind', 'blocks', 'aim'],
  color: pal('path.mind.glow'),
  quality: 2,
  icon: {
    rows: [
      'pp........pp',
      '.pb......pb.',
      '.bb......bb.',
      '..bb....bb..',
      '...bb..bb...',
      '....bbbb....',
      '.....bd.....',
      '.....bd.....',
      '.p...gg...p.',
      '...p....p...',
      '....gggg....',
      '....gbbd....',
    ],
    palette: { p: pal('bone.paper'), b: pal('path.mind.base'), d: pal('path.mind.shadow'), g: pal('chakra.brow.base') },
  },
  messages: { takesOver: 'Dowsing now guides your intentions; Eye Contact is set aside.' },
  onGain(api) { if (!DOWSING_PAUSED && api.has('eyecontact')) api.toast('takesOver'); },
  hooks: DOWSING_PAUSED ? [] : [
    // the last gained of Dowsing and Eye Contact writes last, so it sets both the strength and the target
    hook('fire', e => { e.intent.homing = 3; e.intent.homingTarget = 'block'; }, { id: 'aim', priority: 20 }),
  ],
});
