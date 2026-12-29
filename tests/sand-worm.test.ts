import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { RIDE_CONTROLS, SandWorm, WORM, type WormBody, type WormHost } from '../src/entities/sand-worm';
import { BINDINGS, DEVICES, contextsFor } from '../src/input/bindings';
import { boxHits, horizontalSweepHits } from '../src/physics/voxel-collide';
import { WORM_DESERT_R, WORM_STEER_R } from '../src/world/worm-desert';

const GROUND = 20;
const DT = 1 / 60;

function rig(seed = 7, overrides: Partial<WormHost> = {}) {
  const rng = new Rng(seed);
  const cracks: [number, number, number][] = [];
  const host: WormHost = { ground: () => GROUND, random: () => rng.next(), crack: (x, z, i) => cracks.push([x, z, i]), ...overrides };
  const worm = new SandWorm(host, 0, 0);
  const body: WormBody = { x: 10, y: GROUND, z: -6, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true };
  return { worm, body, cracks };
}

/** One frame of a body that does not walk: the worm moves, carries it, gravity pulls, the back holds it. */
function frame(worm: SandWorm, b: WormBody, jumped = false) {
  worm.update(DT, b, true);
  worm.carry(b, DT);
  if (!b.onGround || b.y > GROUND) { b.vy -= 28 * DT; b.y += b.vy * DT; }
  b.onGround = false;
  if (b.y <= GROUND) { b.y = GROUND; b.vy = 0; b.onGround = true; }
  return worm.support(b, jumped);
}

function until(worm: SandWorm, b: WormBody, state: string, max = 60 * 60) {
  for (let i = 0; i < max && worm.state !== state; i++) frame(worm, b);
  expect(worm.state).toBe(state);
}

/** Up to the swim, and on until the whole back has come out of the cobra's rise and lies level over the sand. */
function swimLevel(worm: SandWorm, b: WormBody) {
  until(worm, b, 'cruise');
  const level = () => { const tops = worm.segments.map(s => s.top); return Math.max(...tops) - Math.min(...tops) < 3.5; };
  for (let i = 0; i < 60 * 20 && !level(); i++) frame(worm, b);
  expect(level()).toBe(true);
  for (let i = 0; i < 60; i++) frame(worm, b);
}

/** Sets the body on the top of segment k (as if it had climbed there) and lets the back take it. */
function standOn(worm: SandWorm, b: WormBody, k: number) {
  const s = worm.segments[k];
  (worm as { rider: unknown }).rider = null;
  b.x = s.x; b.z = s.z; b.y = s.top; b.vy = 0; b.onGround = false;
  expect(worm.support(b, false)).toBe('mounted');
  expect(worm.rider?.seg).toBe(k);
}

