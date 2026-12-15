import type { Enemy, EnemyCtx } from './types';

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const WARN = 0.6;

// seq holds the floor height and flyY the underside of the ceiling. We never move the
// body here: the ordinary voxel sweep, gravity and its onGround flag own the whole route.
function column(e: Enemy, ctx: EnemyCtx, x: number, z: number, floor: number, roof: number) {
  if (!ctx.solid || !ctx.safe(e, x, floor, z)) return false;
  const i = Math.floor(x), k = Math.floor(z);
  for (let j = floor + 2; j < roof; j++) if (ctx.solid(i, j, k)) return false;
  return ctx.solid(i, roof, k);
}

/** Only take a connected wall with enough space to actually cut across the ceiling. */
function begin(e: Enemy, ctx: EnemyCtx) {
  const b = e.body;
  if (!ctx.solid || !b.onGround) return false;
  const floor = Math.round(b.y), x = Math.floor(b.x), z = Math.floor(b.z);
  for (const [dx, dz] of SIDES) {
    const i = Math.floor(b.x + dx * (b.hw + 0.1)), k = Math.floor(b.z + dz * (b.hw + 0.1));
    if (!ctx.solid(i, floor, k)) continue;
    let roof = floor;
    while (roof < floor + 7 && ctx.solid(i, roof, k) && !ctx.solid(x, roof, z)) roof++;
    if (roof < floor + 3 || !column(e, ctx, b.x, b.z, floor, roof)
      || !column(e, ctx, b.x - dx, b.z - dz, floor, roof)
      || !column(e, ctx, b.x - dx * 2, b.z - dz * 2, floor, roof)) continue;
    e.seq = floor; e.aimX = -dx; e.aimZ = -dz;
    e.flyY = roof - b.h - 0.02;
    e.state = 'climb'; e.timer = 3;
    b.vx = b.vz = 0;
    return true;
  }
  return false;
}

function release(e: Enemy, detach = false) {
  e.flyY = -1;
  e.wishX = e.wishZ = e.pulse = 0;
  e.state = detach ? 'detach' : 'move'; e.timer = detach ? 1.2 : 0; e.clock = 0;
}

/** One bounded detour per ring cycle. The caller attacks only after a real landing. */
export function overhead(e: Enemy, ctx: EnemyCtx, near: boolean) {
  const b = e.body;
  if (e.state === 'detach') {
    e.timer -= ctx.dt;
    if (!b.onGround && e.timer > 0) return true;
    release(e);
    return false;
  }
  if (e.state === 'move') {
    if (!near || e.faction !== 'projection' || e.clock < 1 || !begin(e, ctx)) return false;
  }
  if (!near || e.faction !== 'projection' || !ctx.solid) {
    release(e, true);
    return true;
  }
  e.timer -= ctx.dt;
  e.wishX = e.wishZ = 0;
  e.pulse = 0;
  if (e.state === 'fall') {
    if (b.onGround || e.timer <= 0) {
      release(e);
      if (b.onGround) e.clock = 4;
      return false;
    }
    return true;
  }
  const roof = Math.round(e.flyY + b.h);
  if (!column(e, ctx, b.x, b.z, e.seq, roof)) {
    release(e, true);
    return true;
  }
  if (e.state === 'climb') {
    const i = Math.floor(b.x - e.aimX * (b.hw + 0.12)), k = Math.floor(b.z - e.aimZ * (b.hw + 0.12));
    if (e.timer <= 0 || !ctx.solid(i, Math.floor(b.y), k)) {
      release(e, true);
      return true;
    }
    if (e.flyY - b.y < 0.08) { e.state = 'ceiling'; e.timer = 1.15; }
  } else if (e.state === 'ceiling') {
    const lead = b.hw + 0.45;
    if (e.timer > 0 && column(e, ctx, b.x + e.aimX * lead, b.z + e.aimZ * lead, e.seq, roof)) {
      e.wishX = e.aimX * 1.6; e.wishZ = e.aimZ * 1.6;
    } else {
      b.vx = b.vz = 0;
      e.state = 'hang'; e.timer = WARN;
      ctx.strike(e, { lead: WARN, live: 0, damage: 0, warns: true,
        shape: { kind: 'ring', x: b.x, y: e.seq, z: b.z, r: 0.5, width: 0.4, height: 1, grow: 0 } });
    }
  } else if (e.state === 'hang') {
    e.pulse = Math.min(1, 1 - e.timer / WARN);
    if (e.timer <= 0) { e.flyY = -1; e.state = 'fall'; e.timer = 1.2; }
  }
  return true;
}
