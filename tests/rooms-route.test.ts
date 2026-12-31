import { mkdirSync, writeFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import { FLOOR_DESIGNS } from '../src/content/floors';
import { MAT } from '../src/content/materials';
import { floorsOf, peacefulRoute, type PeacefulRoute } from './helpers/rooms/route';

const RUNS = Number(process.env.ROUTE_RUNS) || 12, FROM = Number(process.env.ROUTE_FROM) || 1, out = process.env.ROOM_REPORT;
const wanted = (process.env.ROOM_FLOORS ?? '').split(',').filter(Boolean).map(Number);
const floors = wanted.length ? wanted : [0, ...FLOOR_DESIGNS.map(d => d.floor)];
const routes: ({ seed: number; floor: number } & PeacefulRoute)[] = [];

describe('a way to the boss without breaking a block', () => {
  it(`on every floor of ${RUNS} runs`, { timeout: 3600000 }, () => {
    for (let n = FROM; n < FROM + RUNS; n++) for (const { floor, world, result } of floorsOf(n * 7717, floors)) routes.push({ seed: n * 7717, floor, ...peacefulRoute(world, result) });
    expect(routes.filter(r => !r.ok).map(r => `seed ${r.seed}, floor ${r.floor}: ${r.cuts.map(c => `${c.room} ${c.from}>${c.to}`).join(', ')}`)).toEqual([]);
  });

  it('is missed when the boss room is walled off, and found through a crate', () => {
    const wall = (material: number) => {
      const [{ world, result }] = floorsOf(7717, [0]), boss = result.rooms.find(r => r.type === 'boss')!;
      for (const id of Object.values(boss.doors)) {
        const d = result.doors.find(q => q.id === id)!, [ax, az] = d.axis === 'x' ? [1, 0] : [0, 1];
        for (const s of [-2, -1, 0, 1, 2]) for (let x = d.x0; x <= d.x1; x++) for (let z = d.z0; z <= d.z1; z++) for (let y = d.y0; y < d.y0 + 3; y++) world.set(x + ax * s, y, z + az * s, material);
      }
      return peacefulRoute(world, result);
    };
    expect(wall(MAT.obsidian).ok).toBe(false);
    expect(wall(MAT.crate).ok).toBe(true);
  });
});

afterAll(() => {
  if (!out) return;
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}/routes-${FROM}.json`, JSON.stringify(routes, null, 1));
});
