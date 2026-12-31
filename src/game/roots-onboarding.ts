import type { DoorSpec, FloorResult, RoomInfo } from '../world/floor';

type Plan = Pick<FloorResult, 'rooms' | 'doors'>;

export function rootsRightDoor(floor: Plan | undefined): DoorSpec | undefined {
  const start = floor?.rooms.find(r => r.type === 'start');
  const right = floor?.rooms.find(r => r.template === 'roots-gift');
  return start && right ? floor?.doors.find(d => d.rooms.includes(start.id) && d.rooms.includes(right.id)) : undefined;
}

export function rootsGateDoor(floor: Plan | undefined, door: DoorSpec): boolean {
  const start = floor?.rooms.find(r => r.type === 'start');
  if (!start || !door.rooms.includes(start.id)) return false;
  const other = floor?.rooms.find(r => r.id !== start.id && door.rooms.includes(r.id));
  return !!other && (other.type === 'boss' || other.template.startsWith('roots-step'));
}

export function rootsLapHalfway(room: Pick<RoomInfo, 'floor' | 'template'>): boolean {
  return room.floor === 0 && room.template.startsWith('roots-bridge');
}

export function rootsThresholdPractice(floor: Pick<FloorResult, 'hole' | 'pedestals'> | undefined, room: number): boolean {
  return !!floor?.hole && floor.hole.room === room && floor.pedestals.some(p => p.room === room && !p.chest);
}
