import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'ahamoment',
  name: 'Take Perspective',
  description: 'When you stop thinking about the problem, you give the solution room to arrive.',
  effect: 'Intentions that hit a projection arc to the nearest other projection within 4 blocks, carrying half their force, up to 2 times.',
  inspiredBy: 'Insight learning (Wolfgang Köhler, The Mentality of Apes, 1925)',
  pools: { treasure: 1 },
  tags: ['brow', 'mind', 'electric'],
  color: pal('path.mind.glow'),
  quality: 2,
  icon: {
    rows: [
      '.....g......',
      '..p..g..p...',
      '...p...p....',
      '....ppp.....',
      '..ppgggpp...',
      '..pggpggb...',
      '..pgbpggb...',
      '..bgdpgbb...',
      '...bdpbb....',
      '....ppp.....',
      '....bdb.....',
      '.....b......',
    ],
    palette: { g: pal('chakra.brow.base'), p: pal('bone.paper'), b: pal('path.mind.base'), d: pal('path.mind.shadow') },
  },
  hooks: [
    hook('intentHit', (e, api) => {
      if (e.kind !== 'actor') return;
      let x = e.x, y = e.y, z = e.z;
      const seen = [e.target];
      for (let k = 0; k < 2; k++) {
        const next = api.nearestProjection(x, y, z, 4, seen);
        if (!next) break;
        api.arc(x, y, z, next.id, e.intent.damage * 0.5, 'ahamoment', e.intent.polarity);
        seen.push(next.id);
        ({ x, y, z } = next);
      }
    }, { id: 'arc', priority: 200 }),
  ],
});
