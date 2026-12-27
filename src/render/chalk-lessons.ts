import type { Polarity } from '../combat/polarity';
import type { RoomKey } from '../content/book';
import { t, type MessageKey } from '../i18n';
import type { Device } from '../input/bindings';
import { controlKey } from '../input/labels';
import { Sketch } from './chalk-sketch';
import { keycapLabelKey } from './panel-layout';
import type { BlockCell } from './dressing-plan';

export type Facing = 'N' | 'S' | 'E' | 'W';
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
  readonly sprite?: string;
  readonly draw: (s: Sketch, device: Device) => void;
}

type Draw = ChalkMark['draw'];
type Extra = Pick<ChalkMark, 'clear' | 'solid' | 'broken' | 'when' | 'sprite'>;

const floor = (facing: Facing, x: number, z: number, w: number, h: number, draw: Draw, extra: Extra = {}, y = 0): ChalkMark => ({ on: 'floor', facing, x, y, z, w, h, draw, ...extra });
const wall = (facing: Facing, x: number, y: number, z: number, w: number, h: number, draw: Draw, extra: Extra = {}): ChalkMark => ({ on: 'wall', facing, x, y, z, w, h, draw, ...extra });

const good: Extra = { when: s => s.polarity === 'positive' };
const bad: Extra = { when: s => s.polarity === 'negative' };
const full: Extra = { when: s => s.carrying };
const empty: Extra = { when: s => !s.carrying };

type Action = 'move' | 'jump' | 'cast' | 'polarity' | 'place' | 'bomb';
const label = (action: Action, device: Device) => t(keycapLabelKey(action, device) as MessageKey);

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
const ghost = (x: number): ChalkMark => floor('W', x, 3.5, 1, 1, spot, { sprite: 'spot', clear: [{ x: Math.floor(x), y: -1, z: 3 }] }, -2);

const LEDGE: readonly BlockCell[] = [2, 3, 4].map(z => ({ x: 3, y: 1, z }));

