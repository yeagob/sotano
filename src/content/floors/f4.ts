import type { FloorDesign } from './types';

export const FLOOR_4: FloorDesign = {
  floor: 4,
  ambiences: [
    {
      key: 'treasury', wall: 'ashlar', floor: 'palestone', trim: 'ashlar', base: 'ashlar',
      post: { material: 'solarglass', every: 4 },
      patch: { material: 'ashlar', share: 0.3 },
      props: [{ kind: 'chain', share: 0.03 }],
    },
    {
      key: 'quarry', wall: 'stone', floor: 'rubble', trim: 'ashlar', base: 'deepstone', ceiling: 'deepstone',
      patch: { material: 'stone', share: 0.35 },
      props: [{ kind: 'stalactite', share: 0.06 }, { kind: 'root', share: 0.015 }],
    },
    {
      key: 'scales', wall: 'slate', floor: 'ashlar', trim: 'palestone', base: 'palestone', ceiling: 'slate',
      patch: { material: 'slate', share: 0.2 },
      props: [{ kind: 'chain', share: 0.08 }],
    },
  ],
  rooms: [],
};
