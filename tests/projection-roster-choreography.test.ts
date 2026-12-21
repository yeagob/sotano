import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { ENEMIES } from '../src/content/enemies';
import { Enemies, type EnemyHost } from '../src/entities/enemies';
import type { Actor } from '../src/entities/actors';
import { birthHp, type Enemy, type EnemyDef } from '../src/enemies/types';
import type { Hazards, Strike } from '../src/enemies/attacks';
import { Rng } from '../src/core/rng';

/** In a real room walker: states are advanced by actual voxel collision and attacks reach real actor gates. */
function arena(def: EnemyDef, hz = 60) {
  const b = { x: 4.5, y: 0, z: 5.5, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true };
  const p = { id: 1, kind: 'player', def: 'player', faction: 'self', room: 12, alive: true,
    body: b, hp: 1000, spawning: 0, tags: new Set<string>() } as unknown as Actor;
  const actors = [p], events: string[] = [], marks: Strike[] = [], hits: number[] = [];
  let taken = false, picked = false, frame = 0, max = 0, height = 0;
  let wall = -1;
  const host = {
    solid: (i: number, j: number, k: number) => i < 0 || k < 0 || i > 11 || k > 11 || j < 0 || j >= 6 || (i === wall && j < 3),
    draw: () => 0.5,
    actors: () => actors, actor: (id: number) => actors.find(a => a.id === id),
    worldVersion: () => 1, elemVersion: () => 0,
    room: () => ({ id: 12, x0: 0, z0: 0, hx: 0, hz: 0, y0: 0, w: 12, d: 12, height: 6 }),
    steer: () => null,
    hazard: () => null,
    burst: () => events.push('burst'),
    contact: (a: Enemy, t: Actor) => { if (t === p && a.contactDamage > 0) hits.push(a.contactDamage); },
    hurtActor: (_: Actor, hp: number) => hits.push(hp),
    affectActor: (_: Actor, effect: string) => { if (events.at(-1) !== effect) events.push(effect); },
    pushActor: () => {},
    projectileBlock: () => false, projectileHit: () => { if (!events.includes('projectile')) events.push('projectile'); },
    died() {}, particles() {}, cue: (s: string) => { if (events.at(-1) !== s) events.push(s); }, smash: () => false,
    arena: (_: Enemy, what: string) => events.push(what),
    pickupsIn: () => taken ? [] : [{ kind: 'key', x: 3.25, y: 0, z: 5.5, take() { taken = picked = true; } }],
  } as unknown as EnemyHost;
  const en = new Enemies(new THREE.Scene(), host);
  const x = def.id === 'shortcut' ? 0.24 : def.id === 'autopilot' ? 2 : 1.5;
  const e = en.spawn(def, 2, 12, x, 0, 5.5, birthHp(def), def.speed, def.contactDamage, new Set());
  actors.push(e); e.spawning = 0; e.timer = 1.44;
  if (def.id === 'not-yet') e.hp -= 3;
  const field = (en as unknown as { hazards: Hazards }).hazards, add = field.add.bind(field);
  field.add = (id, side, cause, strike, room) => {
    marks.push({ ...strike, shape: { ...strike.shape } });
    add(id, side, cause, strike, room);
  };
  function tick(seconds: number) {
    for (let i = 0; i < Math.round(seconds * hz); i++) {
      en.update(1 / hz); frame++;
      const pressure = en.pressure();
      max = Math.max(max, pressure.hazards);
      height = Math.max(height, e.body.y);
      if (pressure.projectiles && !events.includes('flight')) events.push('flight');
      if (e.state !== events.at(-1) && e.state !== 'move') events.push(e.state);
    }
  }
  return { en, e, p, host, actors, tick, events, marks, hits, wall: (x: number) => {wall = x;}, stats: () => ({ max, height, picked, frame }) };
}

type Check = (a: ReturnType<typeof arena>) => boolean;
const ev = (n: string): Check => a => a.events.includes(n);
const shape = (k: Strike['shape']['kind'], value?: number): Check =>
  a => a.marks.some(s => s.shape.kind === k && (value === undefined || s.damage === value));
const status = (k: 'slow' | 'mute' | 'hold'): Check =>
  a => a.marks.some(s => s.shape.kind === 'field' && s.shape.effect === k);

