import type { DoorSpec, FloorResult, RoomInfo } from '../world/floor';

type Plan = Pick<FloorResult, 'rooms' | 'doors'>;

export function rootsRightDoor(floor: Plan | undefined): DoorSpec | undefined {
  const start = floor?.rooms.find(r => r.type === 'start');
  const right = floor?.rooms.find(r => r.template === 'roots-gift');
  return start && right ? floor?.doors.find(d => d.rooms.includes(start.id) && d.rooms.includes(right.id)) : undefined;
}

export const ROOTS_GATES = ['left', 'threshold'] as const;
export type RootsGate = (typeof ROOTS_GATES)[number];

export function rootsGateOf(floor: Plan | undefined, door: DoorSpec): RootsGate | undefined {
  const start = floor?.rooms.find(r => r.type === 'start');
  if (!start || !door.rooms.includes(start.id)) return undefined;
  const other = floor?.rooms.find(r => r.id !== start.id && door.rooms.includes(r.id));
  if (!other) return undefined;
  return other.type === 'boss' ? 'threshold' : other.template.startsWith('roots-step') ? 'left' : undefined;
}

export function rootsGateDoor(floor: Plan | undefined, door: DoorSpec): boolean {
  return rootsGateOf(floor, door) !== undefined;
}

export function rootsLapHalfway(room: Pick<RoomInfo, 'floor' | 'template'>): boolean {
  return room.floor === 0 && room.template.startsWith('roots-bridge');
}

export function rootsThresholdPractice(floor: Pick<FloorResult, 'hole' | 'pedestals'> | undefined, room: number): boolean {
  return !!floor?.hole && floor.hole.room === room && floor.pedestals.some(p => p.room === room && !p.chest);
}
