import type { FloorDesign } from './types';

export const FLOOR_5: FloorDesign = {
  floor: 5,
  ambiences: [
    {
      key: 'bog', wall: 'rubble', floor: 'loam', trim: 'rubble', base: 'moss', ceiling: 'loam',
      patch: { material: 'moss', share: 0.35 },
      props: [{ kind: 'root', share: 0.005 }, { kind: 'fern', share: 0.08 }],
    },
    {
      key: 'sunken-garden', wall: 'wetbrick', floor: 'ashlar', trim: 'palestone', base: 'palestone', ceiling: 'wetbrick',
      post: { material: 'palestone', every: 5 },
      patch: { material: 'moss', share: 0.3 },
      props: [{ kind: 'fern', share: 0.1 }],
    },
    {
      key: 'ember-bank', wall: 'darkbrick', floor: 'deepstone', trim: 'slate', base: 'slate',
      patch: { material: 'darkbrick', share: 0.25 },
      props: [{ kind: 'stalactite', share: 0.06 }],
    },
  ],
  rooms: [],
};
