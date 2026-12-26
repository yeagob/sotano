import type { RoomPresence } from '../content/presences';
import type { Mountains } from './mountains';
import type { OuterLandmarkKey } from './outer-landmark';

export type HomePlace = OuterLandmarkKey | 'tree' | 'road';
interface Cell { readonly x: number; readonly y: number; readonly z: number }
export interface HomeSite {
  readonly id: RoomPresence;
  readonly place: HomePlace;
  readonly at: Cell;
  readonly points: readonly (Cell & { readonly name: string; readonly yaw: number; readonly behindDoor?: true })[];
  readonly area: { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number; readonly z0: number; readonly z1: number };
  readonly plant?: Cell;
  readonly door?: readonly Cell[];
}

const RADIUS = 7;
const STEP = 4;

export function homeSites(terrain: Mountains | null | undefined): readonly HomeSite[] {
  const plans = terrain?.biomes.outerLandmarks;
  if (!terrain || !plans) return [];
  const Y = terrain.surfaceY;
  const site = (id: RoomPresence, place: HomePlace, at: Cell, more: Partial<HomeSite> = {}): HomeSite => ({
    id, place, at, ...more,
    area: { x0: at.x - RADIUS, x1: at.x + RADIUS, y0: at.y - 3, y1: at.y + 3, z0: at.z - RADIUS, z1: at.z + RADIUS },
    points: [[0, 0], [STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]].map(([x, z], k) => ({ name: `spot-${k}`, x: at.x + x, y: at.y, z: at.z + z, yaw: k })),
  });
  const chest = (key: OuterLandmarkKey, id: string): Cell => { const c = plans[key]!.chests.find(q => q.id === id)!; return { x: c.x, y: Y + c.d, z: c.z }; };
  const inward = (key: OuterLandmarkKey, by: number): Cell => {
    const { structure: s, entrance: e } = plans[key]!, dx = (s.x0 + s.x1) / 2 - e.x, dz = (s.z0 + s.z1) / 2 - e.z, wide = Math.abs(dx) >= Math.abs(dz);
    return { x: e.x + (wide ? Math.sign(dx) * by : 0), y: Y + e.d, z: e.z + (wide ? 0 : Math.sign(dz) * by) };
  };
  const inside = (key: OuterLandmarkKey, u: number, v: number): Cell => {
    const { structure: s, entrance: e } = plans[key]!;
    return { x: Math.round(s.x0 + (s.x1 - s.x0) * u), y: Y + e.d, z: Math.round(s.z0 + (s.z1 - s.z0) * v) };
  };
  const way = plans.desert!.entrance;
  const spots = [0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7, 0.75, 0.8].map(k => ({ x: Math.round(terrain.cx + (way.x - terrain.cx) * k), z: Math.round(terrain.cz + (way.z - terrain.cz) * k) }));
  const drop = (c: { x: number; z: number }) => (!terrain.voidAt(c.x - 8, c.z) || !terrain.voidAt(c.x + 8, c.z) || terrain.elemAt(c.x, terrain.groundAt(c.x, c.z) + 1, c.z) ? 99 : 0) + Math.max(...[[4, 0], [-4, 0], [0, 4], [0, -4]].map(([dx, dz]) => Math.abs(terrain.groundAt(c.x + dx, c.z + dz) - terrain.groundAt(c.x, c.z))));
  const { x, z } = spots.reduce((best, c) => drop(c) < drop(best) ? c : best);
  return [
    site('gardener', 'tree', { x: terrain.cx + 14, y: Y + 24, z: terrain.cz }),
    site('mender', 'port', chest('port', 'port:south-potter')), site('child', 'port', inward('port', 0)),
    site('elder', 'mountain', chest('mountain', 'mountain:2:4')), site('cartographer', 'mountain', inward('mountain', 5)),
    site('listener', 'ice', inside('ice', 0.35, 0.45)), site('echo', 'ice', inside('ice', 0.7, 0.35)),
    site('boundary', 'desert', chest('desert', 'desert:gallery-4')), site('trickster', 'desert', chest('desert', 'desert:gallery-1')),
    site('wanderer', 'road', { x, y: terrain.groundAt(x, z) + 1, z }),
  ];
}
