// Exterior projections are spawned by a territory, never by the dungeon's roster or its RNG.
import { pal } from '../palette';
import { TX, type EnemyDef, type ModelPart } from '../../enemies/types';

export type MountainSpecies = 'mountain-goat' | 'golden-eagle';
const colors = {
  fur: pal('mountain.goat.fur'),
  shade: pal('mountain.goat.shade'),
  ruff: pal('mountain.goat.ruff'),
  cream: pal('mountain.goat.cream'),
  hoof: pal('mountain.goat.hoof'),
  horn: pal('mountain.goat.horn'),
  hornCut: pal('mountain.goat.hornCut'),
  umber: pal('mountain.eagle.umber'),
  flight: pal('mountain.eagle.flight'),
  covert: pal('mountain.eagle.covert'),
  nape: pal('mountain.eagle.nape'),
  beak: pal('mountain.eagle.beak'),
  eye: pal('mountain.wildlife.eye'),
} as const;
const box = (size: [number, number, number], pos: [number, number, number], color: number,
  extra: Partial<Pick<ModelPart, 'parent' | 'name' | 'rot' | 'glow'>> = {}): ModelPart => ({
  size: size.map(x => x * TX) as ModelPart['size'], pos: pos.map(x => x * TX) as ModelPart['pos'], color, ...extra,
});
const territory = { name: 'mountain-territory', update() {} };
const sides = [-1, 1] as const;

export const MOUNTAIN_GOAT: EnemyDef = {
  id: 'mountain-goat', kind: 'projection', name: 'Mountain goat', pattern: 'Holding its own ground',
  hp: 15, size: [0.46, 1.58], barOffset: .46, speed: 2, contactDamage: 0, minFloor: 0, cost: 0, behaviour: territory, swells: false,
  model: [
    // Narrow underside and raised saddle overlap inside the mass but do not share exposed side faces.
    box([10, 8, 15.8], [0, 14.4, -2], colors.fur, {name:'goat-torso'}),
    box([9.64, 3.8, 10.8], [0, 8.78, -1.5], colors.ruff, {name:'goat-belly'}),
    box([11, 10, 6], [0, 14, 4], colors.ruff),
    box([8.9, 1.48, 7.8], [0, 18.52, -3], colors.shade, {name:'goat-saddle'}),
    box([4, 3, 5], [0, 15, -12], colors.shade, {rot: [-.28, 0, 0]}),
    box([6, 7, 7], [0, 18, 8], colors.fur, {name: 'goat-nape', rot:[-.25,0,0]}),
    box([6, 6, 7], [0, 2, 4], colors.cream, {name: 'goat-skull', parent: 'goat-nape'}),
    box([5, 3, 5], [0, -1, 5], colors.ruff, {parent: 'goat-skull'}),
    box([3.5, 1.9, 1.2], [0, -.26, 7.7], colors.hoof, {parent: 'goat-skull'}),
    box([2.5, 4.3, 2], [0, -3, 5.2], colors.shade, {parent: 'goat-skull', rot:[-.3,0,0]}),
    ...sides.flatMap((s, side) => [
      box([5, 1.9, 2.4], [s * 4.3, 1.55, .1], colors.ruff, {parent: 'goat-skull', rot:[0, s*.38, s*.24]}),
      box([1.2, 1.35, 1.3], [s * 2.6, .95, 4.9], colors.eye, {parent:'goat-skull',glow:true,name:'tell'}),
      box([2.05, 5.5, 2.55], [s * 2.15, 3.65, .1], colors.horn, {parent:'goat-skull',rot:[-.30,0,-s*.13]}),
      box([1.8, 4.5, 2.15], [s * 2.9, 6.85, -1.7], colors.hornCut, {parent:'goat-skull',rot:[-.58,0,-s*.11]}),
      box([1.45, 4.5, 1.85], [s * 3.35, 8.95, -4.1], colors.horn, {parent:'goat-skull',rot:[-1.11,0,s*.14]}),
      box([1.15, 2.7, 1.55], [s * 3.25, 8.5, -6.8], colors.hornCut, {parent:'goat-skull',rot:[-2.0,0,s*.20]}),
      ...[-1,1].flatMap((f, front) => {
        const name = 'goat-hoof-' + (side*2+front);
        return [
          box([2.9, 5.5, 3.1], [s * 3.1, 7.8, f * 5.15 - 2], colors.fur, {name}),
          box([2.05, 4.3, 2.0], [0, -3.2, f*.4], colors.cream, {parent:name,rot:[f*.24,0,0]}),
          box([3.0, 2.25, 3.1], [0, -6.95, f*.35 + .35], colors.hoof, {parent:name}),
          box([.38, 1.8, .38], [0, -6.9, f*.35 + 1.9], colors.shade, {parent:name}),
        ];
      }),
    ]),
  ],
};

export const GOLDEN_EAGLE: EnemyDef = {
  id: 'golden-eagle', kind: 'projection', name: 'Golden eagle', pattern: 'The wind has a voice',
  hp: 12, size: [.45, .8], speed: 3, contactDamage: 0, minFloor: 0, cost: 0, behaviour: territory, swells: false,
  model: [
    box([8, 8, 12], [0, 6, 0], colors.umber),
    box([6, 5, 12], [0, 3.6, -1], colors.covert),
    box([7, 8, 7.5], [0, 8.2, 6], colors.nape),
    box([5.9, 4.9, 5.6], [0, 9.7, 8], colors.umber),
    box([3.8, 2.35, 4.6], [0, 8.8, 11.6], colors.beak),
    box([2.8, 3.8, 1.8], [0, 7.45, 13.4], colors.beak),
    box([2.3, 1.55, 1.4], [0, 5.97, 13.7], colors.flight),
    ...sides.flatMap(s => {
      const wing = s < 0 ? 'eagle-wing-left' : 'eagle-wing-right';
      return [
        box([7.5, 2.7, 8.8], [s * 5.1, 7.65, .2], colors.umber, {name:wing}),
        box([8.3, 2.55, 6.3], [s * 6.05, -.15, -.4], colors.covert, {parent:wing,rot:[0,-s*.1,0]}),
        box([7.9, 2.0, 4.5], [s * 13.15, -.1, -2.0], colors.umber, {parent:wing,rot:[0,-s*.20,0]}),
        ...[0,1,2,3].map(i => box([2.15, 1.35, 9.9 - i*.65], [s * (12.8+i*2.15), -.45, -5.0 - i*.75],
          i === 3 ? colors.covert : colors.flight, {parent:wing,rot:[0,-s*(.22+i*.17),0]})),
        box([.75, 1.35, 1.55], [s * 3.05, 9.85, 9.5], colors.eye, {name:'tell',glow:true}),
        box([1.55, .85, 3.0], [s * 3.1, 10.5, 10.2], colors.flight, {rot:[-.18,0,0]}),
        box([1.55, 1.5, 3.0], [s*2.25, 1.7, 2.1], colors.beak),
      ];
    }),
    ...[-2,-1,0,1,2].map(i => box([2.35, 1.25, 8.5 - Math.abs(i)*.45], [i*1.95, 5.3, -9.05], Math.abs(i) < 2 ? colors.umber : colors.flight,
      {rot:[-.11,-i*.17,0]})),
  ],
};

export const MOUNTAIN_WILDLIFE = { 'mountain-goat': MOUNTAIN_GOAT, 'golden-eagle': GOLDEN_EAGLE } as const;
