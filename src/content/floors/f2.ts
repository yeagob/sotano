import type { FloorDesign } from './types';

export const FLOOR_2: FloorDesign = {
  floor: 2,
  ambiences: [
    {
      key: 'broken-tower', wall: 'rubble', floor: 'rubble', trim: 'stone', base: 'stone',
      post: { material: 'palestone', every: 5 },
      patch: { material: 'stone', share: 0.25 },
      props: [{ kind: 'stalactite', share: 0.04 }, { kind: 'root', share: 0.03 }],
    },
    {
      key: 'bell-gallery', wall: 'stone', floor: 'flagstone', trim: 'flagstone', base: 'palestone', ceiling: 'flagstone',
      patch: { material: 'rubble', share: 0.2 },
      props: [{ kind: 'chain', share: 0.05 }],
    },
    {
      key: 'dust-loft', wall: 'brick', floor: 'fencewood', trim: 'fencewood', base: 'loam', ceiling: 'fencewood',
      patch: { material: 'rubble', share: 0.3 },
      props: [{ kind: 'root', share: 0.05 }],
    },
  ],
  keeps: ['wind-hall', 'gale', 'stepped-well', 'broken-bridge', 'watchtowers', 'gauntlet', 'crossfire'],
  rooms: [
    {
      id: 'bell-chamber', types: ['normal', 'path'], floors: [2, 2], weight: 4, height: 9, ambiences: ['bell-gallery'], nooks: [[1, 3, 7]], rows: [
        'vvvv.....vvvv',
        'vvvv.....vvvv',
        '.111.....vvv.',
        '.vvv.....vvvK',
        '.vvv.....vv1.',
        'vvvv.....vvvv',
        'vvvv.....vvvv',
      ],
      layers: [
        {
          y: 4, rows: [
            '.............',
            '....ooooo....',
            '....o...o....',
            '....o...o....',
            '....o...o....',
            '....ooooo....',
            '.............',
          ],
        },
        {
          y: 5, rows: [
            '.............',
            '.............',
            '.....ooo.....',
            '.....ooo.....',
            '.....ooo.....',
            '.............',
            '.............',
          ],
        },
        {
          y: 6, rows: [
            '.............',
            '.............',
            '.............',
            'bbbbbbbbbbbbb',
            '.............',
            '.............',
            '.............',
          ],
        },
      ],
    },
    {
      id: 'fallen-side', types: ['normal', 'path'], floors: [2, 2], size: [2, 1], weight: 5, height: 9, ambiences: ['broken-tower'], nooks: [[27, 0, 6]], rows: [
        '...............12_234_45_566',
        '............................',
        '...r.....r.........vvvvv....',
        '......K...........vvvvvvv...',
        '...r.....r.........vvvvvv...',
        '..........................11',
        '.........................123',
      ],
    },
    {
      id: 'two-galleries', types: ['normal', 'path'], floors: [2, 2], weight: 4, height: 8, ambiences: ['bell-gallery', 'broken-tower', 'dust-loft'], rows: [
        '_.........K._',
        '3vvvvvvvvvvv3',
        '.v3vvvvvvv3v.',
        '.121.....121.',
        '.v3vvvvvvv3v.',
        '3vvvvvvvvvvv3',
        '_..........._',
      ],
      layers: [
        {
          y: 3, rows: [
            '.............',
            'bbbbb...bbbbb',
            '.............',
            '.............',
            '.............',
            'bbbbb...bbbbb',
            '.............',
          ],
        },
      ],
    },
    {
      id: 'half-loft', types: ['normal', 'path'], floors: [2, 2], weight: 4, height: 8, ambiences: ['dust-loft'], rows: [
        '........===..',
        '.....321.===.',
        '.........===.',
        '.........===.',
        '........===..',
        '........===K.',
        '.........===.',
      ],
      layers: [
        {
          y: 3, rows: [
            'bbbbbb.......',
            'bbbbb........',
            'bbbbb........',
            'bbbb.........',
            'bbb.......bbb',
            'bbbb.....bbbb',
            'bbbbb...bbbbb',
          ],
        },
      ],
    },
    {
      id: 'ledge-walk', types: ['normal', 'path'], floors: [2, 2], size: [1, 2], weight: 10, height: 7, ceiling: 'cave', ambiences: ['broken-tower'], nooks: [[0, 15, 3]], rows: [
        '.............',
        '.............',
        '.............',
        '...r.....r...',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
        '.vvvvvvvvvvv.',
        '.vvvvvvvvvvv.',
        'vvvvvvvvvvvv1',
        'vvvvv.Kvvvvv1',
        '.vvvvvvvvvvv2',
        '.vvvvvvvvvvv2',
        '3333333333333',
      ],
    },
    {
      id: 'flying-buttresses', types: ['normal', 'path'], floors: [2, 2], size: [2, 1], weight: 4, height: 8, ambiences: ['bell-gallery', 'broken-tower'], nooks: [[27, 0, 5]], rows: [
        '................12..3..4..55',
        '............................',
        '...................===......',
        '...b..K..b.........===......',
        '...................===......',
        '............................',
        '................55..4..3..21',
      ],
      layers: [
        {
          y: 2, rows: [
            '..................bb........',
            '............................',
            '............................',
            '............................',
            '............................',
            '............................',
            '........................bb..',
          ],
        },
        {
          y: 3, rows: [
            '.....................bb.....',
            '............................',
            '............................',
            '............................',
            '............................',
            '............................',
            '.....................bb.....',
          ],
        },
        {
          y: 4, rows: [
            '........................bb..',
            '............................',
            '............................',
            '............................',
            '............................',
            '............................',
            '..................bb........',
          ],
        },
      ],
    },
    {
      id: 'wind-windows', types: ['normal', 'path'], floors: [2, 2], weight: 4, height: 8, ambiences: ['bell-gallery', 'broken-tower'], rows: [
        '...3.....4...',
        '...1.....2...',
        '...1.....2...',
        '...1.....2dK.',
        '...1.....2...',
        '...1.....2...',
        '...3.....4...',
      ],
      layers: [
        {
          y: 3, rows: [
            '...b.........',
            '...b.........',
            '...b.........',
            '...b.........',
            '...b.........',
            '...b.........',
            '...b.........',
          ],
        },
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
        {
          y: 5, rows: [
            '.........b...',
            '.........b...',
            '.........b...',
            '.........b...',
            '.........b...',
            '.........b...',
            '.........b...',
          ],
        },
      ],
    },
    {
      id: 'fallen-bell', types: ['normal', 'path'], floors: [2, 2], size: [2, 1], weight: 6, height: 8, ambiences: ['bell-gallery'], nooks: [[25, 3, 0]], rows: [
        '.....................=======',
        '.....................=33333=',
        '......................3...3=',
        '......K...................3=',
        '......................3...3=',
        '....................1233333=',
        '.....................=======',
      ],
      layers: [
        {
          y: 3, rows: [
            '............................',
            '............................',
            '.......................bbb..',
            '.......................bbb..',
            '.......................bbb..',
            '............................',
            '............................',
          ],
        },
        {
          y: 4, rows: [
            '............................',
            '............................',
            '........................b...',
            '........................b...',
            '........................b...',
            '............................',
            '............................',
          ],
        },
      ],
    },
    {
      id: 'stair-in-the-air', types: ['normal', 'path'], floors: [2, 2], weight: 4, height: 8, ambiences: ['broken-tower', 'dust-loft'], nooks: [[8, 0, 6]], rows: [
        '1234....vvv..',
        '........vvv..',
        '........vvv..',
        '..r.....vvv.K',
        '........vvv..',
        '........vvv..',
        '........vvv..',
      ],
      layers: [
        {
          y: 4, rows: [
            '....bbb......',
            '.............',
            '.............',
            '.............',
            '.............',
            '.............',
            '.............',
          ],
        },
        {
          y: 5, rows: [
            '.......bb....',
            '.............',
            '.............',
            '.............',
            '.............',
            '.............',
            '.............',
          ],
        },
      ],
    },
    {
      id: 'crows-rafters', types: ['normal', 'path'], floors: [2, 2], weight: 5, height: 8, ambiences: ['dust-loft'], rows: [
        '.............',
        '..==.....==..',
        '.............',
        '...b..K..b...',
        '.............',
        '..==.....==..',
        '12345........',
      ],
      layers: [
        {
          y: 5, rows: [
            '.............',
            'bbbbbbbbbbbbb',
            '...b.....b...',
            '...b.....b...',
            '...b.....b...',
            'bbbbbbbbbbbbb',
            '.............',
          ],
        },
      ],
    },
    {
      id: 'wind-spiral', types: ['normal', 'path'], floors: [2, 2], weight: 4, height: 8, ambiences: ['broken-tower'], rows: [
        'vvv.......vvv',
        'vvv1111111vvv',
        '...1.....2...',
        '......K..2...',
        '...4.....2...',
        'vvv4333332vvv',
        'vvv.......vvv',
      ],
    },
    {
      id: 'open-shaft', types: ['normal', 'path'], floors: [2, 2], size: [1, 2], weight: 5, height: 7, ceiling: 'cave', ambiences: ['broken-tower', 'bell-gallery'], rows: [
        '.............',
        '.............',
        '.............',
        '..b.......b..',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
        'vvvvvvvvvvvvv',
        'v..vvvvvvv..v',
        'vvvvvvvvvvvvv',
        'v..vvvvvvv..v',
        'vvvvv...vvvvv',
        'vvvvv.K.vvvvv',
        'vvvvvvvvvvvvv',
      ],
    },
    {
      id: 'toppled-wall', types: ['normal', 'path'], floors: [2, 2], weight: 4, height: 7, ambiences: ['broken-tower', 'dust-loft'], rows: [
        '3...........3',
        '3vv11vvvvvvv3',
        '.vv11vvvvvvv.',
        '.............',
        '.............',
        '3323322223233',
        '_.........K._',
      ],
    },
  ],
};