const LESSONS: Readonly<Partial<Record<RoomKey, readonly ChalkMark[]>>> = {
  'roots-hall': [
    floor('S', 6.5, 5.5, 3, 1, (s, device) => {
      s.text(t('chalk.walk'), 0.75, 0.68, 0.24, 1.3).cap(label('move', device), 0.75, 0.2, 0.22, 1.1);
      s.text(t('chalk.look'), 2.25, 0.68, 0.24, 1.3).cap(t(device === 'touch' ? 'chalk.drag' : controlKey('look', device)), 2.25, 0.2, 0.22, 1.1);
    }),
    ...trail(['E', 7.4, 3.5, 6]),
    floor('E', 12, 3.5, 2.6, 1.8, s => {
      s.arrow([[1.3, 0.62], [1.32, 1.1], [1.3, 1.7]], 0.3, 0.09).text(t('chalk.sign'), 1.3, 0.2, 0.22);
    }),
  ],
  'roots-step': [
    wall('W', 3, 1, 3.5, 3, 1, s => { s.burst(1.5, 0.5, 1.2, 0.33, 0.15).text(t('chalk.break'), 1.5, 0.34, 0.33, 1.75, 0.08); }),
    wall('W', 3, 0, 3.5, 3, 1, captioned('chalk.bad', 'polarity', 0.28), { ...good, solid: LEDGE }),
    wall('W', 3, 0, 3.5, 3, 1, captioned('chalk.shoot', 'cast', 0.28), { ...bad, solid: LEDGE }),
    wall('W', 3, 0, 3.5, 3, 1, (s, device) => {
      s.hop(0.15, 0.12, 0.72, 0.5, 0.36).text(t('chalk.jump'), 1.85, 0.6, 0.28, 1.9).cap(label('jump', device), 1.85, 0.18, 0.22, 1.5);
    }, { broken: LEDGE }),
    ...trail(['N', 6.5, 2.4, 4]),
  ],
  'roots-dig': [
    wall('S', 6.5, 1, 2, 3, 2, s => {
      s.text(t('chalk.break'), 1.5, 1.32, 0.42, 2.6, 0.09).crack(1.5, 0.62, 0.56);
    }),
    wall('S', 6.5, 0, 2, 3, 1, captioned('chalk.bad', 'polarity', 0.28), good),
    wall('S', 6.5, 0, 2, 3, 1, captioned('chalk.shoot', 'cast', 0.28), bad),
    ...trail(['N', 6.5, 6.4, 6]),
  ],
  'roots-mend': [
    floor('N', 5.2, 5, 2.5, 1.7, s => {
      s.cube(0.2, 0.75, 0.5).arrow([[1.08, 1], [1.55, 1]]).bolt(1.3, 1.38, 0.22);
      for (const [x, y, d] of [[1.7, 0.75, 0.2], [2.02, 1.12, 0.17], [2.15, 0.7, 0.15]] as const) s.cube(x, y, d);
      s.text(t('chalk.breaks'), 1.25, 0.24, 0.24, 2.2);
    }),
    floor('N', 7.8, 5, 2.5, 1.7, s => {
      s.arrow([[0.3, 1], [0.95, 1]]).sun(0.62, 1.38, 0.24).cube(1.3, 0.75, 0.5).text(t('chalk.heals'), 1.25, 0.24, 0.24, 2.2);
    }),
    floor('N', 6.5, 6.48, 2.2, 0.95, captioned('chalk.switch', 'polarity', 0.26)),
  ],
  'roots-pit': [
    ...trail(['W', 6.8, 3.5, 3]),
    floor('W', 2.5, 3.5, 1, 1, spot, { sprite: 'spot' }, -2),
    floor('W', 4, 3.5, 2.8, 1.8, captioned('chalk.place', 'place', 0.34), full, -2),
    floor('W', 4, 3.5, 2.8, 1.8, s => { s.text(t('chalk.bring'), 1.4, 0.7, 0.3).arrow([[1.4, 1.15], [1.4, 1.7]], 0.2); }, empty, -2),
    wall('E', 2, -1, 3.5, 3, 1, (s, device) => {
      s.hop(0.15, 0.12, 0.72, 0.5, 0.36).text(t('chalk.jump'), 1.85, 0.62, 0.28, 1.9).cap(label('jump', device), 1.85, 0.16, 0.22, 1.5);
    }),
  ],
  'roots-bridge': [
    floor('W', 12.5, 3.5, 2.8, 0.96, captioned('chalk.edge', 'place', 0.25), full),
    floor('W', 12.5, 3.5, 2.8, 0.96, s => { s.text(t('chalk.bring'), 1.4, 0.32, 0.3); }, empty),
    ...[11.5, 10.5, 4.5, 3.5].map(ghost),
    ...[9, 2].map(x => floor('W', x, 3.5, 2.4, 1.9, (s, device) => {
      s.hop(0.45, 0.35, 0.45, 1.65, 0).text(t('chalk.jump'), 1.5, 1.05, 0.32, 1.6).cap(label('jump', device), 1.5, 0.5, 0.26, 1.2);
    }, { sprite: 'leap' }, -2)),
    ...trail(['W', 7.5, 3.5, 4]),
  ],
  'roots-seal': [
    wall('E', 10, 1, 3.5, 3, 2, s => { s.bomb(1.35, 0.9, 0.5).crack(0.35, 1.6, 0.28).crack(2.6, 0.5, 0.28); }),
    wall('E', 10, 0, 3.5, 3, 1, captioned('chalk.bad', 'polarity', 0.28), good),
    wall('E', 10, 0, 3.5, 3, 1, captioned('chalk.bomb', 'bomb', 0.28), bad),
    floor('W', 10.6, 3.5, 1, 1, s => { s.arc(0.5, 0.5, 0.42, 0.42, 0, Math.PI * 2, 0.08).bomb(0.43, 0.4, 0.18); }),
    floor('W', 12.1, 3.5, 2.6, 1.6, s => { s.arrow([[1.3, 0.95], [1.3, 0.1]], 0.28, 0.09).text(t('chalk.away'), 1.3, 1.12, 0.28); }, bad),
    ...trail(['S', 6.5, 3.6, 5]),
  ],
  'roots-crates': trail(['S', 6.5, 0.4, 11]),
  'roots-spring': trail(['S', 6.5, 0.4, 2], ['S', 6.5, 5.6, 2]),
  'roots-gift': trail(['E', 9.6, 3.5, 5]),
};

export const chalkLesson = (key: RoomKey): readonly ChalkMark[] => LESSONS[key] ?? [];
