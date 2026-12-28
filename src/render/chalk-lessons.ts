import type { Polarity } from '../combat/polarity';
import type { RoomKey } from '../content/book';
import type { PalToken } from '../content/palette';
import { t, type MessageKey } from '../i18n';
import type { Device } from '../input/bindings';
import { controlKey } from '../input/labels';
import { Sketch } from './chalk-sketch';
import { keycapLabelKey } from './panel-layout';
import type { BlockCell } from './dressing-plan';

export type Facing = 'N' | 'S' | 'E' | 'W';
export type Way = 'on' | 'back';
export interface ChalkState { readonly polarity: Polarity; readonly carrying: boolean }
export const CHALK_STATES: readonly ChalkState[] = [
  { polarity: 'positive', carrying: false }, { polarity: 'positive', carrying: true },
  { polarity: 'negative', carrying: false }, { polarity: 'negative', carrying: true },
];

export interface ChalkMark {
  readonly on: 'floor' | 'wall';
  readonly facing: Facing;
  readonly x: number; readonly y: number; readonly z: number;
  readonly w: number; readonly h: number;
  readonly clear?: readonly BlockCell[];
  readonly solid?: readonly BlockCell[];
  readonly broken?: readonly BlockCell[];
  readonly when?: (s: ChalkState) => boolean;
  readonly way?: Way;
  readonly tone?: PalToken;
  readonly lasting?: true;
  readonly sprite?: string;
  readonly draw: (s: Sketch, device: Device) => void;
}

type Draw = ChalkMark['draw'];
type Extra = Pick<ChalkMark, 'clear' | 'solid' | 'broken' | 'when' | 'way' | 'tone' | 'lasting' | 'sprite'>;

const floor = (facing: Facing, x: number, z: number, w: number, h: number, draw: Draw, extra: Extra = {}, y = 0): ChalkMark => ({ on: 'floor', facing, x, y, z, w, h, draw, ...extra });
const wall = (facing: Facing, x: number, y: number, z: number, w: number, h: number, draw: Draw, extra: Extra = {}): ChalkMark => ({ on: 'wall', facing, x, y, z, w, h, draw, ...extra });

const good: Extra = { when: s => s.polarity === 'positive' };
const bad: Extra = { when: s => s.polarity === 'negative' };
const full: Extra = { when: s => s.carrying };
const empty: Extra = { when: s => !s.carrying };

type Action = 'move' | 'jump' | 'cast' | 'polarity' | 'place' | 'bomb';
const ICONS: readonly Action[] = ['cast', 'jump', 'bomb'];
const label = (action: Action, device: Device) => device === 'touch' && ICONS.includes(action) ? `@${action}` : t(keycapLabelKey(action, device) as MessageKey);

const captioned = (key: MessageKey, action: Action, size = 0.3): Draw => (s, device) => {
  s.text(t(key), s.w / 2, s.h - size - 0.11, size).cap(label(action, device), s.w / 2, 0.2, size * 0.86);
};

const foot = (side: -1 | 1): Draw => s => {
  s.line([[0.25 + side * 0.03, 0.44], [0.25, 0.3]], 0.17).line([[0.25 - side * 0.01, 0.11], [0.25 - side * 0.01, 0.1]], 0.13);
};

const TURN: Readonly<Record<Facing, readonly [number, number]>> = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };

function trail(...legs: readonly (readonly [Facing, number, number, number])[]): ChalkMark[] {
  let n = 0;
  return legs.flatMap(([facing, x, z, steps]) => Array.from({ length: steps }, (_, i) => {
    const [dx, dz] = TURN[facing], side = n++ % 2 ? 1 : -1, d = i * 0.62;
    return floor(facing, x + dx * d - dz * side * 0.17, z + dz * d + dx * side * 0.17, 0.5, 0.56, foot(side), { sprite: `foot${side}` });
  }));
}