describe('evading a moving hostile plate (#687)', () => {
  function contact(overrides: Partial<WormHost> = {}) {
    const { worm, body } = rig(7, { excavatesLandmarks: true, ...overrides });
    until(worm, body, 'cruise');
    for (let i = 0; i < 180; i++) worm.update(DT, null, true);
    const s = worm.segments[0], side = [-s.hz, s.hx] as const;
    const front = (u: number, y = GROUND, w = 3) => {
      Object.assign(body, { x: s.x + s.hx * u + side[0] * w, y, z: s.z + s.hz * u + side[1] * w });
    };
    const along = (x: number, z: number) => (x - s.x) * s.hx + (z - s.z) * s.hz;
    return { worm, body, s, side, front, along };
  }

  it('keeps sideways velocity and gives a single directional kick, not automatic lift', () => {
    const { worm, body: b, s, side, front, along } = contact();
    front(4.75);
    expect(worm.shoveEscape(b, ...side)).toBeNull(); // no contact before support
    b.vx = -s.hx * 4 + side[0] * 2; b.vz = -s.hz * 4 + side[1] * 2;
    expect(worm.support(b, false)).toBe('none');
    expect(along(b.x, b.z)).toBeCloseTo(4.801);
    expect(b.vx * side[0] + b.vz * side[1]).toBeCloseTo(2);
    expect(worm.shoveEscape(b, 0, 0)).toBeNull();
    expect(worm.shoveEscape(b, -s.hx, -s.hz)).toBeNull(); // still trying to walk directly into it
    const escape = worm.shoveEscape(b, ...side);
    expect(escape).not.toBeNull();
    expect(escape![0] * side[0] + escape![1] * side[1]).toBeCloseTo(WORM.shoveSide);
    expect(escape![0] * s.hx + escape![1] * s.hz).toBeCloseTo(WORM.shoveAhead);
    expect(b.y).toBe(GROUND); expect(b.vy).toBe(0);
    front(4.75);
    worm.support(b, false); // a new contact frame cannot re-arm a second kick
    expect(worm.shoveEscape(b, ...side)).toBeNull();
  });

  it('does not arm on a receding face, tame or legacy worm, or after the contact lapses', () => {
    const { worm, body, side, front } = contact();
    front(-4.75);
    worm.support(body, false); // back face is moving away from this feet position
    expect(worm.shoveEscape(body, ...side)).toBeNull();
    front(4.75); worm.support(body, false);
    worm.update(WORM.shoveGrace + 0.01, null, true);
    expect(worm.shoveEscape(body, ...side)).toBeNull();
    const tame = contact();
    tame.worm.tamed = true;
    tame.front(4.75); tame.worm.support(tame.body, false);
    expect(tame.worm.shoveEscape(tame.body, ...tame.side)).toBeNull();
    const old = contact({ excavatesLandmarks: false, solidTerrain: () => false });
    old.front(4.75); old.worm.support(old.body, false);
    expect(old.along(old.body.x, old.body.z)).toBeCloseTo(4.801);
    expect(old.worm.shoveEscape(old.body, ...old.side)).toBeNull();
  });

  it('does not cut a solid corner even when both ends of a short diagonal are clear', () => {
    const solid = (x: number, y: number, z: number) => x === 0 && y === 20 && z === 0;
    const { worm, body: b, s } = contact({ solidTerrain: solid });
    const h = Math.SQRT1_2, face = WORM.plate / 2 + b.hw + 1e-3;
    Object.assign(s, { x: 1.35 - h * face, z: 1.21 + h * face, hx: h, hz: -h, top: 24, y: 16 });
    Object.assign(b, { x: 1.21, y: 20, z: 1.35 });
    const hits = (x: number, z: number) => boxHits(solid, x, b.y, z, b.hw, b.h);
    expect(hits(b.x, b.z)).toBe(false);
    expect(hits(1.35, 1.21)).toBe(false);
    expect(hits(1.28, 1.28)).toBe(true);
    expect(horizontalSweepHits(solid, b, 1.35, b.y, 1.21)).toBe(true);
    expect(horizontalSweepHits(solid, b, 1.35, b.y, 1.30)).toBe(false);
    worm.support(b, false);
    expect(b.x).toBeCloseTo(1.21);
    expect(b.z).toBeCloseTo(1.35);
  });

  it('cannot cross a wall even when the shove destination is beyond it', () => {
    const solid = (x: number, y: number, z: number) => x === 3 && y === 20 && z === 0;
    const { worm, body: b, s } = contact({ solidTerrain: solid });
    Object.assign(s, { x: 0.5, z: 0.5, hx: 1, hz: 0, top: 24, y: 16 });
    Object.assign(b, { x: 1.5, y: 20, z: 0.5 });
    expect(boxHits(solid, 5.301, b.y, b.z, b.hw, b.h)).toBe(false);
    worm.support(b, false);
    expect(b.x).toBeCloseTo(1.5);
  });

  it('reconciles a falling toe to the adjacent floor, but never climbs a ledge or clips a roof', () => {
    let roof = false;
    const solid = (x: number, y: number, z: number) => x === 5 && z === 0 && (y === 19 || (roof && y === 21));
    const { worm, body: b, s } = contact({ solidTerrain: solid });
    Object.assign(s, { x: 0.5, z: 0.5, hx: 1, hz: 0, top: 24, y: 16 });
    Object.assign(b, { x: 4.65, y: 19.85, z: 0.5, vy: -1 });
    worm.support(b, false);
    expect(b.x).toBeCloseTo(4.65);
    expect(b.y).toBeCloseTo(19.85);
    roof = true;
    b.y = 19.95;
    worm.support(b, false);
    expect(b.x).toBeCloseTo(4.65);
    expect(b.y).toBeCloseTo(19.95);
    roof = false;
    worm.support(b, false);
    expect(b.x).toBeCloseTo(5.301);
    expect(b.y).toBe(GROUND);
    expect(b.vy).toBe(0);
    expect(b.onGround).toBe(true);
  });
});

