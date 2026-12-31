import type { FloorDesign } from './types';

export const FLOOR_1: FloorDesign = {
  floor: 1,
  ambiences: [
    {
      key: 'cellar', wall: 'brick', floor: 'flagstone', trim: 'brick', base: 'flagstone', ceiling: 'loam',
      patch: { material: 'loam', share: 0.18 },
      props: [{ kind: 'root', share: 0.05 }],
    },
    {
      key: 'larder', wall: 'loam', floor: 'brick', trim: 'flagstone', base: 'rubble', ceiling: 'loam',
      patch: { material: 'loam', share: 0.3 },
      props: [{ kind: 'root', share: 0.08 }, { kind: 'fern', share: 0.05 }],
    },
    {
      key: 'waiting-hall', wall: 'palestone', floor: 'brick', trim: 'palestone', base: 'brick', ceiling: 'brick',
      post: { material: 'brick', every: 4 },
      patch: { material: 'moss', share: 0.14 },
      props: [{ kind: 'fern', share: 0.05 }],
    },
  ],
  rooms: [],
};
