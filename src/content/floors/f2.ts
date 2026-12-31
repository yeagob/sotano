import type { FloorDesign } from './types';

export const FLOOR_2: FloorDesign = {
  floor: 2,
  ambiences: [
    {
      key: 'broken-tower', wall: 'rubble', floor: 'rubble', trim: 'palestone', base: 'stone',
      post: { material: 'palestone', every: 5 },
      patch: { material: 'stone', share: 0.25 },
      props: [{ kind: 'stalactite', share: 0.04 }, { kind: 'root', share: 0.03 }],
    },
    {
      key: 'bell-gallery', wall: 'stone', floor: 'flagstone', trim: 'palestone', base: 'palestone', ceiling: 'flagstone',
      patch: { material: 'rubble', share: 0.2 },
      props: [{ kind: 'chain', share: 0.05 }],
    },
    {
      key: 'dust-loft', wall: 'brick', floor: 'fencewood', trim: 'loam', base: 'loam', ceiling: 'fencewood',
      patch: { material: 'rubble', share: 0.3 },
      props: [{ kind: 'root', share: 0.05 }],
    },
  ],
  rooms: [],
};
