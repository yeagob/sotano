import type { FloorDesign } from './types';

export const FLOOR_3: FloorDesign = {
  floor: 3,
  ambiences: [
    {
      key: 'cloister', wall: 'wetbrick', floor: 'ashlar', trim: 'stone', base: 'ashlar', ceiling: 'slate',
      patch: { material: 'moss', share: 0.2 },
      props: [{ kind: 'fern', share: 0.07 }, { kind: 'root', share: 0.03 }],
    },
    {
      key: 'cistern', wall: 'ashlar', floor: 'slate', trim: 'wetbrick', base: 'wetbrick',
      post: { material: 'wetbrick', every: 4 },
      patch: { material: 'wetbrick', share: 0.25 },
      props: [{ kind: 'stalactite', share: 0.06 }],
    },
    {
      key: 'bathhouse', wall: 'palestone', floor: 'wetbrick', trim: 'ashlar', base: 'wetbrick', ceiling: 'wetbrick',
      patch: { material: 'palestone', share: 0.25 },
      props: [{ kind: 'fern', share: 0.04 }],
    },
  ],
  rooms: [
    {
      id: 'weeping-garth', types: ['normal', 'path'], floors: [3, 3], size: [2, 1], weight: 2, height: 8, ambiences: ['cloister'], nooks: [[20, 3, -3], [14, 6, 5]], rows: [
        '........................1234',
        '..............#VVV#VVV#VVV..',
        '...wwwwwwwwwwwVVVVV111VVVV..',
        '..............VVVVV1v1VVVV..',
        '...wwwwwwwwwwwVVVVV111VVVV..',
        '..............#VVV#VVV#VVV..',
        '............................',
      ],
      layers: [
        {
          y: 4, rows: [
            '............................',
            '...........................b',
            '...........................b',
            '...........................b',
            '...........................b',
            '...........................b',
            '..............bbbbbbbbbbbbbb',
          ],
        },
      ],
    },
    {
      id: 'cascade-baths', types: ['normal', 'path'], floors: [3, 3], size: [2, 1], weight: 2, height: 8, ambiences: ['bathhouse'], nooks: [[27, 0, 4]], rows: [
        '................122222344444',
        '..111...111..www121112342224',
        '.............www121112342224',
        '.............www121112342224',
        '.............www121112342224',
        '..111...111..www121112342224',
        '................122222344444',
      ],
      layers: [
        {
          y: 1, rows: [
            '............................',
            '..................www.......',
            '..................www.......',
            '..................www.......',
            '..................www.......',
            '..................www.......',
            '............................',
          ],
        },
        {
          y: 2, rows: [
            '............................',
            '........................www.',
            '........................www.',
            '........................www.',
            '........................www.',
            '........................www.',
            '............................',
          ],
        },
        {
          y: 3, rows: [
            '............................',
            '........................www.',
            '........................www.',
            '........................www.',
            '........................www.',
            '........................www.',
            '............................',
          ],
        },
      ],
    },
    {
      id: 'dry-chamber', types: ['normal', 'path'], floors: [3, 3], weight: 3, height: 7, ceiling: 'vault-z', ambiences: ['cistern', 'cloister'], nooks: [[3, 1, -3]], rows: [
        'V.vvv...vvv.V',
        'V.vvvd.dvvv.V',
        '..vvv...vvv..',
        '..vvv.K.vvv..',
        '..vvv...vvv..',
        'V.vvv...vvv.V',
        'V.v=_..._=v.V',
      ],
    },
    {
      id: 'floodgate', types: ['normal', 'path'], floors: [3, 3], size: [2, 1], weight: 3, height: 8, ambiences: ['cistern'], nooks: [[24, 1, -3]], rows: [
        '..............3333333.vvvv..',
        '...1.....1....3111113.vvvv..',
        '..............311111D.vvvv..',
        '..............311111D.vvvv.K',
        '..............311111D.vvvv..',
        '...1.....1....3333333.=vvv..',
        '..............1211111._vvv..',
      ],
      layers: [
        {
          y: 1, rows: [
            '............................',
            '...............wwwww........',
            '...............wwwww........',
            '...............wwwww........',
            '...............wwwww........',
            '............................',
            '............................',
          ],
        },
        {
          y: 2, rows: [
            '............................',
            '...............wwwww........',
            '...............wwwww........',
            '...............wwwww........',
            '...............wwwww........',
            '............................',
            '............................',
          ],
        },
      ],
    },
    {
      id: 'drowning-columns', types: ['normal', 'path'], floors: [3, 3], size: [1, 2], height: 8, ambiences: ['cloister', 'cistern'], nooks: [[12, 15, 4]], rows: [
        '.............',
        '..ww.....ww..',
        '.............',
        '.............',
        '.............',
        '..ww.....ww..',
        '.............',
        '.............',
        '1VVVVVVVVVVVV',
        '2VVVVVVVVVVVV',
        '3VVVV5V5V4VVV',
        '4VVVVVVVVVVVV',
        '55V5V5VVV4V4V',
        'VVVVVVV2VVVVV',
        'VVVV1VVVVVV44',
        'VVVVVVVVVVV44',
      ],
    },
    {
      id: 'washhouse', types: ['normal', 'path'], floors: [3, 3], weight: 3, height: 7, ambiences: ['bathhouse'], rows: [
        'www.......www',
        '2222222222222',
        '.............',
        '..www.K.www..',
        '.............',
        '2222222222222',
        'www.......www',
      ],
      layers: [
        {
          y: 4, rows: [
            '...b.....b...',
            '...b.....b...',
            '...b.....b...',
            '...b.....b...',
            '...b.....b...',
            '...b.....b...',
            '...b.....b...',
          ],
        },
      ],
    },
    {
      id: 'impluvium', types: ['normal', 'path'], floors: [3, 3], weight: 2, height: 8, ambiences: ['cloister'], nooks: [[3, 2, 5]], rows: [
        '1234.........',
        '.............',
        '....WWWWW....',
        '...#WW.WW#...',
        '....WWWWW....',
        '.............',
        '.............',
      ],
      layers: [
        {
          y: 4, rows: [
            '....bbbbbbbbb',
            '....bbbbbbbbb',
            'bbbb.....bbbb',
            'bbb.......bbb',
            'bbbb.....bbbb',
            'bbbbbbbbbbbbb',
            'bbbbbbbbbbbbb',
          ],
        },
      ],
    },
    {
      id: 'tear-wells', types: ['normal', 'path'], floors: [3, 3], weight: 2, height: 6, ambiences: ['cistern'], nooks: [[7, 1, -3]], rows: [
        '.............',
        '.VVV.vvv.VVV.',
        '.VVV._=v.VVV.',
        '.............',
        '.vvv.VVV.vvv.',
        '.v=_.VVV._=v.',
        '.............',
      ],
    },
    {
      id: 'silted-arcade', types: ['normal', 'path'], floors: [3, 3], weight: 3, height: 6, ceiling: 'vault-x', ambiences: ['cloister'], rows: [
        'www.......www',
        '#DDD#DDD#DDD#',
        '.............',
        '......K......',
        '.............',
        '#DDD#DDD#DDD#',
        'www.......www',
      ],
    },
    {
      id: 'emptied-bath', types: ['normal', 'path'], floors: [3, 3], size: [1, 2], weight: 3, height: 8, ceiling: 'cross', ambiences: ['bathhouse'], nooks: [[3, 12, -3]], rows: [
        '.............',
        '..111...111..',
        '.............',
        '.............',
        '.............',
        '..111...111..',
        '.............',
        '.............',
        '.___________.',
        '._=========_.',
        '._=vvvvvvv=_.',
        '._=vvvKvvv=_.',
        '._=vvvvvvv=_.',
        '._=========_.',
        '.___________.',
        '.............',
      ],
    },
    {
      id: 'four-cisterns', types: ['normal', 'path'], floors: [3, 3], weight: 3, height: 7, ceiling: 'cross', nooks: [[1, 0, -3]], rows: [
        'vvvv.....vvvv',
        'vvvv22222vvvv',
        '.vvv.....vvv.',
        '.vvv..K..vvv.',
        '.vvv.....vvv.',
        'vvv=.....=vvv',
        'vvv=_..._=vvv',
      ],
    },
    {
      id: 'tide-line', types: ['normal', 'path'], floors: [3, 3], weight: 2, height: 8, ambiences: ['cistern', 'bathhouse'], nooks: [[11, 6, 5]], rows: [
        '123.......444',
        '..........444',
        '..WWW...WW...',
        '..WWW.K.WW...',
        '..WWW...WW...',
        '..........555',
        '..........555',
      ],
      layers: [
        {
          y: 3, rows: [
            '...bbbbbbb...',
            '.............',
            '.............',
            '.............',
            '.............',
            '.............',
            '.............',
          ],
        },
        {
          y: 4, rows: [
            '.............',
            '.............',
            '............b',
            '............b',
            '............b',
            '.............',
            '.............',
          ],
        },
      ],
    },
    {
      id: 'refectory', types: ['normal', 'path'], floors: [3, 3], size: [2, 1], height: 7, ceiling: 'vault-x', ambiences: ['cloister'], nooks: [[27, 0, 4]], rows: [
        '..............wwwwwwwww.1234',
        '..111...111..www1111111wwwww',
        '............wwwwwwwwwwwwwwww',
        '............ww111111111wwwww',
        '............wwwwwwwwwwwwwwww',
        '..111...111..www1111111wwwww',
        '..............wwwwwwwwwwwwww',
      ],
    },
    {
      id: 'overflow', types: ['normal', 'path'], floors: [3, 3], weight: 3, height: 7, ceiling: 'vault-z', ambiences: ['cloister', 'cistern'], nooks: [[1, 1, -3]], rows: [
        '.vvv....212..',
        '.vvv....212..',
        '.vvv....212..',
        '.vvv.K..212..',
        '.vvv....212..',
        '.vvv....212..',
        '.v=_....212..',
      ],
      layers: [
        {
          y: 1, rows: [
            '.........w...',
            '.........w...',
            '.........w...',
            '.........w...',
            '.........w...',
            '.........w...',
            '.........w...',
          ],
        },
      ],
    },
    {
      id: 'four-tanks', types: ['normal', 'path'], floors: [3, 3], weight: 3, height: 7, ceiling: 'cross', ambiences: ['bathhouse', 'cloister'], rows: [
        '1113.....3111',
        '3333.....3333',
        '...2.....2...',
        '...2..K..2...',
        '...2.....2...',
        '3333.....3333',
        '1113.....3111',
      ],
      layers: [
        {
          y: 1, rows: [
            'www.......www',
            '.............',
            '.............',
            '.............',
            '.............',
            '.............',
            'www.......www',
          ],
        },
        {
          y: 2, rows: [
            'www.......www',
            '.............',
            '.............',
            '.............',
            '.............',
            '.............',
            'www.......www',
          ],
        },
      ],
    },
    {
      id: 'dyke', types: ['normal', 'path'], floors: [3, 3], weight: 3, height: 7, ceiling: 'vault-x', nooks: [[1, 1, -3]], rows: [
        'vvv.......vvv',
        'vvvvvvvvvvvvv',
        '.vvvvvvvvv=_.',
        '......K......',
        '.............',
        '2222222222222',
        'www.......www',
      ],
    },
  ],
  keeps: ['downpour', 'locks', 'flooded-cloister', 'path-ford', 'canals', 'pool-arena', 'crossfire'],
};
