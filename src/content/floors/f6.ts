import type { FloorDesign } from './types';

export const FLOOR_6: FloorDesign = {
  floor: 6,
  ambiences: [
    {
      key: 'rampart', wall: 'darkbrick', floor: 'slate', trim: 'darkbrick', base: 'obsidian',
      post: { material: 'obsidian', every: 5 },
      patch: { material: 'darkbrick', share: 0.2 },
      props: [{ kind: 'chain', share: 0.04 }],
    },
    {
      key: 'burnt-street', wall: 'stone', floor: 'flagstone', trim: 'darkbrick', base: 'darkbrick', ceiling: 'deepstone',
      post: { material: 'fencewood', every: 4 },
      patch: { material: 'rubble', share: 0.3 },
      props: [{ kind: 'chain', share: 0.03 }],
    },
    {
      key: 'foundry', wall: 'deepstone', floor: 'stone', trim: 'solarglass', base: 'solarglass', ceiling: 'deepstone', pillar: 'darkbrick',
      patch: { material: 'deepstone', share: 0.25 },
      props: [{ kind: 'chain', share: 0.09 }],
    },
  ],
  rooms: [],
};
