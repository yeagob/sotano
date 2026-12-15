import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ENEMIES } from '../src/content/enemies';
import { Enemies, type EnemyHost } from '../src/entities/enemies';
import type { Actor } from '../src/entities/actors';
import { birthHp, type Enemy, type EnemyDef } from '../src/enemies/types';
import type { Hazards, Strike } from '../src/enemies/attacks';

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
  return { en, e, p, tick, events, marks, hits, wall: (x: number) => {wall = x;}, stats: () => ({ max, height, picked, frame }) };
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
  perfectionism: shape('line', 4),
  'not-yet': a => a.e.hp > birthHp(a.e.spec) - 3,
  comparison: a => a.marks.some(s => s.shape.kind === 'line' && s.lead === 0.64),
  'hall-of-mirrors': a => a.marks.some(s => s.shape.kind === 'line' && s.lead === 0.85),
  paralysis: a => shape('pull')(a) && status('hold')(a),
  margin: status('slow'),
  tribunal: a => a.marks.filter(s => s.shape.kind === 'line' && s.lead === 0.54).length >= 3,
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
  isolation: a => a.marks.some(s => s.shape.kind === 'field' && s.lead === 1.05) && !ev('ice')(a),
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
  it('screened pull and ring obey solid cover added during the tell', () => {
    for (const id of ['craving', 'dread']) {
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