const checks: Record<string, Check> = {
  doubt: a => ev('decide')(a) && ev('commit')(a),
  critic: ev('flight'),
  panic: a => ev('burst')(a) && shape('ring', 0)(a),
  autopilot: shape('line', 0),
  craving: shape('pull'),
  impulse: a => shape('ring', 0)(a) && a.stats().height > 1.8,
  avoidance: a => ev('aim')(a) && ev('flight')(a),
  procrastination: shape('line', 0),
  distraction: a => ev('dart')(a) && shape('line', 0)(a),
  undertow: shape('sweep', 8),
  rumination: a => a.marks.some(s => s.shape.kind === 'line' && s.damage === 6 && s.shape.clip),
  scarcity: a => a.stats().picked,
  resentment: a => status('slow')(a) && a.e.maxHp > birthHp(a.e.spec),
  gloom: a => shape('ring', 4)(a) && a.stats().height > 2.7,
  'second-guessing': shape('line', 0),
  alarm: a => ev('relay-fuse')(a) && ev('burst')(a),
  backlog: a => ev('flight')(a) && a.events.filter(e => e === 'windup').length >= 2,
  noise: a => shape('line', 2)(a) && a.stats().height > 1.2,
  perfectionism: shape('line', 0),
  'not-yet': a => a.e.hp > birthHp(a.e.spec) - 3,
  comparison: a => a.marks.some(s => s.shape.kind === 'line' && s.lead === 0.64),
  'hall-of-mirrors': a => a.marks.some(s => s.shape.kind === 'line' && s.lead === 0.85),
  paralysis: a => shape('pull')(a) && status('hold')(a),
  margin: status('slow'),
  tribunal: a => ev('flight')(a) && ev('windup')(a),
  dread: a => shape('ring', 0)(a) && shape('ring', 8)(a),
  reactivity: shape('line', 0),
  sulk: status('slow'),
  shoulds: a => {
    const s = a.marks.filter(m => m.shape.kind === 'line').map(m => m.shape);
    return s.some(m => m.kind === 'line' && m.x0 === m.x1) && s.some(m => m.kind === 'line' && m.z0 === m.z1);
  },
  dogma: status('mute'),
  burnout: shape('line', 0),
  spark: a => a.marks.some(s => s.shape.kind === 'line' && s.lead === 0.36),
  pretence: a => ev('windup')(a) || shape('line', 0)(a),
  shortcut: a => ev('ceiling')(a) && a.stats().height > 4,
  numbness: a => a.marks.some(m => m.shape.kind === 'field' && m.shape.r === 2.4) &&
    a.marks.some(m => m.shape.kind === 'field' && m.shape.r === 4.2),
  cynicism: status('mute'),
  isolation: a => a.marks.some(s => s.shape.kind === 'field' && s.lead === 1.05) && ev('ice')(a),
  'what-if': shape('ring', 4),
  'procrastination-b': a => shape('line', 0)(a) && a.stats().height > 0.25,
  'procrastination-c': a => a.marks.some(s => s.shape.kind === 'line' && s.shape.x1 < s.shape.x0),
};

