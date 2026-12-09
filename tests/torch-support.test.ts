// A torch hangs on the block it is fixed to (issue #621, owner's report): destroying that block takes the torch's model
// and its light out at once, a torch on a block that survives keeps both, and a torch that is gone does not come back.
// Built on a closed room of blocks the test can break, so every fixture is known: the wall lamps, the Roots' sconces and the
// Sanctuary's pendant.

import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { RoomDressing } from '../src/render/room-dressing';
import { RoomLight } from '../src/render/room-light';
import { lampSupport, planRoomDressing, type DressingRoom, type DressingWorld } from '../src/render/dressing-plan';

// The wall lamps paint a canvas for their pools; the node test environment has none (as chest-faces.test.ts does).
vi.stubGlobal('document', {
  createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }),
});

/** A closed box of blocks: a floor, a ceiling and four walls around the room's air, which the test can break. */
function closedRoom(template?: string): { room: DressingRoom & { template?: string }; world: DressingWorld & { destroy(x: number, y: number, z: number): void; place(x: number, y: number, z: number): void } } {
  const room: DressingRoom & { template?: string } = {
    id: 7, x0: 0, y0: 0, z0: 0, w: 13, d: 7, height: 8, open: new Uint8Array(13 * 7).fill(1), template,
  };
  const solid = new Set<string>();
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  const air = (x: number, y: number, z: number) => x >= room.x0 && x < room.x0 + room.w && z >= room.z0 && z < room.z0 + room.d && y >= room.y0 && y < room.y0 + room.height;
  for (let x = room.x0 - 1; x <= room.x0 + room.w; x++) for (let z = room.z0 - 1; z <= room.z0 + room.d; z++) {
    for (let y = room.y0 - 1; y <= room.y0 + room.height; y++) if (!air(x, y, z)) solid.add(key(x, y, z));
  }
  const world = {
    solid: (x: number, y: number, z: number) => solid.has(key(x, y, z)),
    elemAt: () => 0,
    destroy: (x: number, y: number, z: number) => { solid.delete(key(x, y, z)); },
    place: (x: number, y: number, z: number) => { solid.add(key(x, y, z)); },
  };
  return { room, world };
}

/** A dressed floor: its torches in one scene, and the room light they feed. */
function dress(template?: string, floor = 1) {
  const { room, world } = closedRoom(template);
  const scene = new THREE.Group();
  const light = new RoomLight(100);
  const sources = vi.spyOn(light, 'addSource');
  const dressing = new RoomDressing(scene, light);
  dressing.addFloor(floor, [room], world);
  /** The torch models in the scene (each fixture's group is named 'torch'). */
  const models = () => scene.getObjectsByProperty('name', 'torch').length;
  const step = () => dressing.update(1 / 60, () => false);
  return { room, world, scene, light, dressing, models, step, sources };
}

describe('a torch hangs on the block it is fixed to (issue #621)', () => {
  it('places one model and one light per wall torch, each fixed to a block that is solid', () => {
    const { room, world, models, light } = dress();
    const plan = planRoomDressing(room, world);
    expect(plan.lamps.length).toBeGreaterThan(0);
    expect(models()).toBe(plan.lamps.length);
    expect(light.sourceCount).toBe(plan.lamps.length);
    for (const lamp of plan.lamps) expect(world.solid(...coords(lampSupport(lamp)))).toBe(true);
  });

  it('destroying the block a wall torch hangs on removes its model and its light at once', () => {
    const { room, world, models, light, step } = dress();
    const lamps = planRoomDressing(room, world).lamps;
    const before = models();
    world.destroy(...coords(lampSupport(lamps[0]!)));
    step();
    expect(models()).toBe(before - 1);
    expect(light.sourceCount).toBe(before - 1);
  });

  it('a torch on a block that survives keeps both its model and its light', () => {
    const { room, world, models, light, step } = dress();
    const lamps = planRoomDressing(room, world).lamps;
    const supports = new Set(lamps.map(l => coords(lampSupport(l)).join(',')));
    // a ceiling block over the middle of the room: no torch hangs on it
    const other: [number, number, number] = [room.x0 + 6, room.y0 + room.height, room.z0 + 3];
    expect(supports.has(other.join(','))).toBe(false);
    const before = models();
    world.destroy(...other);
    step();
    expect(models()).toBe(before);
    expect(light.sourceCount).toBe(lamps.length);
  });

  it('the light count goes down for each torch that loses its block, and a torch does not come back when the block is replaced', () => {
    const { room, world, models, light, step } = dress();
    const lamps = planRoomDressing(room, world).lamps;
    for (const l of lamps) world.destroy(...coords(lampSupport(l)));
    step();
    expect(models()).toBe(0);
    expect(light.sourceCount).toBe(0);
    for (const l of lamps) world.place(...coords(lampSupport(l)));
    step();
    expect(models()).toBe(0);
    expect(light.sourceCount).toBe(0);
  });

  it('the Roots\' sconce and the Sanctuary\'s pendant hang the same way: the wall behind the sconce, the vault over the pendant', () => {
    const { room, world, models, light, step } = dress('roots-gift', 0);
    // the Roots' sconces (columns 6 and 9) and the pendant hung from the vault in the middle of the room
    const sconce = [room.x0 + 6, room.y0 + 2, room.z0 - 1] as const;
    const pendant = [room.x0 + 6 + 1, room.y0 + room.height, room.z0 + 4] as const;
    expect(world.solid(...sconce)).toBe(true);
    expect(world.solid(...pendant)).toBe(true);
    const before = models();
    expect(before).toBe(3);
    expect(light.sourceCount).toBe(3);
    world.destroy(...sconce);
    step();
    expect(models()).toBe(2);
    expect(light.sourceCount).toBe(2);
    world.destroy(...pendant);
    step();
    expect(models()).toBe(1);
    expect(light.sourceCount).toBe(1);
  });
});

describe('the first still frame uses real wall light and saved fixture state (issue #680)', () => {
  it('lights the existing Roots fixtures at zero elapsed time', () => {
    const { dressing, sources } = dress('roots-gift', 0);
    const lights = sources.mock.results.map(result => result.value!);
    expect(lights.length).toBe(3);
    expect(lights.every(s => s.energy === 0)).toBe(true);
    dressing.prepareStill(() => false);
    const first = lights.map(s => s.energy);
    expect(first.every(e => e > 0)).toBe(true);
    dressing.prepareStill(() => false);
    expect(lights.map(s => s.energy)).toEqual(first);
  });

  it('presents the cleared state immediately without relighting a torch whose support was destroyed', () => {
    const { room, world, light, dressing, sources } = dress();
    const lamps = planRoomDressing(room, world).lamps;
    const lights = sources.mock.results.map(result => result.value!);
    expect(lamps.length).toBeGreaterThan(1);
    dressing.prepareStill(() => false);
    const dim = lights[1]!.energy;
    expect(dim).toBeGreaterThan(0);
    world.destroy(...coords(lampSupport(lamps[0]!)));
    dressing.prepareStill(id => id === room.id);
    expect(light.sourceCount).toBe(lamps.length - 1);
    expect(lights[1]!.energy).toBeCloseTo(dim * 2);
  });
});

function coords(c: { x: number; y: number; z: number }): [number, number, number] {
  return [c.x, c.y, c.z];
}
