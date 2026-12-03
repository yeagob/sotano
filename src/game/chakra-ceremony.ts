import type { ChakraId } from '../content/chakras';
import { chakraWallMount } from '../render/chakra-wall';

export const CEREMONY = {
  glide: 1.4, fade: 0.45, settle: 6, draw: 1.8, drop: 1.8, back: 1.1, near: 3.8, close: 3.3,
} as const;

export const KUNDALINI_SPOT = { col: 10, row: 2, lift: 0.45 } as const;
export const SERPENT_DROP_HEIGHT = 3.4;

export function kundaliniSpot(hx: number, y0: number, hz: number): { x: number; y: number; z: number } {
  return { x: hx + KUNDALINI_SPOT.col + 0.5, y: y0 + KUNDALINI_SPOT.lift, z: hz + KUNDALINI_SPOT.row + 0.5 };
}

export type CeremonyStep = 'glide' | 'out' | 'load' | 'draw' | 'read' | 'drop' | 'back' | 'leave' | 'return';
export type CeremonyCue = 'fadeOut' | 'atMap' | 'fadeIn' | 'draw' | 'card' | 'drop' | 'atPlayer' | 'end';

export interface Pose { x: number; y: number; z: number; yaw: number; pitch: number }

export interface CeremonyWorld { ready: boolean; cardOpen: boolean }

export interface CeremonyStart { far: boolean; wall: boolean; drop: boolean }

export function mapPose(hx: number, y0: number, hz: number, dist: number): Pose {
  const m = chakraWallMount(hx, y0, hz);
  return { x: m.x, y: m.y, z: m.z + dist, yaw: 0, pitch: 0 };
}

const ease = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };

function wrap(a: number) {
  const t = Math.PI * 2;
  return ((a + Math.PI) % t + t) % t - Math.PI;
}

export function lerpPose(a: Pose, b: Pose, k: number): Pose {
  const e = ease(k);
  return {
    x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, z: a.z + (b.z - a.z) * e,
    yaw: a.yaw + wrap(b.yaw - a.yaw) * e, pitch: a.pitch + (b.pitch - a.pitch) * e,
  };
}

interface Rite { chakra: ChakraId; step: CeremonyStep; t: number; far: boolean; wall: boolean; drop: boolean }

export class ChakraCeremony {
  private queue: ChakraId[] = [];
  private rite: Rite | null = null;

  add(chakras: readonly ChakraId[]) {
    for (const c of chakras) if (!this.queue.includes(c) && this.rite?.chakra !== c) this.queue.push(c);
  }

  get active(): boolean { return this.rite !== null; }
  get waiting(): boolean { return this.queue.length > 0; }
  get last(): boolean { return this.queue.length <= 1; }
  get chakra(): ChakraId | null { return this.rite?.chakra ?? null; }
  get step(): CeremonyStep | null { return this.rite?.step ?? null; }
  get far(): boolean { return this.rite?.far ?? false; }
  get dropping(): boolean { return this.rite?.step === 'drop'; }

  unshown(): ReadonlySet<ChakraId> {
    const out = new Set(this.queue);
    const r = this.rite;
    if (r && (r.step === 'glide' || r.step === 'out' || r.step === 'load')) out.add(r.chakra);
    return out;
  }

  drawn(): number {
    const r = this.rite;
    if (!r || r.step === 'glide' || r.step === 'out' || r.step === 'load') return 0;
    return r.step === 'draw' ? Math.min(1, r.t / CEREMONY.draw) : 1;
  }

  begin(s: CeremonyStart): CeremonyCue[] {
    const chakra = this.queue.shift();
    if (!chakra) return [];
    if (!s.wall) {
      this.rite = { chakra, step: 'read', t: 0, far: false, wall: false, drop: s.drop };
      return ['card'];
    }
    this.rite = { chakra, step: s.far ? 'out' : 'glide', t: 0, far: s.far, wall: true, drop: s.drop };
    return s.far ? ['fadeOut'] : [];
  }

  advance(dt: number, w: CeremonyWorld): CeremonyCue[] {
    const r = this.rite;
    if (!r) return [];
    r.t += dt;
    const go = (step: CeremonyStep, cues: CeremonyCue[]): CeremonyCue[] => { r.step = step; r.t = 0; return cues; };
    switch (r.step) {
      case 'glide': return r.t >= CEREMONY.glide ? go('draw', ['draw']) : [];
      case 'out': return r.t >= CEREMONY.fade ? go('load', ['atMap']) : [];
      case 'load': return w.ready || r.t >= CEREMONY.settle ? go('draw', ['fadeIn', 'draw']) : [];
      case 'draw': return r.t >= CEREMONY.draw ? go('read', ['card']) : [];
      case 'read':
        if (w.cardOpen) return [];
        if (r.drop) return go('drop', ['drop']);
        return this.leave(r, go);
      case 'drop': return r.t >= CEREMONY.drop ? this.leave(r, go) : [];
      case 'back': return r.t >= CEREMONY.back ? this.end() : [];
      case 'leave': return r.t >= CEREMONY.fade ? go('return', ['atPlayer']) : [];
      case 'return': return w.ready || r.t >= CEREMONY.settle ? ['fadeIn', ...this.end()] : [];
    }
  }

  private leave(r: Rite, go: (step: CeremonyStep, cues: CeremonyCue[]) => CeremonyCue[]): CeremonyCue[] {
    if (!r.wall) return this.end();
    return r.far ? go('leave', ['fadeOut']) : go('back', []);
  }

  private end(): CeremonyCue[] {
    this.rite = null;
    return ['end'];
  }

  view(player: Pose, map: (dist: number) => Pose): Pose | null {
    const r = this.rite;
    if (!r || !r.wall) return null;
    const k = Math.min(1, r.t / CEREMONY[r.step === 'glide' ? 'glide' : r.step === 'back' ? 'back' : 'draw']);
    switch (r.step) {
      case 'glide': return lerpPose(player, map(CEREMONY.near), k);
      case 'out': case 'return': return player;
      case 'load': return map(CEREMONY.near);
      case 'draw': return map(CEREMONY.near + (CEREMONY.close - CEREMONY.near) * ease(k));
      case 'read': case 'drop': case 'leave': return map(CEREMONY.close);
      case 'back': return lerpPose(map(CEREMONY.close), player, k);
    }
  }

  abort(): ChakraId | null {
    const r = this.rite;
    if (!r) return null;
    this.rite = null;
    if (r.step === 'drop' || r.step === 'back' || r.step === 'leave' || r.step === 'return') return null;
    this.queue.unshift(r.chakra);
    return r.chakra;
  }
}
