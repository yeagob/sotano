import type { FloorDesign } from './types';

export const FLOOR_8: FloorDesign = {
  floor: 8,
  ambiences: [
    {
      key: 'dry-ditch', wall: 'loam', floor: 'rubble', trim: 'flagstone', base: 'rubble', ceiling: 'loam',
      patch: { material: 'loam', share: 0.35 },
      props: [{ kind: 'stalactite', share: 0.07 }],
    },
    {
      key: 'masks', wall: 'palestone', floor: 'flagstone', trim: 'obsidian', base: 'obsidian', ceiling: 'darkbrick', pillar: 'obsidian',
      post: { material: 'obsidian', every: 4 },
      props: [{ kind: 'chain', share: 0.04 }],
    },
    {
      key: 'frostline', wall: 'stone', floor: 'stone', trim: 'ashlar', base: 'ice', ceiling: 'stone',
      patch: { material: 'ice', share: 0.2 },
      props: [{ kind: 'icicle', share: 0.12 }],
    },
  ],
  rooms: [
    {
      id: 'sinking-steps', types: ['normal', 'path'], floors: [8, 8], size: [2, 1], height: 9, ceiling: 'vault-x', ambiences: ['frostline', 'dry-ditch'], nooks: [[27, 3, -3], [27, 0, 5]], rows: [
        '.............12344vv44vv4455',
        '....zz.zz....12344vvvvvvvvvv',
        '....zz.zz....12344vvvvvvvvvv',
        '.............12344v4v3v2v1vv',
        '....zz.zz....12344vvvvvvvvvv',
        '....zz.zz....#####vvvvvvvvvv',
        '.............21__=vvvvvvvvvv',
      ],
    },
  ],
};
