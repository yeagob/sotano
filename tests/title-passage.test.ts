import { Group } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Doors } from '../src/entities/doors';
import { Pickups } from '../src/entities/pickups';
import { arrivalDoor } from '../src/game/checkpoint';
import type { DoorSpec, RoomInfo } from '../src/world/floor';

vi.mock('../src/render/atlas', () => ({ doorTexture: () => null }));

function passage(id: number, x: number, rooms: [number, number], locked = false): DoorSpec {
  return { id, rooms, locked, kind: locked ? 'vault' : 'normal', axis: 'z', x0: x, x1: x + 2, y0: 0, y1: 2, z0: 0, z1: 1 };
}

describe('the title passage', () => {
  it('chooses the passage ahead rather than a side door', () => {
    const rooms = [
      { id: 1, type: 'start' }, { id: 2, type: 'normal' }, { id: 3, type: 'boss' },
    ] as RoomInfo[];
    const side = passage(4, 10, [1, 2]);
    const ahead = passage(5, 0, [1, 3]);
    expect(arrivalDoor({ rooms, doors: [side, ahead] })).toBe(ahead);
    expect(arrivalDoor({ rooms, doors: [side] })).toBeUndefined();
  });

  it('is open for the title before simulation, without bypassing the normal request or a seal', () => {
    const doors = new Doors(new Group());
    const ahead = passage(5, 0, [1, 3]);
    const side = passage(4, 10, [1, 2]);
    doors.add([ahead, side], ahead.id);
    expect(doors.list[0].mesh.position.y - doors.list[0].cy).toBeGreaterThan(3);
    expect(doors.solidAt(1, 2, 0)).toBe(false);
    expect(doors.solidAt(11, 0, 0)).toBe(true);
    const request = vi.fn(() => true);
    doors.update(1 / 60, 3, 0, -4, 0.3, 1.8, request);
    expect(request).toHaveBeenCalledWith(doors.list[0]);
    doors.seal(3, true);
    doors.update(1, 3, 0, -4, 0.3, 1.8, request);
    expect(doors.solidAt(1, 0, 0)).toBe(true);
  });

  it('poses only eligible door meshes in a saved backdrop without opening them in game state', () => {
    const doors = new Doors(new Group());
    doors.add([passage(1, 0, [1, 2]), passage(2, 5, [3, 4], true), passage(3, 10, [5, 6]), passage(4, 15, [7, 8])]);
    doors.seal(5, true);
    doors.break(doors.list[3]);
    const [normal, locked, sealed, broken] = doors.list;
    const state = () => doors.list.map(({ open, wantOpen, locked, sealed, broken }) => ({ open, wantOpen, locked, sealed, broken }));
    const before = state();
    doors.poseForBackdrop();
    expect(normal.mesh.position.y - normal.cy).toBeGreaterThan(3);
    expect(locked.mesh.position.y).toBe(locked.cy);
    expect(sealed.mesh.position.y).toBe(sealed.cy);
    expect(broken.mesh.visible).toBe(false);
    expect(doors.solidAt(1, 0, 0)).toBe(true);
    expect(state()).toEqual(before);
  });

  it('does not open a locked door', () => {
    const doors = new Doors(new Group());
    const locked = passage(5, 0, [1, 3], true);
    doors.add([locked], locked.id);
    expect(doors.solidAt(1, 0, 0)).toBe(true);
  });
});

describe('the title pedestal', () => {
  it('shows the practice before simulation without moving or collecting it', () => {
    const pickups = new Pickups(new Group());
    const practice = pickups.add('item', 2, 3, 5, 1);
    expect(practice.obj.scale.x).toBeLessThan(0.01);
    pickups.showStationaryItem(practice);
    expect(practice.obj.scale.x).toBe(1);
    expect(practice.obj.position.y).toBeGreaterThan(3.4);
    expect([practice.x, practice.y, practice.z]).toEqual([2, 3, 5]);
    expect(practice.taken).toBe(false);
  });
});