describe('Projection roster choreography (#535)', () => {
  it('covers exactly the 40 standard IDs once (no bosses, creatures or runtime proxies)', () => {
    expect(ENEMIES).toHaveLength(40);
    expect(ENEMIES.map(e => e.id).sort()).toEqual(Object.keys(checks).sort());
  });
  it.each(ENEMIES.map(d => [d.id, d] as const))('%s performs its characteristic pattern in a real Enemies room', (id, d) => {
    const a = arena(d);
    if (id === 'autopilot') { a.p.body.x = 2.4; a.p.body.z = 3.8; }
    if (id === 'pretence') a.e.hidden = true;
    if (id === 'scarcity') a.p.body.x = 7.5;
    if (id === 'shortcut') a.p.body.x = 3.15;
    a.tick(12);
    expect(checks[id](a), JSON.stringify({ events: [...new Set(a.events)], marks: a.marks.map(m => [m.shape.kind, m.lead]), ...a.stats(), e: [a.e.body.x, a.e.body.y, a.e.body.z, a.e.hp] })).toBe(true);
    expect(Math.max(a.stats().max, 0)).toBeLessThanOrEqual(4);
    expect([a.e.body.x, a.e.body.y, a.e.body.z, a.e.pulse].every(Number.isFinite)).toBe(true);
    a.en.dispose();
  });
  it('Panic cancels the fuse after conversion but allies can still fight', () => {
    const a = arena(ENEMIES.find(e => e.id === 'panic')!);
    for (let i = 0; i < 250 && a.e.state !== 'swell'; i++) a.tick(1 / 60);
    expect(a.e.state).toBe('swell');
    a.e.faction = 'self'; a.tick(0.2);
    expect(a.e.alive).toBe(true);
    expect(a.e.state).toBe('move');
    // Reclassify the test target only, to exercise the ally's native self-defence.
    a.p.faction = 'projection'; a.p.body.x = a.e.body.x + 0.8;
    a.tick(1.7);
    expect(a.events).toContain('burst');
    a.en.dispose();
  });
  it('screened ring obeys solid cover added during the tell', () => {
    for (const id of ['dread']) {
      const a = arena(ENEMIES.find(e => e.id === id)!);
      a.tick(1.38); expect(a.marks).not.toEqual([]);
      a.wall(3); a.tick(2.4);
      expect(a.hits).toEqual([]);
      expect(a.p.body.vx).toBe(0);
      a.en.dispose();
    }
  });
  it.each(['dread', 'gloom', 'shoulds'])('%s does not deliver queued harm after conversion', id => {
    const a = arena(ENEMIES.find(e => e.id === id)!);
    for (let i = 0; i < 200 && !a.marks.length; i++) a.tick(1 / 60);
    expect(a.marks.some(m => m.damage > 0)).toBe(true);
    a.e.faction = 'self'; a.tick(3);
    expect(a.hits).toEqual([]);
    a.en.dispose();
  });
});

