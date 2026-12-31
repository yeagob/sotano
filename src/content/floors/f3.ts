import type { FloorDesign } from './types';

export const FLOOR_3: FloorDesign = {
  floor: 3,
  ambiences: [
    {
      key: 'cloister', wall: 'wetbrick', floor: 'ashlar', trim: 'wetbrick', base: 'ashlar', ceiling: 'slate',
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
      key: 'bathhouse', wall: 'palestone', floor: 'wetbrick', trim: 'palestone', base: 'wetbrick', ceiling: 'wetbrick',
      patch: { material: 'palestone', share: 0.25 },
      props: [{ kind: 'fern', share: 0.04 }],
    },
  ],
  rooms: [],
};
