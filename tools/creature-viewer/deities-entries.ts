import type { ModelPart } from '../../src/enemies/types';
import type { DeityShow, Parts } from '../../src/sky/types';
import { PANDA_BODY, PANDA_HEAD, posePanda, type PandaPose } from '../../src/sky/creatures/deities/panda-model';
import * as pandaBefore from './deities-before/panda';
import { KOALA_MODEL, koalaProgress } from '../../src/sky/creatures/deities/koala-model';
import * as koalaBefore from './deities-before/koala';
import { ELEPHANT_BODY, ELEPHANT_HEAD, poseElephant } from '../../src/sky/creatures/deities/elephant-model';
import * as elephantBefore from './deities-before/elephant';
import { LION_BODY, LION_HEAD, poseLion, type LionPose } from '../../src/sky/creatures/deities/lion-model';
import * as lionBefore from './deities-before/lion';
import { HORSE_DEITY_PARTS, poseHorse, restPose } from '../../src/sky/creatures/deities/horse-model';
import * as horseBefore from './deities-before/horse';

export interface Shot { state?: string; t?: number; warning?: string | null; warn?: number; strike?: number; smile?: number; block?: number; fromX?: number; ratio?: number; still?: boolean }
export interface DeityEntry { list: readonly ModelPart[]; pose(parts: Parts, o: Shot, show: DeityShow): void }

const panda = (o: Shot): PandaPose => ({ core: o.state ?? 'Watching', tell: (o.warning ?? null) as PandaPose['tell'], u: o.warn ?? 0, still: !!o.still, won: o.state === 'Won' });

const lion = (o: Shot): LionPose => ({ ratio: o.ratio ?? 0, pose: null, state: o.state ?? 'Watching', stare: 0, blink: 0, yaw: 0, clock: o.t ?? 1 });

const horse = (o: Shot) => ({ ...restPose(), t: o.t ?? 1, head: o.state === 'Grazing' || o.state === 'Won' ? 0.55 : 0 });

export const DEITIES_AFTER: Record<string, DeityEntry> = {
  panda: { list: [...PANDA_BODY, ...PANDA_HEAD], pose: (parts, o, show) => posePanda(parts, o.ratio ?? 0, panda(o), o.t ?? 1, show) },
  koala: { list: [...KOALA_MODEL.body, ...KOALA_MODEL.head], pose: (parts, o, show) => koalaProgress(parts, o.ratio ?? 0, show) },
  elephant: { list: [...ELEPHANT_BODY, ...ELEPHANT_HEAD], pose: (parts, o, show) => poseElephant(parts, o.ratio ?? 0, null, show) },
  lion: { list: [...LION_BODY, ...LION_HEAD], pose: (parts, o, show) => poseLion(parts, lion(o), show) },
  horse: { list: HORSE_DEITY_PARTS, pose: (parts, o, show) => poseHorse(parts, null, { ...horse(o), yaw: show?.yaw ?? 0 }, o.ratio ?? 0, show) },
};
export const DEITIES_BEFORE: Record<string, DeityEntry> = {
  panda: { list: [...pandaBefore.PANDA_BODY, ...pandaBefore.PANDA_HEAD], pose: (parts, o) => pandaBefore.posePanda(parts, o.ratio ?? 0, panda(o), o.t ?? 1) },
  koala: { list: [...koalaBefore.KOALA_MODEL.body, ...koalaBefore.KOALA_MODEL.head], pose: (parts, o) => koalaBefore.koalaProgress(parts, o.ratio ?? 0) },
  elephant: { list: [...elephantBefore.ELEPHANT_BODY, ...elephantBefore.ELEPHANT_HEAD], pose: (parts, o) => elephantBefore.poseElephant(parts, o.ratio ?? 0, null) },
  lion: { list: [...lionBefore.LION_BODY, ...lionBefore.LION_HEAD], pose: (parts, o) => lionBefore.poseLion(parts, lion(o)) },
  horse: { list: horseBefore.HORSE_DEITY_PARTS, pose: (parts, o) => horseBefore.poseHorse(parts, null, horse(o), o.ratio ?? 0) },
};

export const DEITY_MOVES: Record<string, readonly string[]> = {
  panda: ['toss', 'press', 'sit', 'yawn', 'shove', 'thicket', 'chew', 'peekaboo', 'tumble', 'cradle', 'dive', 'fade'],
  koala: ['let-go', 'leaf-drop', 'scent-mark', 'haze', 'hug', 'joey', 'bellow', 'sigh', 'lullaby', 'hold-fast', 'dive', 'fade'],
  elephant: ['trunk-spray', 'trunk-swat', 'mud-wallow', 'dust-bath', 'memory-stone', 'ear-fan', 'low-rumble', 'trumpet', 'heavy-water', 'trunk-lift', 'dive'],
  lion: ['roar', 'crosswind', 'long-grass', 'pounce', 'scrape', 'dusk-call', 'mane-flare', 'noon-sun', 'scruff-hold', 'dive'],
  horse: ['stamp', 'gust', 'send', 'dust', 'snort', 'leap', 'shake', 'gallop', 'wave', 'panic', 'snaking', 'fade'],
};
export const DEITY_STATES: Record<string, readonly string[]> = {
  panda: ['Recovering', 'Rallying', 'Napping', 'Won'],
  koala: ['Asleep', 'Stirring', 'Clinging', 'Dozing', 'Recovering', 'Rallying', 'Won'],
  elephant: ['Listening', 'Recovering', 'Rallying', 'Won'],
  lion: ['Basking', 'Pouncing', 'Scruffing', 'Glaring', 'Recovering', 'Rallying', 'Won'],
  horse: ['Grazing', 'Gentled', 'Leaping', 'Recovering', 'Rallying', 'Won'],
};