describe('the worm of the deep desert (#354)', () => {
  it('cracks the ground in a line that runs toward where it rises, which points at the player', () => {
    const { worm, body, cracks } = rig();
    until(worm, body, 'telegraph');
    const line = worm.crackLine;
    expect(line.length).toBe(WORM.crackCells);
    // the last crack is the leap point, the first the farthest behind it
    expect(line[line.length - 1]).toEqual([Math.floor(worm.emerge[0]), Math.floor(worm.emerge[1])]);
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i];
      expect((bx - ax) * worm.dir[0] + (bz - az) * worm.dir[1]).toBeGreaterThan(0);
    }
    // the leap goes toward the player: the player stands emergeDist ahead of the point along the line
    expect(worm.emerge[0] + worm.dir[0] * WORM.emergeDist).toBeCloseTo(body.x, 5);
    expect(worm.emerge[1] + worm.dir[1] * WORM.emergeDist).toBeCloseTo(body.z, 5);
    until(worm, body, 'rear');
    // broken one after another, in that order, before it rises
    expect(cracks.map(c => c[2])).toEqual([...Array(WORM.crackCells).keys()]);
    expect(cracks.map(([x, z]) => [x, z])).toEqual(line);
  });

  it('rises out of the sand like a cobra toward the player and then swims with its back over the sand', () => {
    const { worm, body } = rig();
    until(worm, body, 'rear');
    const peak = { y: -Infinity };
    while (worm.state !== 'cruise') { frame(worm, body); peak.y = Math.max(peak.y, worm.head.y); }
    expect(peak.y).toBeGreaterThan(GROUND + WORM.cobra.height - 2);
    for (let i = 0; i < 600; i++) frame(worm, body);
    // the head swims with its back BACK_RISE over the sand
    const s0 = worm.segments[0];
    expect(s0.y + WORM.radius).toBeCloseTo(GROUND + WORM.backRise, 0);
    // diameter 15 to 20 (owner)
    expect(WORM.radius * 2).toBeGreaterThanOrEqual(15);
    expect(WORM.radius * 2).toBeLessThanOrEqual(20);
  });

  it('carries a body that stands on its back, the whole width of the body', () => {
    const { worm, body } = rig();
    swimLevel(worm, body);
    standOn(worm, body, 5);
    const s = worm.segments[5];
    // the back is a platform across the whole width: a step near the flank lands too
    body.x = s.x - s.hz * (WORM.radius - 0.5); body.z = s.z + s.hx * (WORM.radius - 0.5); body.y = s.top;
    expect(worm.support(body, false)).toBe('none');
    expect(worm.rider?.seg).toBe(5);
    const x0 = body.x, z0 = body.z;
    for (let i = 0; i < 60; i++) frame(worm, body);
    // attached: one second later the body has moved with the worm and is still on its back
    expect(Math.hypot(body.x - x0, body.z - z0)).toBeGreaterThan(WORM.speed * 0.6);
    expect(worm.rider).not.toBeNull();
    expect(body.y).toBeGreaterThan(GROUND + 1);
  });

  it('a body that jumps on the back keeps the worm\'s motion in the air and lands on the back again', () => {
    const { worm, body } = rig();
    swimLevel(worm, body);
    standOn(worm, body, 5);
    for (let i = 0; i < 10; i++) frame(worm, body);
    let landed = false, airborne = 0;
    const x0 = body.x, z0 = body.z;
    body.vy = 8.4; body.onGround = false;
    for (let i = 0; i < 120 && !landed; i++) {
      frame(worm, body);
      if (worm.rider) landed = airborne > 5; else airborne++;
    }
    expect(airborne).toBeGreaterThan(5);
    expect(landed).toBe(true);
    // carried through the air at the worm's speed (about 6 blocks a second for the jump's half second and more)
    expect(Math.hypot(body.x - x0, body.z - z0)).toBeGreaterThan(WORM.speed * airborne / 60 * 0.7);
    expect(body.y).toBeGreaterThan(GROUND + 1);
  });

  it('lets a rider walk up onto a plate that rides above their own, without a jump and without being pushed back', () => {
    const { worm, body } = rig();
    swimLevel(worm, body);
    // wait for the wave to lift plate 3 more than a step over plate 4
    for (let i = 0; i < 600 && worm.segments[3].top - worm.segments[4].top < WORM.land + 0.2; i++) worm.update(DT, null, true);
    const s = worm.segments[3], back = worm.segments[4];
    expect(s.top - back.top).toBeGreaterThan(WORM.land);
    standOn(worm, body, 4);
    let highest = 0;
    for (let i = 0; i < 240 && worm.rider?.seg !== 3; i++) {
      const to = worm.segments[3], l = Math.hypot(to.x - body.x, to.z - body.z), from = body.y;
      worm.update(DT, body, true);
      worm.carry(body, DT);
      body.x += (to.x - body.x) / l * 4.6 * DT; body.z += (to.z - body.z) / l * 4.6 * DT;
      expect(worm.support(body, false)).toBe('none');
      expect(worm.rider).not.toBeNull();
      highest = Math.max(highest, Math.abs(body.y - from));
    }
    expect(worm.rider?.seg).toBe(3);
    expect(body.y).toBeGreaterThanOrEqual(worm.segments[3].top - 1e-6);
    expect(highest).toBeLessThan(0.4);
  });

  it('only a positive intention on the head, from a rider on the head, counts; nothing else does anything', () => {
    const { worm, body } = rig();
    swimLevel(worm, body);
    const head = () => worm.segments[0];
    const at = () => [head().x, head().top - 1, head().z] as const;
    // no rider: a positive intention on the head is spent and does nothing
    expect(worm.intention(...at(), true)).toBe('nothing');
    // a rider away from the head: nothing
    standOn(worm, body, 4);
    expect(worm.intention(...at(), true)).toBe('nothing');
    // a rider on the head, a negative intention: nothing; a thousand of them: still nothing, no intention kills it
    standOn(worm, body, 0);
    for (let i = 0; i < 1000; i++) expect(worm.intention(...at(), false)).toBe('nothing');
    expect(worm.warmth).toBe(0);
    expect(worm.visible).toBe(true);
    expect(Object.keys(worm)).not.toContain('hp');
    expect(worm.dead).toBe(false);
    // a positive one on the body (not the head), from the head: nothing
    const s3 = worm.segments[3];
    expect(worm.intention(s3.x, s3.top - 1, s3.z, true)).toBe('nothing');
    // a positive one on the head, from the head: counted
    expect(worm.intention(...at(), true)).toBe('calm');
    expect(worm.warmth).toBe(1);
    // far from the worm: a miss (the intention flies on)
    expect(worm.intention(head().x + 200, head().top, head().z, true)).toBe('miss');
  });

  it('counts actual positive power once per valid hit and preserves legacy progress safely', () => {
    const { worm, body } = rig();
    swimLevel(worm, body);
    standOn(worm, body, 0);
    const h = worm.segments[0];
    expect(worm.intention(h.x, h.top - 1, h.z, true, 3.5)).toBe('calm');
    expect(worm.warmth).toBe(3.5);
    expect(worm.intention(h.x, h.top - 1, h.z, true, 100)).toBe('calm');
    expect(worm.warmth).toBe(103.5);
    expect(worm.intention(h.x, h.top - 1, h.z, false, 9999)).toBe('nothing');
    expect(worm.warmth).toBe(103.5);
    expect(worm.intention(h.x, h.top - 1, h.z, true, WORM.tamePower - 103.5 - 0.02)).toBe('calm');
    expect(worm.tamed).toBe(false);
    expect(worm.intention(h.x, h.top - 1, h.z, true, 0.02)).toBe('tame');
    expect(worm.warmth).toBe(WORM.tamePower);
    const save = worm.saveState();
    expect(save.warmthVersion).toBe(1);
    const copy = rig().worm;
    copy.loadState(save);
    expect(copy.tamed).toBe(true);
    const old = { ...save, warmthVersion: undefined, tamed: false, warmth: 11 };
    copy.loadState(old);
    expect(copy.warmth).toBe(11);
    expect(copy.tamed).toBe(false);
    copy.loadState({ ...old, warmth: 12, tamed: true });
    expect(copy.tamed).toBe(true);
    expect(copy.warmth).toBe(12);
  });

  it('is tame after exactly its fixed total of positive force', () => {
    const { worm, body } = rig();
    swimLevel(worm, body);
    standOn(worm, body, 0);
    const hit = () => { const h = worm.segments[0]; return worm.intention(h.x, h.top - 1, h.z, true, 100); };
    for (let i = 1; i < WORM.tamePower / 100; i++) { expect(hit()).toBe('calm'); expect(worm.tamed).toBe(false); }
    expect(hit()).toBe('tame');
    expect(worm.tamed).toBe(true);
    expect(worm.seated).toBe(true);
  });

  it('a tame worm is steered from its head up to the desert\'s edge, an invisible wall, and never past it', () => {
    const { worm, body } = rig();
    swimLevel(worm, body);
    standOn(worm, body, 0);
    for (let i = 0; i < WORM.tamePower / 100; i++) { const h = worm.segments[0]; worm.intention(h.x, h.top - 1, h.z, true, 100); }
    // steer east, then keep pressing outward for two minutes
    let farthest = 0, sawEdge = false, bodyFar = 0;
    for (let i = 0; i < 60 * 120; i++) {
      const h = worm.head;
      const out = Math.hypot(h.x, h.z) > 1 ? [h.x, h.z] : [1, 0];
      worm.steer(out[0], out[1]);
      frame(worm, body);
      farthest = Math.max(farthest, Math.hypot(worm.head.x, worm.head.z));
      for (const s of worm.segments) bodyFar = Math.max(bodyFar, Math.hypot(s.x, s.z) + WORM.radius);
      sawEdge ||= worm.heldAtEdge;
      expect(worm.seated, `frame ${i}`).toBe(true);
    }
    expect(sawEdge).toBe(true);
    // the limit is the desert's edge: the head rides against it, and the whole body stays on the deep sand
    expect(WORM_STEER_R).toBe(WORM_DESERT_R - WORM.radius);
    expect(farthest).toBeLessThanOrEqual(WORM_STEER_R + 1e-6);
    expect(farthest).toBeGreaterThan(WORM_STEER_R - 1);
    expect(bodyFar).toBeLessThanOrEqual(WORM_DESERT_R + 0.5);
    // and it turns where it is told: steered back toward the centre from the wall, it comes away from it
    const r0 = Math.hypot(worm.head.x, worm.head.z);
    for (let i = 0; i < 60 * 5; i++) { worm.steer(-worm.head.x, -worm.head.z); frame(worm, body); }
    expect(Math.hypot(worm.head.x, worm.head.z)).toBeLessThan(r0 - 20);
  });

  it('a tame worm turns quickly: it reverses its course at full speed in under three seconds, a wild one does not', () => {
    expect(WORM.tameTurn).toBeGreaterThanOrEqual(WORM.turn * 10);
    const { worm, body } = rig();
    swimLevel(worm, body);
    standOn(worm, body, 0);
    for (let i = 0; i < WORM.tamePower / 100; i++) { const h = worm.segments[0]; worm.intention(h.x, h.top - 1, h.z, true, 100); }
    // put it in the middle of the desert, then ask for the opposite of where it goes
    for (let i = 0; i < 60 * 30; i++) { const h = worm.head; worm.steer(-h.x, -h.z); frame(worm, body); }
    const dir = () => { const s = worm.segments[0]; return [s.hx, s.hz]; };
    const [hx, hz] = dir();
    let t = 0;
    for (; t < 3 * 60; t++) { worm.steer(-hx, -hz); frame(worm, body); const [x, z] = dir(); if (x * -hx + z * -hz > 0.95) break; }
    expect(t / 60).toBeLessThan(3);
    const moved = { x: worm.head.x, z: worm.head.z };
    frame(worm, body);
    expect(Math.hypot(worm.head.x - moved.x, worm.head.z - moved.z) * 60).toBeCloseTo(WORM.tameSpeed, 0);
    expect(Math.PI / WORM.turn).toBeGreaterThan(20);
  });

  it('gives nothing for leaving an untamed worm, and the dismount exactly once after taming', () => {
    const { worm, body } = rig();
    swimLevel(worm, body);
    standOn(worm, body, 0);
    // untamed: stepping down to the sand is no dismount
    body.x += 60; body.y = GROUND; body.onGround = true;
    expect(worm.support(body, false)).toBe('none');
    // tame it, then jump off from the head
    standOn(worm, body, 0);
    for (let i = 0; i < WORM.tamePower / 100; i++) { const h = worm.segments[0]; worm.intention(h.x, h.top - 1, h.z, true, 100); }
    expect(worm.rewarded).toBe(false);
    frame(worm, body);
    expect(worm.support(body, true)).toBe('dismounted');
    expect(worm.rewarded).toBe(true);
    expect(body.onGround).toBe(true);
    expect(body.y).toBe(GROUND);
    expect(worm.rider).toBeNull();
    // never twice: it dives and leaves the desert for the rest of the run
    let again = 0;
    for (let i = 0; i < 60 * 120; i++) if (frame(worm, body) === 'dismounted') again++;
    expect(again).toBe(0);
    expect(worm.state).toBe('gone');
  });

  it('a tame worm stepped off by walking (not jumping) also pays the dismount, on the ground', () => {
    const { worm, body } = rig();
    swimLevel(worm, body);
    standOn(worm, body, 0);
    for (let i = 0; i < WORM.tamePower / 100; i++) { const h = worm.segments[0]; worm.intention(h.x, h.top - 1, h.z, true, 100); }
    frame(worm, body);
    // off the back, still in the air: no dismount yet
    body.x += 40; body.y = GROUND + 3; body.vy = 0;
    worm.update(DT, body, true);
    body.onGround = false;
    expect(worm.support(body, false)).toBe('none');
    body.y = GROUND; body.onGround = true;
    expect(worm.support(body, false)).toBe('dismounted');
  });

});