const spot: Draw = s => {
  s.dashes([[0.12, 0.12], [0.88, 0.12], [0.88, 0.88], [0.12, 0.88], [0.12, 0.12]], 0.16, 0.12, 0.08).cube(0.32, 0.32, 0.28);
};
const square = (facing: Facing, x: number, extra: Extra = {}): ChalkMark => floor(facing, x, 3.5, 1, 1, spot, { sprite: 'spot', ...extra }, -2);
const ghost = (facing: Facing, x: number): ChalkMark => square(facing, x, { clear: [{ x: Math.floor(x), y: -1, z: 3 }] });

const only = (way: Way, marks: readonly ChalkMark[]): ChalkMark[] => marks.map(m => ({ ...m, way }));

const GOLD = { tone: 'light.gold' } as const;
const SIGNPOST = { ...GOLD, lasting: true } as const;
const pointer = (dir: -1 | 1): Draw => s => {
  const y = s.h / 2, a = dir > 0 ? 0.2 : s.w - 0.2, b = dir > 0 ? s.w - 0.2 : 0.2;
  s.arrow([[a, y - 0.04], [(a + b) / 2, y + 0.05], [b, y]], Math.min(0.42, s.h * 0.45), 0.17);
};
const ahead: Draw = s => { s.arrow([[s.w / 2, 0.12], [s.w / 2, s.h - 0.12]], 0.36, 0.16); };

const breakMe: Draw = s => { s.burst(s.w / 2, 0.5, 1.2, 0.33, 0.15).text(t('chalk.break'), s.w / 2, 0.34, 0.33, 1.75, 0.08); };
const lines = (first: MessageKey, second: MessageKey, action: Action): Draw => (s, device) => {
  s.text(t(first), s.w / 2, 0.75, 0.19).text(t(second), s.w / 2, 0.49, 0.19).cap(label(action, device), s.w / 2, 0.17, 0.18);
};
const jump: Draw = (s, device) => {
  s.hop(0.15, 0.12, 0.72, 0.5, 0.36).text(t('chalk.jump'), 1.85, 0.6, 0.28, 1.9).cap(label('jump', device), 1.85, 0.18, 0.22, 1.5);
};
const take: Draw = s => { s.text(t('chalk.bring'), s.w / 2, s.h - 0.46, 0.28); };
const leap: Draw = (s, device) => {
  s.hop(0.45, 0.35, 0.45, 1.65, 0).text(t('chalk.jump'), 1.5, 1.05, 0.32, 1.6).cap(label('jump', device), 1.5, 0.5, 0.26, 1.2);
};

const ledge = (x: number): readonly BlockCell[] => [2, 3, 4].map(z => ({ x, y: 1, z }));

const mending = (facing: 'N' | 'S', z: number, turn: number): ChalkMark[] => [
  floor(facing, turn > 0 ? 5.26 : 7.78, z, 2.5, 1.7, s => {
    s.cube(0.2, 0.75, 0.5).arrow([[1.08, 1], [1.55, 1]]).bolt(1.3, 1.38, 0.22);
    for (const [x, y, d] of [[1.7, 0.75, 0.2], [2.02, 1.12, 0.17], [2.15, 0.7, 0.15]] as const) s.cube(x, y, d);
    s.text(t('chalk.breaks'), 1.25, 0.24, 0.24, 2.2);
  }),
  floor(facing, turn > 0 ? 7.78 : 5.26, z, 2.5, 1.7, s => {
    s.arrow([[0.3, 1], [0.95, 1]]).sun(0.62, 1.38, 0.24).cube(1.3, 0.75, 0.5).text(t('chalk.heals'), 1.25, 0.24, 0.24, 2.2);
  }),
];

