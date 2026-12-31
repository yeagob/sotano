import type { Hall, Plain, TrimZone } from '../content/tile-variants';
import type { ThemeKey } from '../content/landmark-trims';
import { GROUND } from './grid';
import type { OuterLandmarkKey, OuterLandmarkPlan, OuterLandmarks } from './outer-landmark';
import { gardenerHome, type PresenceHome } from './presence-homes';
import { TREE_STORIES } from './tree';

export interface TrimSource {
  readonly tree: { readonly cx: number; readonly cz: number; readonly base: number };
  readonly size: { readonly sx: number; readonly sz: number };
  readonly surfaceY: number;
  readonly landmarks?: OuterLandmarks;
  readonly homes?: readonly PresenceHome[];
}

const CASTLES: Readonly<Record<OuterLandmarkKey, ThemeKey>> = { port: 'port', desert: 'desert', mountain: 'mountain', ice: 'ice' };
const rise = (key: string) => TREE_STORIES.find(s => s.key === key)!.y0;

const across = (x: number, z: number, cells: number, floor: number, high: number, px: number, half: number): Hall =>
  ({ x, z, px, pz: px, hx: half, hz: half, floor, x0: x, z0: z, x1: x + cells * px + 1, z1: z + cells * px + 1, y0: floor - 1, y1: floor + high });

function hallOf(key: OuterLandmarkKey, plan: OuterLandmarkPlan, surfaceY: number): Hall | undefined {
  const { structure: s } = plan;
  if (key === 'desert') return across(s.x0 + 21, s.z0 + 17, 11, surfaceY + 15, 19, 5, 2);
  if (key === 'ice') return across(s.x0 + 4, s.z0 + 9, 9, surfaceY + 8, 6, 6, 2.5);
  if (key === 'mountain') return { ...across((s.x0 + s.x1) / 2 - 28, (s.z0 + s.z1) / 2 - 28, 7, surfaceY + s.d0 + 33, 14, 8, 3.5), y0: surfaceY + s.d0 + 22, climbs: true };
  const chest = plan.chests.find(c => c.id === 'port:north-netter');
  if (!chest) return undefined;
  const x = chest.x - 68, z = chest.z - 9, floor = surfaceY + chest.d;
  return { x, z, px: 20, pz: 24, hx: 3.5, hz: 4.5, floor, x0: x, z0: z, x1: x + 80, z1: z + 48, y0: floor - 1, y1: floor + 8, trades: true };
}

export function trimZones({ tree, size, surfaceY, landmarks, homes }: TrimSource): { zones: TrimZone[]; bare: Plain[] } {
  const { cx, cz, base } = tree, x0 = cx - (GROUND.sx >> 1), z0 = cz - (GROUND.sz >> 1);
  const ground = { x0, z0, x1: x0 + GROUND.sx, z1: z0 + GROUND.sz }, wide = { x0: 0, z0: 0, x1: size.sx, z1: size.sz };
  const zones: TrimZone[] = [
    { theme: 'trunk', ...ground, y0: base - 1, y1: base + rise('branches') },
    { theme: 'crown', ...wide, y0: base + rise('branches'), y1: base + rise('canopy') },
    { theme: 'crown', ...ground, y0: base + rise('canopy'), y1: base + rise('stars') },
  ];
  for (const key of Object.keys(CASTLES) as OuterLandmarkKey[]) {
    const plan = landmarks?.[key], s = plan?.structure;
    if (s) zones.push({ theme: CASTLES[key], hall: hallOf(key, plan!, surfaceY), x0: s.x0, x1: s.x1 + 1, z0: s.z0, z1: s.z1 + 1, y0: surfaceY + s.d0, y1: surfaceY + s.d1 + 1 });
  }
  const own = homes ?? [], all = own.some(h => h.place === 'tree') ? own : [...own, gardenerHome(cx, cz)];
  return { zones, bare: all.map(({ area: a }) => ({ x0: a.x0 - 1, x1: a.x1 + 2, z0: a.z0 - 1, z1: a.z1 + 2, y0: surfaceY + a.d0 - 1, y1: surfaceY + a.d1 + 2 })) };
}
