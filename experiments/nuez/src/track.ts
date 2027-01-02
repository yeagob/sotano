import { Rng } from '../../../src/core/rng';

export interface Hill { x0: number; xm: number; x1: number; y0: number; ym: number; y1: number; lift: number; gap: [number, number] | null; rest: boolean; bounce: boolean; up: number; down: number }
export const SPEED = 11, BASE = 24;
const ease = (k: number) => k * k * (3 - 2 * k);

export class Track {
  readonly hills: Hill[] = [];
  private rng = new Rng(7);
  private n = 0;

  constructor() { this.ensure(200); }

  ensure(x: number) {
    while (!this.hills.length || this.hills[this.hills.length - 1]!.x1 < x) this.next();
    while (this.hills.length > 12 && this.hills[1]!.x1 < x - 320) this.hills.shift();
  }

  private next() {
    const last = this.hills[this.hills.length - 1], i = this.n++, rng = this.rng, x0 = last?.x1 ?? -40, y0 = last?.y1 ?? BASE;
    const calm = Math.min(1, i / 16), rest = i > 0 && i % 7 === 0, up = 3.1 + 1.1 * calm, down = 3.6 + 2 * calm;
    if (rest || !i) { this.hills.push({ x0, xm: x0 + 32, x1: x0 + 64, y0, ym: y0 + (i ? 1.5 : 0), y1: y0, lift: 6.5, gap: null, rest: !!i, bounce: false, up, down }); return; }
    const xm = x0 + SPEED * up, x1 = xm + SPEED * down, ym = BASE + rng.range(5.5, 9.5), y1 = BASE + rng.range(-3, 2);
    const gap = i > 3 && i % 3 === 2 ? [xm + (x1 - xm) * 0.34, xm + (x1 - xm) * 0.34 + rng.range(12, 17)] as [number, number] : null;
    this.hills.push({ x0, xm, x1, y0, ym, y1, lift: 7, gap, rest, bounce: i % 4 === 3, up, down });
  }

  hill(x: number) { for (let i = this.hills.length - 1; i >= 0; i--) if (this.hills[i]!.x0 <= x) return this.hills[i]!; return this.hills[0]!; }
  y(x: number) {
    const h = this.hill(x);
    return x < h.xm ? h.y0 + (h.ym - h.y0) * ease(Math.max(0, (x - h.x0) / (h.xm - h.x0))) : h.ym + (h.y1 - h.ym) * ease(Math.min(1, (x - h.xm) / (h.x1 - h.xm)));
  }
  slope(x: number) { return (this.y(x + 0.5) - this.y(x - 0.5)); }
  gap(x: number, pad = 0) { const g = this.hill(x).gap; return !!g && x > g[0] + pad && x < g[1] - pad; }
  arc(h: Hill, x: number) {
    const k = x < h.xm ? (x - h.x0) / (h.xm - h.x0) : 1 - (x - h.xm) / (h.x1 - h.xm);
    return this.y(x) + 0.8 + h.lift * Math.sin(Math.max(0, k) * Math.PI / 2) ** (x < h.xm ? 1.25 : 1);
  }
}
