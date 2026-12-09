/** Continuous solid-at-eye exposure, independent of the water breath meter. Edges,
 * feet and intended noclip do not count as being buried. This timer is not saved. */
export class SolidBreath {
  private exposure = 0;
  step(dt: number, buried: boolean, interval: number): boolean {
    if (!buried) { this.exposure = 0; return false; }
    this.exposure += dt;
    if (this.exposure + 1e-8 < interval) return false;
    this.exposure = Math.max(0, this.exposure - interval);
    return true;
  }
}
