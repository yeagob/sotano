import type { FloorDesign } from './types';

export const FLOOR_9: FloorDesign = {
  floor: 9,
  ambiences: [
    {
      key: 'frozen-lake', wall: 'ashlar', floor: 'ashlar', trim: 'ashlar', base: 'ice', ceiling: 'ashlar',
      patch: { material: 'ice', share: 0.25 },
      props: [{ kind: 'icicle', share: 0.14 }],
    },
    {
      key: 'blue-heart', wall: 'deepstone', floor: 'stone', trim: 'ice', base: 'ice', ceiling: 'deepstone', pillar: 'ice',
      post: { material: 'ice', every: 3 },
      patch: { material: 'ice', share: 0.35 },
      props: [{ kind: 'crystal', share: 0.09 }, { kind: 'icicle', share: 0.08 }],
    },
    {
      key: 'buried-ember', wall: 'darkbrick', floor: 'deepstone', trim: 'obsidian', base: 'obsidian', ceiling: 'deepstone',
      patch: { material: 'solarglass', share: 0.12 },
      props: [{ kind: 'stalactite', share: 0.05 }, { kind: 'crystal', share: 0.05 }],
    },
  ],
  rooms: [
    {
      id: 'ember-under-ice', types: ['normal'], floors: [9, 9], height: 9, ambiences: ['buried-ember', 'frozen-lake'], nooks: [[0, 6, 5]], rows: [
        '4321......zzz',
        'zLLz.....zLLz',
        '.LL..z.z..LL.',
        '......K......',
        '.LL..z.z..LL.',
        'zLLz.....zLLz',
        '5zz.......zzz',
      ],
      layers: [
        {
          y: 4, rows: [
            '.............',
            'b............',
            'b............',
            'b............',
            'b............',
            'b............',
            '.............',
          ],
        },
      ],
    },
  ],
};
