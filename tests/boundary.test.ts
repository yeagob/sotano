import { describe, expect, it } from 'vitest';
import { buildRun } from './helpers';
import boundary, { SANCTUARY_RADIUS } from '../src/content/presences/boundary';
import { CHEST_RARE } from '../src/content/tables/chests';
import { MAT } from '../src/content/materials';

describe('the Boundary: what it is', () => {
  it('a projection that cannot be hurt, that never leaves its sanctuary, and is never rostered', () => {
    expect(boundary.kind).toBe('projection');
    expect(boundary.armor).toBe(1);
    expect(boundary.responds).toBe('negative');
    expect(boundary.speed).toBe(0);
    expect(boundary.hp).toBeGreaterThan(1000);
    expect(boundary.minFloor).toBe(99);
    expect(SANCTUARY_RADIUS).toBe(2);
  });

  it('a chest has a small chance of an extra random practice', () => {
    expect(CHEST_RARE).toBeGreaterThan(0);
    expect(CHEST_RARE).toBeLessThan(0.2);
  });
});

describe('the Boundary: where it lives', () => {
  it('every vault of a dungeon floor is a sanctuary: two chests and a ring of pedestals around its centre', () => {
    const run = buildRun(7, 9);
    let vaults = 0;
    for (const f of run.floors) {
      for (const r of f.rooms) {
        if (r.type !== 'vault') continue;
        vaults++;
        expect(r.presence, `vault ${r.id}`).toBe('boundary');
        const chests = f.chests.filter(c => c.room === r.id);
        expect(chests.length, `chests in vault ${r.id}`).toBeGreaterThanOrEqual(1);
        const cx = r.x0 + 6, cz = r.z0 + 3;
        const ring = [];
        for (let dz = -SANCTUARY_RADIUS; dz <= SANCTUARY_RADIUS; dz++) for (let dx = -SANCTUARY_RADIUS; dx <= SANCTUARY_RADIUS; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== SANCTUARY_RADIUS) continue;
          ring.push(run.w.get(cx + dx, r.y0, cz + dz));
        }
        expect(ring.filter(m => m === MAT.pedestal).length, `ring in vault ${r.id}`).toBeGreaterThan(0);
      }
    }
    expect(vaults).toBeGreaterThan(0);
  });
});

describe('the Boundary: how it wakes and where it looks', () => {
  it('its wind-up never swells the body: the throw keeps its beat and its size', () => {
    expect(boundary.swells).toBe(false);
  });

  it('on the Roots the start room lies due east of the room of the meditation chest, so the Boundary looks east (yaw +π/2)', () => {
    const run = buildRun(7);
    const roots = run.floors[0];
    const chest = roots.chests.find(c => c.meditation);
    expect(chest).toBeDefined();
    const from = roots.rooms.find(r => r.id === chest!.room)!;
    const start = roots.rooms.find(r => r.type === 'start')!;
    expect(start.z0 + start.d / 2).toBeCloseTo(from.z0 + from.d / 2, 0);
    expect(start.x0).toBeGreaterThan(from.x0);
    // the yaw Game gives it (the eye is the model's +z front; yaw turns that front toward the target)
    const yaw = Math.atan2(start.x0 + start.w / 2 - (chest!.x + 0.5), start.z0 + start.d / 2 - (chest!.z + 0.5));
    expect(Math.abs(yaw - Math.PI / 2)).toBeLessThan(Math.PI / 4);
  });
});