describe('safe tame dismounts in live voxel terrain', () => {
  function seat(solidTerrain: NonNullable<WormHost['solidTerrain']>, overrides: Partial<WormHost> = {}) {
    let live = false;
    const r = rig(7, { ...overrides, solidTerrain: (x, y, z) => y < GROUND || (live && solidTerrain(x, y, z)) });
    const { worm, body } = r;
    swimLevel(worm, body);
    standOn(worm, body, 0);
    const h = worm.segments[0];
    worm.intention(h.x, h.top - 1, h.z, true, WORM.tamePower);
    expect(worm.seated).toBe(true);
    frame(worm, body);
    Object.assign(worm.segments[0], { x: .5, y: GROUND - 2, z: .5, top: GROUND + 6, hx: 1, hz: 0 });
    Object.assign(body, { x: .5, y: GROUND + 6, z: .5 });
    live = true;
    return r;
  }

  it('tries the opposite flank instead of placing the body inside the diamond wall', () => {
    const wall = (x: number, y: number, z: number) => x === 0 && z === 11 && y >= GROUND;
    const { worm, body } = seat(wall);
    expect(worm.support(body, true)).toBe('dismounted');
    expect(body.z).toBeLessThan(0);
    expect(body.y).toBe(GROUND);
    expect(body.onGround).toBe(true);
    expect(boxHits(wall, body.x, body.y, body.z, body.hw, body.h)).toBe(false);
  });

  it('lands on a real raised terrace rather than inside the procedural ground column', () => {
    const terrace = (_x: number, y: number, z: number) => z >= 10 && y < GROUND + 2;
    const { worm, body } = seat(terrace);
    expect(worm.support(body, true)).toBe('dismounted');
    expect(body.z).toBeGreaterThan(10);
    expect(body.y).toBe(GROUND + 2);
    expect(boxHits(terrace, body.x, body.y, body.z, body.hw, body.h)).toBe(false);
  });

  it('does not cross enclosing walls or award the dismount until an exit is available', () => {
    let closed = true;
    const { worm, body } = seat((x, _y, z) => closed && (Math.abs(x) === 1 || Math.abs(z) === 1));
    const before = { ...body };
    expect(worm.support(body, true)).toBe('none');
    expect(body).toEqual(before);
    expect(worm.seated).toBe(true);
    expect(worm.rewarded).toBe(false);
    closed = false;
    expect(worm.support(body, true)).toBe('dismounted');
    expect(worm.support(body, true)).not.toBe('dismounted');
  });

  it('rejects hazards and does not award an automatic dismount to an overlapping body', () => {
    const hazard = (_x: number, y: number, z: number) => z >= 10 && y === GROUND;
    const block = (x: number, y: number) => x === 60 && y === GROUND + 1;
    const manual = seat(block, { dismountHazard: hazard });
    expect(manual.worm.support(manual.body, true)).toBe('dismounted');
    expect(manual.body.z).toBeLessThan(0);
    const { worm, body } = seat(block);
    worm.rider = null;
    Object.assign(body, { x: 60.5, y: GROUND, z: .5, onGround: true });
    expect(worm.support(body, false)).toBe('none');
    expect(worm.rewarded).toBe(false);
    body.x = 62.5; body.y = GROUND + 1;
    expect(worm.support(body, false)).toBe('none');
    body.y = GROUND;
    expect(worm.support(body, false)).toBe('dismounted');
  });
});

