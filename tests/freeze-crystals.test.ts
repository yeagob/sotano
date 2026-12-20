import { describe, expect, it, vi } from 'vitest';
import { FreezeCrystals, CRYSTAL_EVERY, CRYSTAL_FREEZE, CRYSTAL_RANGE, type CrystalTarget } from '../src/combat/freeze-crystals';
import guardingTheCentre from '../src/content/items/guarding-the-centre';
import { Freeze } from '../src/core/freeze';
import { Scene, Mesh } from 'three';
import { FreezeCrystalView } from '../src/render/freeze-crystal-view';

const centre = { x: 0, y: 1.5, z: 0 };
const target = (id: number, x: number, z = 0): CrystalTarget => ({ id, x, y: 1.5, z, hw: .3, h: 1.8 });
const clear = () => false;

describe('Slow Down, the koala gift: orbiting ice crystals', () => {
  it('keeps three visible orbiting meshes, then leaves one in real flight before freezing on impact', () => {
    const ice = new FreezeCrystals(), scope = {}, freeze = vi.fn();
    const scene = new Scene(), view = new FreezeCrystalView(scene);
    expect([CRYSTAL_EVERY, CRYSTAL_RANGE, CRYSTAL_FREEZE]).toEqual([3, 4, 3]);
    expect(guardingTheCentre).toMatchObject({ pools: { sky: 1 }, stackable: false, stats: [{ stat: 'freezeSphere', layer: 'add', value: 1 }] });
    const targets = [target(3, 5), target(2, 4), target(1, 3, 0.1)];
    expect(ice.update(2.9, true, scope, centre, targets, clear, freeze)).toBeNull();
    view.update(ice.poses(centre), 2.9);
    const meshes = scene.children as Mesh[];
    expect(meshes).toHaveLength(3);
    expect(meshes.every(m => m.visible)).toBe(true);
    const born = ice.update(.11, true, scope, centre, targets, clear, freeze);
    expect(born).not.toBeNull();
    const launch = ice.flight!.at, slot = ice.flight!.index;
    expect(ice.flight!.target).toBe(1);
    expect(ice.poses(centre).filter(p => !p.orbiting)).toHaveLength(1);
    expect(freeze).not.toHaveBeenCalled();
    ice.update(.04, true, scope, centre, targets, clear, freeze);
    view.update(ice.poses(centre), 3.05);
    expect(meshes[slot].position.x).not.toBe(launch.x);
    expect(freeze).not.toHaveBeenCalled();
    for (let n = 0; n < 28; n++) ice.update(1 / 60, true, scope, centre, targets, clear, freeze);
    expect(freeze.mock.calls).toEqual([[1]]);
    expect(ice.poses(centre).filter(p => p.orbiting)).toHaveLength(3);
  });

  it('an obstruction cancels a visible flight before contact, and losing the item or changing realm clears it', () => {
    const ice = new FreezeCrystals(), scope = {}, freeze = vi.fn();
    const targets = [target(1, 3)];
    expect(ice.update(3, true, scope, centre, targets, () => true, freeze)).toBeNull();
    expect(ice.update(0, true, scope, centre, targets, clear, freeze)).not.toBeNull();
    ice.update(1, true, scope, centre, targets, () => true, freeze);
    expect(ice.flight).toBeNull();
    expect(freeze).not.toHaveBeenCalled();
    ice.update(3, true, scope, centre, targets, clear, freeze);
    expect(ice.flight).not.toBeNull();
    ice.update(.1, true, {}, centre, targets, clear, freeze);
    expect(ice.flight).toBeNull();
    expect(freeze).not.toHaveBeenCalled();
    ice.update(0, false, scope, centre, targets, clear, freeze);
    expect(ice.poses(centre)).toEqual([]);
  });

  it('retains the existing three-second thaw protection', () => {
    const ice = new FreezeCrystals(), state = new Freeze(), scope = {};
    const times: number[] = [];
    let t = 0;
    for (; t < 18; t += 1 / 60) {
      state.tick(1 / 60);
      ice.update(1 / 60, true, scope, centre, state.open ? [target(1, 3)] : [], clear, () => {
        if (state.start(CRYSTAL_FREEZE)) times.push(t);
      });
    }
    expect(times.length).toBeGreaterThanOrEqual(2);
    expect(times[0]).toBeGreaterThan(3);
    expect(times[1] - times[0]).toBeGreaterThanOrEqual(6 - 1 / 60);
  });
});
