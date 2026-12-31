import { FLOOR_1 } from './f1';
import { FLOOR_2 } from './f2';
import { FLOOR_3 } from './f3';
import { FLOOR_4 } from './f4';
import { FLOOR_5 } from './f5';
import { FLOOR_6 } from './f6';
import { FLOOR_7 } from './f7';
import { FLOOR_8 } from './f8';
import { FLOOR_9 } from './f9';
import type { RoomTemplate } from '../rooms';
import type { Ambience, FloorDesign } from './types';

export const FLOOR_DESIGNS: readonly FloorDesign[] = [
  FLOOR_1,
  FLOOR_2,
  FLOOR_3,
  FLOOR_4,
  FLOOR_5,
  FLOOR_6,
  FLOOR_7,
  FLOOR_8,
  FLOOR_9,
];

export const versionsOf = ({ variants, ...room }: RoomTemplate): RoomTemplate[] =>
  [room, ...(variants ?? []).map((v, i) => ({ ...room, ...v, id: `${room.id}~${i + 2}`, family: room.id }))]
    .map(t => ({ ...t, weight: (room.weight ?? 1) / (1 + (variants?.length ?? 0)) }));

export const FLOOR_ROOMS: readonly RoomTemplate[] = FLOOR_DESIGNS.flatMap(d => d.rooms.flatMap(versionsOf));

const BY_FLOOR = new Map(FLOOR_DESIGNS.map(d => [d.floor, d]));
const OWN = new Set(FLOOR_ROOMS.map(t => t.id));
const CHOSEN = ['normal', 'path', 'challenge'];

export const isOwnRoom = (id: string) => OWN.has(id);

export function ambiencesOf(floor: number): readonly Ambience[] {
  return BY_FLOOR.get(floor)?.ambiences ?? [];
}

export function ambienceOf(floor: number, key: string | undefined): Ambience | undefined {
  return key === undefined ? undefined : ambiencesOf(floor).find(a => a.key === key);
}

export function isCarved(floor: number, template: string | undefined): boolean {
  return !!template && !!BY_FLOOR.get(floor)?.carved?.includes(template.split('~')[0]);
}

export function onFloor(t: RoomTemplate, floor: number): boolean {
  if (t.floors && (floor < t.floors[0] || floor > t.floors[1])) return false;
  const keeps = BY_FLOOR.get(floor)?.keeps;
  if (!keeps || OWN.has(t.id) || !t.types.some(type => CHOSEN.includes(type))) return true;
  return keeps.includes(t.id);
}