describe('taming is a calm filled by positive force, shown as the worm\'s colour (#648, the owner\'s answers)', () => {
  /** A worm swimming, the body seated on its head. */
  function onHead(seed = 7) {
    const r = rig(seed);
    swimLevel(r.worm, r.body);
    standOn(r.worm, r.body, 0);
    return r;
  }
  const hitHead = (worm: SandWorm, force: number, positive = true) => {
    const h = worm.segments[0];
    return worm.intention(h.x, h.top - 1, h.z, positive, force);
  };

  it('the total is one fixed number between 1000 and 4000, the same for every seed', () => {
    expect(WORM.tamePower).toBeGreaterThanOrEqual(1000);
    expect(WORM.tamePower).toBeLessThanOrEqual(4000);
    for (const seed of [1, 7, 42]) {
      const { worm } = onHead(seed);
      hitHead(worm, WORM.tamePower - 1);
      expect(worm.tamed).toBe(false);
      expect(hitHead(worm, 1)).toBe('tame');
    }
  });

  it('only positive force on the head, from a rider on the head, fills it; each hit adds its own force, not a count', () => {
    const { worm, body } = onHead();
    hitHead(worm, 10, false);
    expect(worm.warmth).toBe(0);
    const s3 = worm.segments[3];
    worm.intention(s3.x, s3.top - 1, s3.z, true, 50);
    expect(worm.warmth).toBe(0);
    hitHead(worm, 3.5);
    hitHead(worm, 40);
    expect(worm.warmth).toBe(43.5);
    // the rider off the head: the head does not count it
    standOn(worm, body, 5);
    hitHead(worm, 500);
    expect(worm.warmth).toBe(43.5);
  });

  it('never resets: the bar keeps its fill through time, a dive, a new surfacing and a run save', () => {
    const { worm, body } = onHead();
    hitHead(worm, 700);
    expect(worm.calmAt).toBe(worm.clock);
    // the rider leaves; the worm sinks and rises again; nothing drains the bar
    body.x += 80; body.y = GROUND; body.onGround = true; body.vy = 0;
    worm.support(body, false);
    until(worm, body, 'dive', 60 * 120);
    until(worm, body, 'hidden', 60 * 60);
    expect(worm.warmth).toBe(700);
    const copy = rig().worm;
    copy.loadState(worm.saveState());
    expect(copy.warmth).toBe(700);
    expect(copy.tamed).toBe(false);
    until(worm, body, 'cruise', 60 * 120);
    expect(worm.warmth).toBe(700);
    for (let i = 0; i < 300; i++) frame(worm, body);
    standOn(worm, body, 0);
    hitHead(worm, WORM.tamePower - 700);
    expect(worm.tamed).toBe(true);
  });

  it('Remember Breathing\'s beam counts only where it meets the head from above', () => {
    const { worm, body } = onHead();
    const h = () => worm.segments[0];
    const mouth = () => ({ x: body.x, y: body.y + 1.6, z: body.z });
    // from the rider's mouth, down into the head: it counts, with the beam's force
    const down = () => [mouth(), { x: h().x, y: h().top - 4, z: h().z }];
    expect(worm.breath(down(), true, 7)?.answer).toBe('calm');
    expect(worm.warmth).toBe(7);
    // a negative breath from above: nothing
    expect(worm.breath(down(), false, 7)?.answer).toBe('nothing');
    // level, into the side of the head (a breath from the sand beside it): spent, nothing
    const side = { x: h().x - h().hz * 20, y: h().top - 3, z: h().z + h().hx * 20 };
    expect(worm.breath([side, { x: h().x, y: h().top - 3, z: h().z }], true, 7)?.answer).toBe('nothing');
    // from below, going up into the head: nothing
    expect(worm.breath([{ x: h().x, y: GROUND - 30, z: h().z }, { x: h().x, y: h().top - 1, z: h().z }], true, 7)?.answer).toBe('nothing');
    // from above, but onto the body behind the head: nothing
    const s4 = worm.segments[4];
    expect(worm.breath([{ x: s4.x, y: s4.top + 6, z: s4.z }, { x: s4.x, y: s4.top - 3, z: s4.z }], true, 7)?.answer).toBe('nothing');
    // a breath that never meets it misses
    expect(worm.breath([{ x: h().x + 300, y: 80, z: h().z }, { x: h().x + 300, y: 0, z: h().z }], true, 7)).toBeNull();
    expect(worm.warmth).toBe(7);
    // the rider off the head: from above, still nothing
    standOn(worm, body, 3);
    expect(worm.breath([{ x: h().x, y: h().top + 3, z: h().z }, { x: h().x, y: h().top - 3, z: h().z }], true, 7)?.answer).toBe('nothing');
    expect(worm.warmth).toBe(7);
  });

  it('on a tame head each press of jump lifts the head a step, capped, and it falls back; a press never steps off', () => {
    const { worm, body } = onHead();
    hitHead(worm, WORM.tamePower);
    expect(worm.seated).toBe(true);
    for (let i = 0; i < 30; i++) frame(worm, body);
    const R = WORM.raise, rest = () => GROUND + WORM.backRise - WORM.radius;
    expect(worm.seatJump(DT, true, true)).toBe('rise');
    expect(worm.lift).toBe(R.step);
    for (let i = 0; i < 6; i++) { worm.seatJump(DT, false, false); worm.seatJump(DT, true, false); }
    expect(worm.lift).toBe(R.cap);
    // the head never rises past the cap, pressed as often as you like
    let top = -Infinity;
    for (let i = 0; i < 60 * 3; i++) {
      if (i % 10 === 0) worm.seatJump(DT, true, false); else worm.seatJump(DT, false, false);
      frame(worm, body);
      top = Math.max(top, worm.head.y);
      expect(worm.lift).toBeLessThanOrEqual(R.cap);
      expect(worm.seated).toBe(true);
    }
    expect(top).toBeGreaterThan(rest() + R.cap - 2);
    expect(top).toBeLessThanOrEqual(rest() + R.cap + 1e-6);
    // it falls back to swimming once the presses stop
    for (let i = 0; i < 60 * 6; i++) { worm.seatJump(DT, false, false); frame(worm, body); }
    expect(worm.lift).toBe(0);
    expect(worm.head.y).toBeCloseTo(rest(), 0);
    // held: steps off after DISMOUNT_HOLD_S, not before
    expect(worm.seatJump(DT, true, true)).toBe('rise');
    let t = 0, act = 'none';
    while (act === 'none' && t < 2) { act = worm.seatJump(DT, false, true); t += DT; }
    expect(act).toBe('stepOff');
    expect(t).toBeGreaterThanOrEqual(R.dismountHoldS - 2 * DT);
    expect(worm.support(body, true)).toBe('dismounted');
  });

  it('jump does nothing to a wild worm\'s head, nor a held jump from before the seat', () => {
    const { worm } = onHead();
    expect(worm.seatJump(DT, true, true)).toBe('none');
    expect(worm.lift).toBe(0);
    hitHead(worm, WORM.tamePower);
    for (let i = 0; i < 120; i++) expect(worm.seatJump(DT, false, true)).toBe('none');
  });

  it('the crouch steps off a tame head at once, as the held jump does; on a wild worm it does nothing here', () => {
    const wild = onHead();
    expect(wild.worm.seatJump(DT, false, false, true)).toBe('none');
    const { worm, body } = onHead();
    hitHead(worm, WORM.tamePower);
    for (let i = 0; i < 30; i++) frame(worm, body);
    expect(worm.seatJump(DT, false, false, true)).toBe('stepOff');
    // the crouch wins over a press of jump in the same frame: no rise, the step off
    expect(worm.seatJump(DT, true, true, true)).toBe('stepOff');
    expect(worm.lift).toBe(0);
    expect(worm.support(body, true)).toBe('dismounted');
  });

  it('the swallowed blasts are their own count: they never touch the calm, and a worm that swallowed two is still tamed', () => {
    const { worm } = onHead();
    hitHead(worm, 300);
    const s = worm.segments[0];
    const mouth = [s.x + s.hx * (WORM.plate / 2 - 0.5), s.top - WORM.radius, s.z + s.hz * (WORM.plate / 2 - 0.5)] as const;
    expect(worm.explosive(...mouth)).toBe('swallowed');
    expect(worm.explosive(...mouth)).toBe('swallowed');
    expect(worm.mouthBlasts).toBe(2);
    expect(worm.warmth).toBe(300);
    expect(hitHead(worm, WORM.tamePower - 300)).toBe('tame');
    expect(worm.mouthBlasts).toBe(2);
    // tame, its mouth no longer counts
    expect(worm.explosive(...mouth)).not.toBe('killed');
    expect(worm.dead).toBe(false);
  });
});