describe('second encounter pass (#535)', () => {
  const room = (id: string, hz = 60) => arena(ENEMIES.find(d => d.id === id)!, hz);
  it('reserves the second beat for a single owned ice wall, not both moves', () => {
    const a = room('isolation');
    a.tick(3); expect(a.events).not.toContain('ice'); expect(a.marks).toHaveLength(2);
    a.tick(4); expect(a.events.filter(x => x === 'ice')).toHaveLength(1);
    expect(a.marks).toHaveLength(2);
    a.tick(6); expect(a.marks.length).toBeGreaterThan(2); a.en.dispose();
  });
  it.each(['burnout', 'reactivity'])('%s vaults a hazard strip, breaks only a single-face post, leaves the floor', id => {
    const a = room(id, 30);
    a.e.body.onGround = true; a.p.body.x = 6.5;
    let post = true;
    const solid = a.host.solid;
    a.host.solid = (x, y, z) => solid(x, y, z) || (post && x === 4 && y === 0 && z === 5);
    a.host.hazard = (_, x) => x === 3 || x === 5 ? 'avoid' : null;
    a.host.smash = (_, x, y, z) => {
      expect([x, y, z]).toEqual([4, 0, 5]); post = false; return true;
    };
    a.tick(3.35);
    expect(a.stats().height).toBeGreaterThan(1); expect(post).toBe(false);
    expect(a.e.body.x).toBeGreaterThan(6); expect(a.e.body.y).toBe(0);
    a.en.dispose();
  });
  it('a dash cannot phase through a tall wall or leave its owner in a pit', () => {
    const a = room('burnout'); a.p.body.x = 7; a.wall(5);
    a.host.hazard = (_, x) => x === 4 ? 'avoid' : null;
    a.tick(4); expect(a.e.body.x).toBeLessThan(4); expect(a.e.body.y).toBe(0);
    a.en.dispose();
  });
  it('the armoured dash clears a whole diagonal path rather than stopping at the first voxel', () => {
    const a = room('perfectionism');
    a.p.body.x = 5.5; a.p.body.z = 8.5;
    const voxels = new Set(['2:0:6', '3:0:6', '3:1:6', '4:0:7', '4:1:7']);
    const solid = a.host.solid;
    a.host.solid = (x, y, z) => solid(x, y, z) || voxels.has([x, y, z].join(':'));
    a.host.smash = (_, x, y, z) => voxels.delete([x, y, z].join(':'));
    a.tick(3.5); expect(voxels.size).toBe(0); expect(a.e.body.z).toBeGreaterThan(8);
    a.en.dispose();
  });
  it('the three voices reacquire between launches, never simultaneously', () => {
    const a = room('tribunal');
    const casts = vi.spyOn(a.en as any, 'bolt');
    a.tick(2.1); expect(casts).toHaveBeenCalledTimes(1);
    a.p.body.z += 1; a.tick(0.28); expect(casts).toHaveBeenCalledTimes(2);
    a.p.body.z -= 2; a.tick(0.28); expect(casts).toHaveBeenCalledTimes(3);
    expect(casts.mock.calls[1][3]).toBeGreaterThan(0);
    expect(casts.mock.calls[2][3]).toBeLessThan(0);
    a.en.dispose();
  });
  it('the margin brackets movement with an old mark and a capped lead', () => {
    const a = room('margin');
    const casts = vi.spyOn(a.en as any, 'shoot');
    a.tick(1.3); a.p.body.x += 1; a.p.body.vx = 20; a.tick(0.6);
    expect(casts).toHaveBeenCalledTimes(2);
    expect(casts.mock.calls[0][1]).toBe(4.5); expect(casts.mock.calls[1][1]).toBeCloseTo(7);
    a.en.dispose();
  });
  it('mends more than one ally and itself without filling the upper bar or erasing persuasion', () => {
    const a = room('not-yet');
    const patients = [1, 2, 3].map((n) => {
      const o = a.en.spawn(a.e.spec, 10 + n, 12, 2, 0, 5 + n * 0.2, 10, 0, 0, new Set());
      o.spawning = 0; o.frozen = 60; o.hp = n === 3 ? 14 : 9; a.actors.push(o); return o;
    });
    a.tick(5); expect(patients.map(p => p.hp)).toEqual([10, 10, 14]);
    expect(a.e.hp).toBe(a.e.maxHp - 1); a.en.dispose();
  });
  it('noise emits a distinct buzz before the pass', () => {
    const a = room('noise'); a.tick(1.4); expect(a.events).toContain('noise-buzz'); a.en.dispose();
  });
  it('a stolen voxel becomes one visible attached instance', () => {
    const a = room('backlog'); let taken = false;
    const solid = a.host.solid;
    a.host.solid = (x, y, z) => solid(x, y, z) || (!taken && x === 2 && y === 0 && z === 6);
    a.host.takeVoxel = () => { taken = true; return 0x8899aa; };
    a.tick(2);
    expect(taken).toBe(true);
    expect(a.en.viewOf(a.e.id)?.hoard?.count).toBe(1); a.en.dispose();
  });
  it('craving phases through cover, pulls harder nearby, touches and stops on conversion', () => {
    const a = room('craving'); a.wall(3);
    a.tick(0.5); const far = Math.abs(a.p.body.vx); expect(far).toBeGreaterThan(0);
    a.p.body.vx = 0; a.p.body.x = a.e.body.x + 0.7;
    a.tick(0.15); expect(Math.abs(a.p.body.vx)).toBeGreaterThan(far);
    a.p.body.x = 4.5; a.tick(3); expect(a.hits.length).toBeGreaterThan(0);
    expect(a.e.body.x).toBeGreaterThan(3.9);
    a.e.faction = 'self'; a.p.body.vx = 0; a.tick(0.4); expect(a.p.body.vx).toBe(0);
    a.en.dispose();
  });
  it('does not pull past four blocks', () => {
    const a = room('craving'); a.p.body.x = 8;
    a.tick(1); expect(a.p.body.vx).toBe(0); a.en.dispose();
  });
});