const lock = (facing: 'E' | 'W', x: number): ChalkMark[] => {
  const left = facing === 'W' ? 1 : 6, right = facing === 'W' ? 6 : 1;
  return [
    wall(facing, x, 1, left, 2, 2, s => { s.bomb(0.85, 0.75, 0.5); }),
    wall(facing, x, 0, left, 2, 1, captioned('chalk.turn', 'polarity', 0.24), good),
    wall(facing, x, 0, left, 2, 1, captioned('chalk.bomb', 'bomb', 0.28), bad),
    wall(facing, x, 1, right, 2, 2, s => { s.key(0.9, 1, 0.5); }),
    wall(facing, x, 0, right, 2, 1, s => { s.text(t('chalk.key'), 1, 0.52, 0.28); }),
    wall(facing, x, 3, 3.5, 3, 1, s => { s.text(t('chalk.open'), 1.5, 0.3, 0.42, 2.6, 0.09); }),
  ];
};

const LESSONS: Readonly<Partial<Record<RoomKey, readonly ChalkMark[]>>> = {
  'roots-hall': [
    floor('S', 6.5, 5.5, 3, 1, (s, device) => {
      s.text(t('chalk.walk'), 0.75, 0.68, 0.24, 1.3).cap(label('move', device), 0.75, 0.2, 0.22, 1.1);
      s.text(t('chalk.look'), 2.25, 0.68, 0.24, 1.3).cap(t(device === 'touch' ? 'chalk.drag' : controlKey('look', device)), 2.25, 0.2, 0.22, 1.1);
    }),
    ...trail(['W', 5.7, 3.5, 5]),
    floor('W', 1.3, 3.5, 2.6, 1.2, s => { s.text(t('chalk.sign'), 1.3, 0.2, 0.22); }),
    floor('W', 1, 3.5, 1.4, 1.1, ahead, SIGNPOST),
    wall('S', 2, 3.2, 0, 2.6, 0.9, pointer(-1), SIGNPOST),
    wall('N', 2, 4.02, 7, 2.6, 0.9, pointer(1), SIGNPOST),
    wall('E', 0, 2, 0.9, 1.7, 1, pointer(-1), SIGNPOST),
    wall('E', 0, 2, 6.1, 1.7, 1, pointer(1), SIGNPOST),
  ],
  'roots-gift': [
    ...trail(['W', 12.2, 3.5, 4]),
    floor('W', 9.1, 3.5, 0.98, 1.1, ahead, GOLD),
    ...trail(['N', 6.5, 1.7, 3]),
  ],
  'roots-spring': trail(['N', 6.5, 6.6, 2], ['N', 6.5, 1.4, 2]),
  'roots-crates': trail(['N', 6.5, 6.6, 11]),
  'roots-seal': [
    ...only('on', [...lock('W', 9), ...trail(['N', 6.5, 6.6, 4], ['E', 7, 3.5, 2])]),
    ...only('back', [...lock('E', 10), ...trail(['S', 6.5, 4, 4])]),
  ],
  'roots-bridge': [
    ...only('on', [
      floor('E', 0.5, 3.5, 2.8, 0.96, captioned('chalk.edge', 'place', 0.25), full),
      floor('E', 0.5, 3.5, 2.8, 0.96, take, empty),
      ...[1.5, 2.5, 8.5, 9.5].map(x => ghost('E', x)),
      ...[4, 11].map(x => floor('E', x, 3.5, 2.4, 1.9, leap, { sprite: 'leap' }, -2)),
      ...trail(['E', 5.3, 3.5, 3]),
    ]),
    ...only('back', [
      floor('W', 12.5, 3.5, 2.8, 0.96, captioned('chalk.edge', 'place', 0.25), full),
      floor('W', 12.5, 3.5, 2.8, 0.96, take, empty),
      ...[11.5, 10.5, 4.5, 3.5].map(x => ghost('W', x)),
      ...[9, 2].map(x => floor('W', x, 3.5, 2.4, 1.9, leap, { sprite: 'leap' }, -2)),
      ...trail(['W', 7.5, 3.5, 3]),
    ]),
  ],
  'roots-pit': [
    ...only('on', [
      square('E', 4.5),
      floor('E', 3, 3.5, 2.8, 1.8, captioned('chalk.place', 'place', 0.34), full, -2),
      floor('E', 3, 3.5, 2.8, 1.8, take, empty, -2),
      wall('W', 5, -1, 3.5, 3, 1, jump),
      ...trail(['S', 6.5, 4, 4]),
    ]),
    ...only('back', [
      ...trail(['N', 6.5, 6.6, 3], ['W', 6.3, 3.5, 2]),
      square('W', 2.5),
      floor('W', 4, 3.5, 2.8, 1.8, captioned('chalk.place', 'place', 0.34), full, -2),
      floor('W', 4, 3.5, 2.8, 1.8, take, empty, -2),
      wall('E', 2, -1, 3.5, 3, 1, jump),
    ]),
  ],
  'roots-mend': [
    ...only('on', [...mending('S', 1.9, -1), floor('S', 6.5, 0.5, 2.2, 0.95, captioned('chalk.switch', 'polarity', 0.26))]),
    ...only('back', [...mending('N', 5, 1), floor('N', 6.5, 6.48, 2.2, 0.95, captioned('chalk.switch', 'polarity', 0.26))]),
  ],
  'roots-dig': [
    ...only('on', [
      wall('N', 6.5, 2, 1, 3, 1, breakMe),
      wall('N', 6.5, 1, 1, 3, 1, lines('chalk.bad', 'chalk.negative', 'polarity'), good),
      wall('N', 6.5, 1, 1, 3, 1, lines('chalk.shoot', 'chalk.negative', 'cast'), bad),
      ...trail(['S', 6.5, 2.4, 7]),
    ]),
    ...only('back', [wall('S', 6.5, 1, 2, 3, 1, breakMe), ...trail(['N', 6.5, 6.4, 6])]),
  ],
  'roots-step': [
    ...only('on', [
      wall('E', 4, 1, 3.5, 3, 1, breakMe),
      wall('E', 4, 0, 3.5, 3, 1, jump, { broken: ledge(3) }),
      ...trail(['S', 6.5, 0.4, 4], ['W', 6.1, 3.5, 3]),
    ]),
    ...only('back', [
      wall('W', 3, 1, 3.5, 3, 1, breakMe),
      wall('W', 3, 0, 3.5, 3, 1, lines('chalk.bad', 'chalk.negative', 'polarity'), { ...good, solid: ledge(3) }),
      wall('W', 3, 0, 3.5, 3, 1, lines('chalk.shoot', 'chalk.negative', 'cast'), { ...bad, solid: ledge(3) }),
      wall('W', 3, 0, 3.5, 3, 1, jump, { broken: ledge(3) }),
      ...trail(['N', 6.5, 2.4, 4]),
    ]),
  ],
};

export const chalkLesson = (key: RoomKey): readonly ChalkMark[] => LESSONS[key] ?? [];

export const chalkLasts = (key: RoomKey): boolean => chalkLesson(key).some(m => m.lasting);

export interface Spare { readonly x: number; readonly z: number }
const SPARES: Readonly<Partial<Record<RoomKey, Readonly<Record<Way, readonly Spare[]>>>>> = {
  'roots-pit': { on: [{ x: 1, z: 3.5 }], back: [{ x: 6.5, z: 4.4 }] },
  'roots-bridge': {
    on: [{ x: 0.5, z: 2.5 }, { x: 0.5, z: 4.5 }, { x: 6.5, z: 2.5 }, { x: 6.5, z: 4.5 }],
    back: [{ x: 12.5, z: 2.5 }, { x: 12.5, z: 4.5 }, { x: 6.5, z: 2.5 }, { x: 6.5, z: 4.5 }],
  },
};
export const spareBlocks = (key: RoomKey, way: Way): readonly Spare[] => SPARES[key]?.[way] ?? [];
