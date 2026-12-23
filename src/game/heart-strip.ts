import { HEART, heartQuarters } from '../entities/actors';
import { bloodFill, STAR_SECONDS, type BloodCharge, type HeartLayer } from '../entities/hearts';
import type { HeartKind } from '../content/heart-art';
import { prefersReducedMotion } from './settings';

/** Presentation only: a layer's object survives damage and keeps its identity behind a new red container. */
type SlotId = number | HeartLayer | BloodCharge | 'star';
interface Slot { shell: HTMLElement; ink: HTMLElement; hp: number; pulse?: Animation; fill?: Animation; timed?: number }
interface HeartState { hp: number; layers: readonly HeartLayer[]; blood: BloodCharge | null; starT: number }
const bounded = (n: number) => Math.min(1, Math.max(0, n));
/** Preserve the pixel-art quarter cut at rest; an empty container has no coloured pixels. */
export function heartClip(hp: number): string {
  const q = heartQuarters(hp, 0);
  const cut = q === 0 ? 100 : q === 4 ? 0 : (1 - (1 + 9 * q / 4) / 11) * 100;
  return `inset(0 ${cut.toFixed(1)}% 0 0)`;
}
/** Each heart has its own restrained gesture: a warm beat, a buoyant blue lift, a heavy stone landing... */
const GESTURES: Record<HeartKind, [number, number, number, number]> = {
  // duration, peak horizontal and vertical scale, vertical displacement in icon heights (%)
  red: [470, 1.32, 1.32, -4], blue: [540, 1.19, 1.32, -10], black: [580, 1.22, 1.20, -3],
  stone: [390, 1.30, 1.10, 5], berserker: [420, 1.31, 1.38, -5],
  blood: [640, 1.20, 1.29, -3], star: [580, 1.30, 1.30, -9],
};

export class HeartStrip {
  private nodes = new Map<SlotId, Slot>();
  private epoch: number | undefined;
  private hp = -1;
  private max = -1;
  private layers: HeartLayer[] = [];
  private blood: BloodCharge | null = null;
  private starT = 0;
  constructor(private readonly root: HTMLElement) {}

  update(epoch: number, max: number, p: HeartState): void {
    const baseline = this.epoch !== epoch;
    const star = p.starT > 0;
    const refresh = star && this.starT > 0 && p.starT > this.starT + 1e-6;
    const changed = baseline || this.max !== max || this.hp !== p.hp || this.blood !== p.blood
      || star !== (this.starT > 0) || refresh || p.layers.length !== this.layers.length
      || p.layers.some((l, i) => l !== this.layers[i] || l.hp !== this.nodes.get(l)?.hp);
    this.starT = p.starT;
    if (changed) {
      if (baseline) {
        this.root.replaceChildren();
        this.nodes.clear();
      }
      this.epoch = epoch;
      this.max = max;
      this.hp = p.hp;
      this.blood = p.blood;
      this.layers = p.layers.slice();
      const seen = new Set<SlotId>();
      const draw = (id: SlotId, kind: HeartKind, hp: number) => {
        let slot = this.nodes.get(id);
        const fresh = !slot;
        if (!slot) {
          const shell = document.createElement('span'), ink = document.createElement('span');
          const timed = kind === 'blood' || kind === 'star';
          shell.className = 'heart' + (kind === 'red' ? '' : timed ? ' charge' : ' layer');
          shell.dataset.heart = kind;
          ink.className = 'heart full' + (kind === 'red' ? '' : ' k-' + kind);
          shell.append(ink);
          slot = { shell, ink, hp: 0 };
          this.nodes.set(id, slot);
        }
        const at = this.root.children[seen.size];
        if (at !== slot.shell) this.root.insertBefore(slot.shell, at ?? null);
        seen.add(id);
        const gain = !baseline && (fresh || hp > slot.hp || (kind === 'star' && refresh));
        const reduced = gain && prefersReducedMotion();
        if (kind !== 'blood' && kind !== 'star' && (fresh || hp !== slot.hp)) {
          const to = heartClip(hp);
          // If this heart is already filling, continue from its actual displayed cut.
          const from = slot.fill?.playState === 'running' ? getComputedStyle(slot.ink).clipPath : heartClip(slot.hp);
          slot.fill?.cancel();
          slot.ink.style.clipPath = to;
          if (gain && !reduced && from !== to && slot.ink.animate) {
            slot.fill = slot.ink.animate([{ clipPath: from }, { clipPath: to }], { duration: 350, easing: 'cubic-bezier(.18,.62,.3,1)' });
          }
          if (hp < slot.hp) slot.pulse?.cancel();
        }
        if (gain && slot.shell.animate) {
          slot.pulse?.cancel();
          const [ms, x, y, lift] = GESTURES[kind];
          const shine = kind === 'black' ? 1.45 : kind === 'stone' ? 1.17 : 1.32;
          slot.pulse = reduced
            ? slot.shell.animate([{ filter: 'brightness(1.13)' }, { filter: 'brightness(1)' }], 180)
            : slot.shell.animate([
              { transform: fresh ? 'scale(.72)' : 'scale(1)', offset: 0 },
              { transform: `translateY(${lift}%) scale(${x},${y})`, filter: `brightness(${shine}) drop-shadow(0 0 1px var(--gain-glow))`, offset: .32 },
              { transform: kind === 'berserker' ? 'scale(1.12)' : 'scale(1.04)', filter: 'brightness(1.03)', offset: .72 },
              { transform: 'scale(1)', offset: 1 },
            ], { duration: ms, easing: 'ease-out' });
        }
        slot.hp = hp;
      };
      for (let i = 0; i < max; i++) draw(i, 'red', Math.min(HEART, Math.max(0, p.hp - i * HEART)));
      for (const l of p.layers) draw(l, l.kind, l.hp);
      if (p.blood) draw(p.blood, 'blood', 0);
      if (star) draw('star', 'star', 0); // timer only: beyond the ordinary fifteen-slot limit
      for (const [id, slot] of this.nodes) if (!seen.has(id)) { slot.shell.remove(); slot.pulse?.cancel(); slot.fill?.cancel(); this.nodes.delete(id); }
    }
    if (p.blood) this.timer(p.blood, bloodFill(p.blood));
    if (star) this.timer('star', p.starT / STAR_SECONDS);
  }

  private timer(id: SlotId, fraction: number): void {
    const slot = this.nodes.get(id);
    if (!slot) return;
    const permille = Math.round((1 - bounded(fraction)) * 1000);
    if (slot.timed === permille) return;
    slot.timed = permille;
    slot.ink.style.clipPath = `inset(${permille / 10}% 0 0 0)`;
  }
}
