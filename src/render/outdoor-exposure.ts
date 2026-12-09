// A small view-only estimate for materials under a landmark's roof. It is not authoritative terrain or physics.
type SolidAbove = (x: number, y: number, z: number) => boolean;
const smooth = (p: number) => p * p * (3 - 2 * p);

/**
 * Four nearby columns are interpolated as the eye moves, so crossing a lintel does not abruptly change the light.
 * Heights are bounded by the caller's known structure box; open terrain never needs a block probe.
 */
export function landmarkExposure(x: number, y: number, z: number, ceiling: number, solid: SolidAbove): number {
  const wx = x - 0.5, wz = z - 0.5, ix = Math.floor(wx), iz = Math.floor(wz);
  const a = smooth(wx - ix), b = smooth(wz - iz);
  const start = Math.floor(y) + 1, end = Math.min(start + 14, Math.ceil(ceiling));
  const open = (x: number, z: number) => {
    for (let d = start; d <= end; d++) if (solid(x, d, z)) return 0;
    return 1;
  };
  return (open(ix, iz) * (1 - a) + open(ix + 1, iz) * a) * (1 - b) +
    (open(ix, iz + 1) * (1 - a) + open(ix + 1, iz + 1) * a) * b;
}
