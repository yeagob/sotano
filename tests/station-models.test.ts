import { Box3 } from 'three';
import { describe, expect, it } from 'vitest';
import { buildAlembicModel } from '../src/render/alembic-model';
import { buildKitchenModel } from '../src/render/kitchen-model';

describe('the crafting stations fit their own solid footprint', () => {
  it('the left bulb and right flask stand of the full laboratory are both present', () => {
    const lab = buildAlembicModel(), bounds = new Box3().setFromObject(lab);
    expect(bounds.min.x).toBeGreaterThanOrEqual(0);
    expect(bounds.max.x).toBeLessThanOrEqual(2);
    expect(new Box3().setFromObject(lab.getObjectByName('bulb')!).max.x).toBeLessThanOrEqual(1);
    expect(lab.getObjectByName('flask-slot')!.position.x).toBeGreaterThan(1);
    for (const name of ['ring-0', 'ring-1', 'ring-2', 'hearth-glow', 'flask']) expect(lab.getObjectByName(name)).toBeDefined();
  });

  it('the separate one-tile kitchen has one draw mesh and no laboratory controls', () => {
    const kitchen = buildKitchenModel(), bounds = new Box3().setFromObject(kitchen);
    expect(kitchen.children.map(c => c.name)).toEqual(['stew-range']);
    expect(bounds.min.x).toBeGreaterThanOrEqual(0);
    expect(bounds.min.z).toBeGreaterThanOrEqual(0);
    expect(bounds.max.x).toBeLessThanOrEqual(1);
    expect(bounds.max.z).toBeLessThanOrEqual(1);
    expect(bounds.max.y).toBeGreaterThan(1);
    expect(kitchen.getObjectByName('bulb')).toBeUndefined();
  });
});
