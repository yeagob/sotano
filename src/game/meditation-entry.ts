import type { ChestSpec, RoomInfo } from '../world/floor';

type StandingRoom = Pick<RoomInfo, 'x0' | 'z0' | 'w' | 'd'>;
type Cell = Pick<ChestSpec, 'x' | 'y' | 'z'>;

export function meditationEntryRequested(params: URLSearchParams): boolean {
  return params.get('meditation') === '1' && !['gallery', 'sandbox', 'sky', 'test'].some(key => params.has(key));
}

export function withoutMeditationEntry(url: URL): string {
  const clean = new URL(url.href);
  clean.searchParams.delete('meditation');
  return clean.pathname + clean.search + clean.hash;
}

export function meditationEntryStand(chest: Cell, room: StandingRoom, solid: (x: number, y: number, z: number) => boolean, wet: (x: number, y: number, z: number) => boolean): [number, number, number] | null {
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const x = chest.x + dx, y = chest.y, z = chest.z + dz;
    if (x < room.x0 || x >= room.x0 + room.w || z < room.z0 || z >= room.z0 + room.d) continue;
    if (!solid(x, y - 1, z) || solid(x, y, z) || solid(x, y + 1, z) || wet(x, y, z) || wet(x, y + 1, z)) continue;
    return [x + 0.5, y, z + 0.5];
  }
  return null;
}
