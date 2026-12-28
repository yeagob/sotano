import type { MessageKey } from '../../i18n';
import { presenceBase } from './base';
import { vigilJoints, vigilLight, vigilMotion } from './vigil-light';

export const VIGIL = 'vigil';
export const VIGIL_NAME: MessageKey = 'presence.vigil.name';
export const VIGIL_SEAT = { x: 4.4, z: 6.5 } as const;
export const VIGIL_STUMP = 0.54;
export const VIGIL_REACH = 1.7;

export const VIGIL_WELCOME: readonly MessageKey[] = [
  'presence.vigil.welcome.1', 'presence.vigil.welcome.2', 'presence.vigil.welcome.3', 'presence.vigil.welcome.4',
];
export const VIGIL_FADES: readonly MessageKey[] = ['presence.vigil.fade.1', 'presence.vigil.fade.2', 'presence.vigil.fade.3'];

export interface VigilRecord { run: string; awake?: true; shadow?: true }

export interface VigilArrival { kind: 'welcome' | 'line'; line?: MessageKey; said?: 'awake' | 'shadow' }

export function vigilArrival(record: VigilRecord | undefined, now: { awoke: boolean; awake: boolean; shadow: boolean; faded: boolean; fades: number }): VigilArrival | null {
  if (!record) return { kind: 'welcome' };
  if (now.awoke || (now.awake && !record.awake)) return { kind: 'line', line: 'presence.vigil.awake', said: 'awake' };
  if (now.shadow && !record.shadow) return { kind: 'line', line: 'presence.vigil.shadow', said: 'shadow' };
  if (now.faded) return { kind: 'line', line: VIGIL_FADES[(now.fades - 1) % VIGIL_FADES.length] };
  return null;
}

export default {
  ...presenceBase,
  id: VIGIL,
  name: 'The Vigil',
  pattern: 'The part of you that stays awake',
  model: vigilLight,
  joints: vigilJoints,
  motion: vigilMotion,
  size: [0.4, 1.45] as [number, number],
  surface: '01L' as const,
};
