import type { FloorDesign } from './types';

export const FLOOR_7: FloorDesign = {
  floor: 7,
  ambiences: [
    {
      key: 'scorched-bank', wall: 'deepstone', floor: 'flagstone', trim: 'obsidian', base: 'obsidian', ceiling: 'deepstone',
      patch: { material: 'solarglass', share: 0.06 },
      props: [{ kind: 'stalactite', share: 0.08 }],
    },
    {
      key: 'steam-baths', wall: 'wetbrick', floor: 'ashlar', trim: 'ashlar', base: 'ashlar', ceiling: 'wetbrick',
      patch: { material: 'wetbrick', share: 0.25 },
      props: [{ kind: 'stalactite', share: 0.05 }, { kind: 'fern', share: 0.03 }],
    },
    {
      key: 'glass-wood', wall: 'meteorglass', floor: 'stone', trim: 'meteorglass', base: 'deepstone', ceiling: 'deepstone', pillar: 'meteorglass',
      patch: { material: 'meteorglass', share: 0.2 },
      props: [{ kind: 'crystal', share: 0.08 }],
    },
  ],
  rooms: [
    {
      id: 'two-waters', types: ['normal', 'path'], floors: [7, 7], size: [1, 2], height: 9, ceiling: 'cave', ambiences: ['steam-baths', 'glass-wood'], nooks: [[10, 13, 2], [2, 13, 2]], rows: [
        '.............',
        '...ww...ll...',
        '...ww...ll...',
        '.............',
        '...ww...ll...',
        '...ww...ll...',
        '.............',
        '.............',
        '.............',
        'WWWWWo.oLLLLL',
        'WWWWWo.oLLLLL',
        'WWrWWo.oLL1LL',
        'WWWWWo.oLLLLL',
        'WW2WWo.oLL2LL',
        'WWWWW...LLLLL',
        'WWWWW333LLLLL',
      ],
    },
  ],
};