describe('riding the worm is mapped on every device (#354, sotano-controls)', () => {
  it('stepping off is the held jump or the crouch (#648)', () => {
    expect(RIDE_CONTROLS.dismount).toEqual(['jump', 'crouch']);
    expect(RIDE_CONTROLS.rise).toEqual(['jump']);
  });

  it('every verb of the ride is an existing action, live in play on keyboard and mouse, gamepad and touch', () => {
    const verbs = new Set(Object.values(RIDE_CONTROLS).flat());
    for (const v of verbs) {
      const b = BINDINGS.find(x => x.action === v);
      expect(b, v).toBeDefined();
      for (const d of DEVICES) expect(contextsFor(b!, d), `${v} on ${d}`).toContain('play');
      expect((b!.keyboard.keys?.length ?? 0) + (b!.keyboard.mouse?.length ?? 0) + (b!.keyboard.toggle?.length ?? 0) + (b!.keyboard.mouseMove ? 1 : 0), `${v} keyboard`).toBeGreaterThan(0);
      expect((b!.gamepad.buttons?.length ?? 0) + (b!.gamepad.stick ? 1 : 0), `${v} gamepad`).toBeGreaterThan(0);
      expect(b!.touch.control, `${v} touch`).not.toBe('none');
    }
  });
});

