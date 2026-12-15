import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

// Insight strikes all at once and lights everything around it: when your bomb goes off, lightning
// finds the nearest projections around the blast and arcs to them, with the blast's own polarity.
export default defineItem({
  id: 'boltfromtheblue',
  name: 'Receiving Insight',
  description: 'Intuition does not come in small steps. It strikes all at once, and everything around it lights up.',
  effect: 'Bombs reach up to 4 projections within the blast radius + 3 blocks. Red rays deal 6 damage; white rays build trust or heal allies. Each extra copy adds 2 targets and 2 power per ray. With no targets, four harmless rays light the room.',
  inspiredBy: 'The sudden flash of insight (the \'aha\' of Gestalt psychology)',
  pools: { treasure: 1 },
  tags: ['crown', 'mind', 'explosive', 'bomb', 'lightning'],
  color: pal('path.mind.glow'),
  quality: 3,
  icon: {
    rows: [
      '.....ff.....',
      '..f.bbbb.f..',
      '...bwwwab...',
      'ff.bwwwab.ff',
      '...baaaab...',
      '..f.fwwf.f..',
      '....bww.....',
      '...bww......',
      '..bwwwwwb...',
      '.....bww....',
      '....bw......',
      '...b........',
    ],
    palette: { w: pal('sky.sun.core'), a: pal('sky.sun.body'), f: pal('sky.sun.flame'), b: pal('sky.sun.ember') },
  },
  hooks: [
    hook('bombBlast', (e, api) => {
      if (e.acted.has('boltfromtheblue')) return;
      e.acted.add('boltfromtheblue');
      const { x, y, z, radius, polarity } = e;
      const bonus = 2 * (api.copies() - 1);
      // the arcs run at the end of the frame, outside the blast that set them off
      api.defer(() => {
        const hit: number[] = [];
        for (let n = 0; n < 4 + bonus; n++) {
          const t = api.nearestProjection(x, y, z, radius + 3, hit, polarity === 'positive');
          if (!t) break;
          hit.push(t.id);
          api.arc(x, y, z, t.id, 6 + bonus, 'boltfromtheblue', polarity);
        }
        if (!hit.length) api.insightFan?.(x, y, z, radius, polarity);
      });
    }, { id: 'arc', priority: 200 }),
  ],
});