describe('last encounter pass (#535, #955)', () => {
  const room = (id: string, hz = 60) => arena(ENEMIES.find(d => d.id === id)!, hz);
  it('Despondency rains four staggered drops on different fixed marks', () => {
    const a = room('gloom'); a.tick(1.4);
    expect(a.marks).toHaveLength(4);
    const marks = a.marks.map(m => m.shape.kind === 'ring' && [m.shape.x, m.shape.z].join(':'));
    expect(new Set(marks).size).toBe(4);
    expect(a.marks.every((m, i) => m.sourceBound && m.damage === 4 && (!i || m.lead > a.marks[i - 1].lead))).toBe(true);
    a.en.dispose();
  });
  it('Resentment grows after three undisturbed seconds and still caps at twice birth health', () => {
    const a = room('resentment'), hp = a.e.maxHp;
    a.tick(2.9); expect(a.e.maxHp).toBe(hp);
    a.tick(0.2); expect(a.e.maxHp).toBeCloseTo(hp * 1.2);
    a.tick(12); expect(a.e.maxHp).toBe(hp * 2);
    a.en.dispose();
  });
  it('Scarcity takes all nearby prizes and consumes only the oldest each three seconds', () => {
    const a = room('scarcity');
    const kinds = ['key', 'heart', 'bomb'] as const;
    const held = new Set<string>();
    a.host.pickupsIn = () => kinds.filter(k => !held.has(k)).map(kind => ({
      kind, x: 1.5, y: 0, z: 5.5, take() { held.add(kind); }
    }));
    a.tick(0.1); expect(held.size).toBe(3);
    a.tick(5.9); expect(a.en.takeCarried(a.e.id).map(p => p.kind)).toEqual(['bomb']);
    expect(a.en.takeCarried(a.e.id)).toEqual([]);
    a.en.dispose();
  });
  it('Scarcity pursues another prize while holding the first and releases both if interrupted', () => {
    const a = room('scarcity');
    const held = new Set<number>();
    a.host.pickupsIn = () => [1.5, 4.5].filter(x => !held.has(x)).map(x => ({
      kind: 'key', x, y: 0, z: 5.5, take() { held.add(x); }
    }));
    a.tick(2.9); expect(held.size).toBe(2);
    a.en.kill(a.e); expect(a.en.takeCarried(a.e.id)).toHaveLength(2);
    a.en.dispose();
  });
  it('Rumination circles a moving target while the second line repeats the first exactly', () => {
    const a = room('rumination');
    const quadrants = new Set<string>();
    for (let i = 0; i < 80; i++) {
      a.p.body.x += 0.02; a.tick(0.1);
      const b = a.e.body, t = a.p.body;
      quadrants.add([Math.sign(b.x - t.x), Math.sign(b.z - t.z)].join(':'));
    }
    expect(quadrants.size).toBe(4);
    expect(a.stats().height).toBeGreaterThan(1.1);
    expect(a.marks.length).toBeGreaterThanOrEqual(2);
    expect(a.marks[0].shape).toEqual(a.marks[1].shape);
    a.en.dispose();
  });
  it('Autopilot keeps walking even with no target and through its warning and recovery', () => {
    const a = room('autopilot');
    a.p.body.x = 2.4; a.p.body.z = 3.8;
    a.tick(0.15);
    for (let i = 0; i < 100; i++) {
      if (i === 30) a.p.room = 44;
      a.tick(0.1); expect(Math.hypot(a.e.wishX, a.e.wishZ)).toBeGreaterThan(0);
    }
    expect(a.marks.length).toBeGreaterThan(0);
    a.en.dispose();
  });
  it.each([1, 2, 4])('a walker cannot fall off a %i-block rock into a lava trench, even with inertia', depth => {
    const a = room('scarcity', 30), b = a.e.body;
    const old = a.host.solid;
    a.host.room = () => ({ id: 12, x0: 0, y0: -depth, z0: 0, w: 12, d: 12 });
    a.host.solid = (x, y, z) => x === 2 ? y < -depth : old(x, y, z);
    a.host.lava = (x, y) => x === 2 && y === -depth;
    a.host.hazard = (_, x, y, z) => a.host.lava!(x, y, z) ? 'avoid' : null;
    b.vx = 16; b.onGround = true;
    a.tick(3); expect(b.x + b.hw).toBeLessThanOrEqual(2.001); expect(b.y).toBe(0);
    a.en.dispose();
  });
  it('a pool under a real bridge does not obstruct the walker', () => {
    const a = room('scarcity');
    a.host.lava = (x, y) => x === 2 && y === -2;
    a.tick(1.2); expect(a.stats().picked).toBe(true); a.en.dispose();
  });
  it('Impulse can leap over a lava trench onto a verified dry landing', () => {
    const a = room('impulse'), old = a.host.solid;
    a.host.solid = (x, y, z) => x === 3 ? y < -1 : old(x, y, z);
    a.host.lava = (x, y) => x === 3 && y === -1;
    a.host.hazard = (_, x, y, z) => a.host.lava!(x, y, z) ? 'avoid' : null;
    a.e.timer = 0; a.e.body.onGround = true;
    a.tick(1.6); expect(a.e.body.x).toBeGreaterThan(4); expect(a.e.body.y).toBe(0);
    a.en.dispose();
  });
});