describe('the worm dies only of three explosions in its mouth (#354, owner corrections)', () => {
  /** A point in the mouth: just inside the head's front face, at its middle height. */
  const mouth = (worm: SandWorm) => {
    const s = worm.segments[0];
    return [s.x + s.hx * (WORM.plate / 2 - 0.5), s.top - WORM.radius, s.z + s.hz * (WORM.plate / 2 - 0.5)] as const;
  };
  const swimming = () => {
    const r = rig();
    swimLevel(r.worm, r.body);
    return r;
  };

  it('needs three: one bomb in its mouth does nothing, two do nothing, the third kills it', () => {
    const { worm, body } = swimming();
    expect(WORM.mouthBlasts).toBe(3);
    expect(worm.mouthAt(...mouth(worm))).toBe(true);
    expect(worm.explosive(...mouth(worm))).toBe('swallowed');
    expect(worm.dead).toBe(false);
    expect(worm.visible).toBe(true);
    expect(worm.explosive(...mouth(worm))).toBe('swallowed');
    expect(worm.dead).toBe(false);
    expect(worm.mouthBlasts).toBe(2);
    expect(worm.explosive(...mouth(worm))).toBe('killed');
    expect(worm.dead).toBe(true);
    // never rises again, and gives no dismount
    let events = 0;
    for (let i = 0; i < 60 * 120; i++) if (frame(worm, body) !== 'none') events++;
    expect(events).toBe(0);
    expect(worm.state).toBe('dead');
    expect(worm.rewarded).toBe(false);
  });

  it('its corpse stays lying in the sand where it died: whole, still, solid and harmless', () => {
    const { worm, body } = swimming();
    for (let i = 0; i < 3; i++) worm.explosive(...mouth(worm));
    expect(worm.dead).toBe(true);
    expect(worm.visible).toBe(false);
    expect(worm.solid).toBe(true);
    const corpse = worm.segments.map(s => ({ ...s }));
    expect(corpse.length).toBe(WORM.segments);
    // lying in the sand: the back a little over the ground, no wave
    for (const s of corpse) expect(s.top).toBeCloseTo(GROUND + WORM.backRise - 1, 5);
    // two minutes on, with a body beside it, it has not moved, struck or risen
    body.x = corpse[0].x + 30; body.z = corpse[0].z; body.y = GROUND; body.onGround = true;
    let hits = 0;
    for (let i = 0; i < 60 * 120; i++) { worm.update(DT, body, true); hits += worm.hits.length; worm.support(body, false); }
    expect(hits).toBe(0);
    expect(worm.segments.map(s => ({ ...s }))).toEqual(corpse);
    // it can be stood on, and it takes intentions and blasts without answering them
    standOn(worm, body, 6);
    const s = worm.segments[6];
    expect(worm.intention(s.x, s.top - 1, s.z, false)).toBe('nothing');
    expect(worm.intention(s.x, s.top - 1, s.z, true)).toBe('nothing');
    expect(worm.explosive(...mouth(worm))).toBe('body');
    expect(worm.mouthBlasts).toBe(3);
  });

  it('lays the kill\'s pedestal on the ground in front of its mouth, clear of the body; none while it lives', () => {
    const { worm } = swimming();
    expect(worm.pedestalSpot()).toBeNull();
    for (let i = 0; i < 3; i++) worm.explosive(...mouth(worm));
    const at = worm.pedestalSpot()!;
    const h = worm.segments[0];
    const face = [h.x + h.hx * WORM.plate / 2, h.z + h.hz * WORM.plate / 2];
    expect(Math.hypot(at.x + 0.5 - face[0], at.z + 0.5 - face[1])).toBeLessThanOrEqual(WORM.pedestalGap + 1.5);
    expect(at.y).toBe(GROUND);
    expect(worm.segmentAt(at.x + 0.5, at.y + 0.5, at.z + 0.5)).toBe(-1);
  });

  it('explosions on its body, behind the mouth, are not counted and do nothing', () => {
    const { worm } = swimming();
    const s = worm.segments[4], h = worm.segments[0];
    for (let i = 0; i < 10; i++) {
      expect(worm.explosive(s.x, s.top - 1, s.z)).toBe('body');
      expect(worm.explosive(h.x, h.top - 1, h.z)).toBe('body');
    }
    expect(worm.mouthBlasts).toBe(0);
    expect(worm.dead).toBe(false);
  });

  it('any explosion in its mouth counts, whatever it is, while it swims or dives; all add to one count', () => {
    const { worm, body } = swimming();
    // swimming: a bomb, a missile and an explosive crate in the mouth each count
    expect(worm.explosive(...mouth(worm))).toBe('swallowed');
    expect(worm.explosive(...mouth(worm))).toBe('swallowed');
    expect(worm.mouthBlasts).toBe(2);
    until(worm, body, 'dive');
    expect(worm.explosive(...mouth(worm))).toBe('killed');
    expect(worm.mouthBlasts).toBe(WORM.mouthBlasts);
    expect(worm.dead).toBe(true);
  });

  it('an explosion in its mouth late in the dive counts too', () => {
    const { worm, body } = swimming();
    until(worm, body, 'dive');
    while (worm.state === 'dive' && worm.t <= 2.5) frame(worm, body);
    if (worm.state === 'dive') {
      expect(worm.explosive(...mouth(worm))).toBe('swallowed');
      expect(worm.mouthBlasts).toBe(1);
    }
  });

  it('an explosion on its body, not in its mouth, is not counted', () => {
    const { worm } = swimming();
    const s = worm.segments[3];
    expect(worm.explosive(s.x, s.top - 1, s.z)).toBe('body');
    expect(worm.mouthBlasts).toBe(0);
  });

  it('keeps the count across its dives for the whole run', () => {
    const { worm, body } = swimming();
    expect(worm.explosive(...mouth(worm))).toBe('swallowed');
    expect(worm.explosive(...mouth(worm))).toBe('swallowed');
    // it dives, rests and rises again: the two still count
    until(worm, body, 'dive');
    until(worm, body, 'hidden');
    until(worm, body, 'cruise');
    expect(worm.mouthBlasts).toBe(2);
    for (let i = 0; i < 60; i++) frame(worm, body);
    expect(worm.explosive(...mouth(worm))).toBe('killed');
  });

  it('a rider on its back is dropped when it dies, with no reward', () => {
    const { worm, body } = swimming();
    standOn(worm, body, 3);
    worm.explosive(...mouth(worm));
    worm.explosive(...mouth(worm));
    expect(worm.rider).not.toBeNull();
    expect(worm.explosive(...mouth(worm))).toBe('killed');
    expect(worm.rider).toBeNull();
    body.y = GROUND; body.onGround = true;
    expect(worm.support(body, false)).toBe('none');
  });

  it('explosives far from it miss, and nothing explodes into a hidden worm', () => {
    const { worm, body } = rig();
    expect(worm.explosive(0, GROUND, 0)).toBe('miss');
    until(worm, body, 'cruise');
    const h = worm.segments[0];
    expect(worm.explosive(h.x + 300, h.top, h.z)).toBe('miss');
    expect(worm.mouthBlasts).toBe(0);
  });
});

describe('one way per run: ridden or slain (#354)', () => {
  it('a worm that gave its dismount no longer counts explosions in its mouth, so it cannot also be slain', () => {
    const { worm, body } = rig();
    swimLevel(worm, body);
    standOn(worm, body, 0);
    for (let i = 0; i < WORM.tamePower / 100; i++) { const h = worm.segments[0]; worm.intention(h.x, h.top - 1, h.z, true, 100); }
    frame(worm, body);
    expect(worm.support(body, true)).toBe('dismounted');
    expect(worm.state).toBe('dive');
    const s = worm.segments[0], at = [s.x + s.hx * (WORM.plate / 2 - 0.5), s.top - WORM.radius, s.z + s.hz * (WORM.plate / 2 - 0.5)] as const;
    for (let i = 0; i < 5; i++) expect(worm.explosive(...at)).not.toBe('killed');
    expect(worm.mouthBlasts).toBe(0);
    expect(worm.dead).toBe(false);
  });
});
