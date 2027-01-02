import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'ahamoment',
  name: 'Take Perspective',
  description: 'When you stop thinking about the problem, you give the solution room to arrive.',
  effect: 'Intentions that hit a projection arc to the nearest other projection within 4 blocks, carrying half their force, up to 2 times.',
  copyEffects: ['Each hit throws one more chain of arcs, again with half the force and up to 2 jumps.'],
  pools: { treasure: 1 },
  tags: ['brow', 'mind', 'electric'],
  color: pal('path.mind.glow'),
  quality: 2,
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '..............................d.d...............',
      '.............................ddddd..............',
      '.....................d.d.....dd.ddd.............',
      '....................ddddd...ddd..ddd............',
      '...................ddd.ddd.ddd....ddd...........',
      '...................dd....dddd......d............',
      '..................ddd.....ddd....aaeaa..........',
      '.................ddd.......d...aaeeeeeaa........',
      '................ddd...........aeeeeeeeeea.......',
      '...............ddd............aaaeeeeeaaa.......',
      '.........dd....dd.............adcaaeaabba.......',
      '........ddddd.ddd.............acddcabbbba.......',
      '........dd..dddd..............accccabbbba.......',
      '.......dd.....d...............accccabbbba.......',
      '......ddd...........aa.........aaccabbaa........',
      '.....ddd..........aaeeaa.........aaaaa..........',
      '.....dd.........aaeeeeeeaa.........a............',
      '....dd.........aaeeeeeeeeeaa....................',
      '...ddd.........aaaaeeeeeaaba....................',
      '....d..........adcaaaeaabbba....................',
      '...............acddcaabbbbba....................',
      '...............acccccabbbbba....................',
      '...............acccccabbbbba....................',
      '...............aaccccabbbbba....................',
      '.................aaccabbbaa.....................',
      '...................aaabaa.......................',
      '.........aaa.........aa.........................',
      '......aaaeeeaa..................................',
      '....aaeeeeeeeeaaa...............................',
      '..aaeeeeeeeeeeeeeaa.............................',
      '..acaaaeeeeeeeaaaba.............................',
      '..adccaaaeeeaabbbba.............................',
      '..acddcccaaabbbbbba.............................',
      '..acccccccabbbbbbba.............................',
      '..acccccccabbbbbbba.............................',
      '..acccccccabbbbbbba.............................',
      '..acccccccabbbbbbba.............................',
      '..aaccccccabbbbbbaa.............................',
      '....aaacccabbbbaa...............................',
      '.......aacabaaa.................................',
      '.........aaa....................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x211d32, 'b': 0x5b487d, 'c': 0x7e69ac, 'd': 0xb5a2ef, 'e': 0xffefc7 },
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