describe('Perfectionism varies its dash (#993)', () => {
  const REACH = 6;
  /** A 40-block open floor, so a dash of twice its range is never clipped by the room or a wall. */
  const open = () => {
    const a = arena(ENEMIES.find(d => d.id === 'perfectionism')!, 60);
    a.host.solid = (x, y, z) => x < 0 || z < 0 || x > 39 || z > 39 || y < 0 || y >= 6;
    a.host.room = () => ({ id: 12, x0: 0, z0: 0, hx: 0, hz: 0, y0: 0, w: 40, d: 40, height: 6 });
    return a;
  };
  /** Run `seconds` frames and record every telegraph (a warning line) and every dash the enemy starts. */
  function run(a: ReturnType<typeof open>, seconds: number) {
    const telegraphs: { frame: number; length: number }[] = [], dashes: { frame: number; distance: number }[] = [];
    let seen = 0, last: unknown, frame = 0;
    for (let f = 0; f < seconds * 60; f++) {
      a.tick(1 / 60); frame++;
      for (const m of a.marks.slice(seen)) {
        if (m.warns && m.shape.kind === 'line') {
          telegraphs.push({ frame, length: Math.hypot(m.shape.x1 - m.shape.x0, m.shape.z1 - m.shape.z0) });
        }
      }
      seen = a.marks.length;
      if (a.e.dash && a.e.dash !== last) { last = a.e.dash; dashes.push({ frame, distance: a.e.dash.distance }); }
    }
    return { telegraphs, dashes };
  }
  /** A stream of draws: each dash takes the next value, as the enemy stream does. */
  const stream = (values: number[]) => { let i = 0; return () => values[i++ % values.length]; };

  it('draws each distance in [reach, 2 reach] and telegraphs every dash before it starts', () => {
    const a = open();
    const rng = new Rng(993);
    a.host.draw = () => rng.next();
    const { telegraphs, dashes } = run(a, 60);
    a.en.dispose();
    expect(dashes.length).toBeGreaterThanOrEqual(4);
    for (const d of dashes) {
      expect(d.distance).toBeGreaterThanOrEqual(REACH);
      expect(d.distance).toBeLessThanOrEqual(2 * REACH);
      // the telegraph of this dash shows the same distance and was shown `tell` seconds (46 frames) before it
      const tg = telegraphs.filter(t => t.frame < d.frame).at(-1);
      expect(tg).toBeDefined();
      expect(tg!.length).toBeCloseTo(d.distance, 9);
      expect(d.frame - tg!.frame).toBeGreaterThanOrEqual(45);
    }
    expect(new Set(dashes.map(d => d.distance.toFixed(3))).size).toBeGreaterThanOrEqual(3);
  });

  it.each([[0, REACH], [0.999, REACH * 1.999]])('a draw of %s makes a %s-block telegraph and dash', (u, distance) => {
    const a = open();
    a.host.draw = stream([u]);
    const { telegraphs, dashes } = run(a, 4);
    a.en.dispose();
    expect(telegraphs.length).toBeGreaterThanOrEqual(1);
    expect(telegraphs[0].length).toBeCloseTo(distance, 9);
    expect(dashes[0].distance).toBeCloseTo(distance, 9);
    expect(dashes[0].frame).toBeGreaterThan(telegraphs[0].frame);
  });

  it('the same seed replays the same dash sequence, another seed does not', () => {
    const sequence = (seed: number) => {
      const a = open();
      const rng = new Rng(seed);
      a.host.draw = () => rng.next();
      const { dashes } = run(a, 60);
      a.en.dispose();
      return dashes.map(d => d.distance);
    };
    const first = sequence(993);
    expect(first.length).toBeGreaterThanOrEqual(4);
    expect(sequence(993)).toEqual(first);
    expect(sequence(994)).not.toEqual(first);
  });
});
