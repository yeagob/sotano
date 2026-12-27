import type { DeityCtx, Vec3 } from '../types';

export const SIGN_EVERY = 0.25;

type Sign = (ctx: DeityCtx, step: number) => readonly Vec3[];

const TURN = Math.PI * 2;

function around(c: Vec3, r: number, n: number, step: number): Vec3[] {
  return Array.from({ length: n }, (_, k) => {
    const a = (k / n) * TURN + step * 0.35;
    return { x: c.x + Math.cos(a) * r, y: c.y + 0.12, z: c.z + Math.sin(a) * r };
  });
}

function between(a: Vec3, b: Vec3, n: number, step: number): Vec3[] {
  const slide = (step % 4) / 4;
  return Array.from({ length: n }, (_, k) => {
    const u = (k + slide) / n;
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u };
  });
}

const feet = (ctx: DeityCtx): Vec3 => { const b = ctx.host.player().body; return { x: b.x, y: b.y, z: b.z }; };
const under = (ctx: DeityCtx): Vec3 => { const b = ctx.deity.body; return { x: b.x, y: ctx.host.player().body.y, z: b.z }; };
const chest = (ctx: DeityCtx): Vec3 => { const b = ctx.deity.body; return { x: b.x, y: b.y + b.h * 0.6, z: b.z }; };
const seatAt = (ctx: DeityCtx): Vec3 => ({ x: ctx.plan.seat.x + 0.5, y: feet(ctx).y, z: ctx.plan.seat.z + 0.5 });

const onPlayer = (r: number, n = 6): Sign => (ctx, s) => around(feet(ctx), r, n, s);
const fromDeity = (r: number, n = 7): Sign => (ctx, s) => around(under(ctx), r, n, s);
const fromSeat = (r: number, n = 8): Sign => (ctx, s) => around(seatAt(ctx), r, n, s);
const toPlayer = (n = 5): Sign => (ctx, s) => between(chest(ctx), feet(ctx), n, s);

function beside(short: number): Sign {
  return (ctx, s) => {
    const p = feet(ctx), b = ctx.deity.body, dx = b.x - p.x, dz = b.z - p.z, l = Math.hypot(dx, dz) || 1;
    return around({ x: p.x + (dx / l) * short, y: p.y, z: p.z + (dz / l) * short }, 0.8, 5, s);
  };
}

function ahead(n: number): Sign {
  return (ctx, s) => {
    const p = feet(ctx), a = ctx.host.player().aim, l = Math.hypot(a.x, a.z) || 1;
    return between({ x: p.x, y: p.y + 0.12, z: p.z }, { x: p.x + (a.x / l) * 6, y: p.y + 0.12, z: p.z + (a.z / l) * 6 }, n, s);
  };
}

export const SIGNS: Readonly<Record<string, Readonly<Record<string, Sign>>>> = {
  panda: {},
  koala: {
    'let-go': onPlayer(0.9), 'leaf-drop': onPlayer(1.8), 'scent-mark': onPlayer(1.4), haze: onPlayer(2, 8),
    hug: onPlayer(1), joey: onPlayer(0.7, 5), bellow: fromSeat(3), sigh: toPlayer(), lullaby: onPlayer(1.2), 'hold-fast': onPlayer(2, 8),
  },
  elephant: {
    'trunk-swat': toPlayer(), 'mud-wallow': onPlayer(2), 'ear-fan': toPlayer(), trumpet: fromSeat(4),
  },
  lion: {
    roar: fromDeity(2.5), crosswind: onPlayer(1.2), 'long-grass': onPlayer(2), pounce: beside(2), scrape: onPlayer(1.6),
    'dusk-call': fromSeat(3), 'mane-flare': toPlayer(6), 'scruff-hold': onPlayer(1.6),
  },
  horse: {
    stamp: fromDeity(3, 8), gust: toPlayer(), leap: beside(2.5), wave: ahead(6), dust: onPlayer(2), shake: fromDeity(2.5),
  },
};

export function signOf(animal: string, attack: string): Sign | null {
  return SIGNS[animal]?.[attack] ?? null;
}
