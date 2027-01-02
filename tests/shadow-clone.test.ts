import { Scene } from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Brain, type Act, type Senses, type Threat } from '../src/clone/brain';
import { Clone } from '../src/clone/clone';
import type { CloneHost, CloneLoot, CloneSelf, CloneSnapshot } from '../src/clone/host';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { MAT } from '../src/content/materials';
import { SYNERGIES } from '../src/content/synergies';
import { Rng } from '../src/core/rng';
import { StatSheet } from '../src/core/stats';
import type { Actor } from '../src/entities/actors';
import { createBus } from '../src/game/events';
import { Inventory, type SavedItem } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';
import { DebrisSystem } from '../src/physics/debris';

const DT = 1 / 60;
const paint: unknown = new Proxy(() => paint, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : paint), set: () => true });

beforeAll(() => { vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }); });
afterAll(() => { vi.unstubAllGlobals(); });

const EMPTY: CloneSnapshot = { catalog: ITEM_BY_ID, items: [], memory: {}, mods: [], hand: [], bombs: 0, profile: () => false };

function arena(snapshot: Partial<CloneSnapshot> = {}, seed = 7) {
  const solid = (x: number, y: number, z: number) => y < 0 || Math.abs(x) > 12 || Math.abs(z) > 12;
  const debris = new DebrisSystem(64, solid, () => {});
  const self: CloneSelf = { id: 9, hp: 96, maxHp: 96, room: 1, body: { x: 0, y: 0, z: 0, hw: 0.34, h: 1.8, vx: 0, vy: 0, vz: 0, onGround: true } };
  const foe = { id: 1, kind: 'player', def: 'player', faction: 'self', hp: 48, alive: true, spawning: 0, room: 1, invulnT: 0,
    body: { x: 6, y: 0, z: 0, hw: 0.3, h: 1.8, vx: 0, vy: 0, vz: 0, onGround: true } } as unknown as Actor & { invulnT: number };
  const log = { hurt: [] as { amount: number; kind: string }[], bombs: 0, blasts: 0, shots: 0 };
  const loot: CloneLoot[] = [], threats: Threat[] = [];
  let time = 0;
  const host: CloneHost = {
    scene: new Scene(), rng: new Rng(seed), itemRng: (id, copy) => new Rng(id.length * 31 + copy),
    debris: () => debris, solid, spectralPass: () => false, spectralBoundary: () => false, harm: () => false, material: (_x, y) => (y < 0 ? MAT.stone : 0), element: () => null,
    medium: () => ({ feet: null, head: null }) as ReturnType<CloneHost['medium']>,
    foes: () => [foe], hurt: (_t, amount, kind) => { log.hurt.push({ amount, kind }); return true; },
    reflects: () => false, hurtSelf: () => {}, damageBlock: () => false, placeBlock: () => true,
    explode: () => { log.blasts++; }, lightBomb: () => { log.bombs++; },
    hitCube: (i, vx, vy, vz) => { debris.hit(i, vx, vy, vz); },
    freeze: () => {}, shove: () => {}, ignite: () => {}, loot: () => loot.filter(l => !(l as { gone?: boolean }).gone), threats: () => threats, bombRadius: () => 3,
    astray: () => self.body.y < -2, comeBack: () => { self.body.y = 0; },
    notice: () => { log.shots++; }, clearShots: () => {},
    path: to => { const dx = to.x - self.body.x, dz = to.z - self.body.z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; },
    time: () => time, fx: () => {}, ray: () => {}, cue: () => {}, sound: () => {},
  };
  const clone = new Clone(self, host, { ...EMPTY, ...snapshot });
  const run = (seconds: number, each: () => void = () => {}) => {
    for (let t = 0; t < seconds; t += DT) { time += DT; debris.update(DT); clone.update(DT); each(); }
  };
  return { clone, self, foe, debris, host, log, loot, threats, run };
}

function yourStats(items: readonly SavedItem[]) {
  const sheet = new StatSheet(), bus = createBus();
  const you = new Inventory(ITEM_BY_ID, SYNERGIES, sheet, () => bus, () => ({}) as HostApi, undefined, new Map(), () => false);
  you.restore(items, true);
  return { all: sheet.all, weapon: you.weapon, synergies: you.synergiesActive.map(s => s.id) };
}

describe('the clone: everything you carry', () => {
  it('has your exact stats and weapon with each practice of the catalogue', () => {
    for (const def of ITEMS) {
      const yours = yourStats([def.id]), { clone } = arena({ items: [def.id] });
      expect(clone.stats.all, def.id).toEqual(yours.all);
      expect(clone.inventory.weapon, def.id).toBe(yours.weapon);
    }
  });

  it('has your stats, synergies, loose modifiers, hand and bombs in a full build', () => {
    const items = ['irimi', 'double-jump', 'dualprocess', 'deepfocus', 'pressurevalve', 'drlauncher'];
    const yours = yourStats(items);
    const { clone } = arena({ items, hand: [MAT.stone, MAT.dirt], bombs: 4, mods: [{ stat: 'damage', layer: 'add', value: 2, source: 'potion' }] });
    expect(clone.stats.get('damage')).toBeGreaterThan(yours.all.damage);
    expect({ ...clone.stats.all, damage: 0 }).toEqual({ ...yours.all, damage: 0 });
    expect(clone.inventory.synergiesActive.map(s => s.id)).toEqual(yours.synergies);
    expect(clone.player.hand).toEqual([MAT.stone, MAT.dirt]);
    expect(clone.player.bombs).toBe(4);
  });
});

describe('the clone: its body', () => {
  it('cannot be hurt again until your own invulnerability time has passed', () => {
    const { clone } = arena();
    expect(clone.open('intent')).toBe(true);
    clone.struck(3.5, true);
    expect(clone.open('intent')).toBe(false);
    expect(clone.player.invulnT).toBe(clone.stats.get('invuln'));
  });

  it('lets one beam stroke keep burning, and nothing else', () => {
    const { clone } = arena();
    expect(clone.open('beam', true)).toBe(false);
    clone.struck(3.5, true, true);
    expect(clone.open('beam', true)).toBe(true);
    expect(clone.open('beam')).toBe(false);
  });

  it('loses the hearts your practices would have kept', () => {
    const { clone } = arena();
    clone.bus.on('playerDamage', { priority: 1, source: 'test', fn: p => { p.cancelled = true; } });
    expect(clone.take(4, 'intent', 'intent', 1)).toBe(0);
  });
});

describe('the clone: what it does', () => {
  it('moves, jumps and shoots you with your damage at your rate', () => {
    const { clone, log, run, foe } = arena({ items: ['double-jump'] });
    run(14, () => { foe.body.z = Math.sin(log.hurt.length) * 2; });
    expect(clone.acts.shot).toBeGreaterThan(10);
    expect(clone.acts.shot).toBeLessThanOrEqual(Math.ceil(14 * clone.stats.get('fireRate')) + 1);
    expect(clone.acts.jump).toBeGreaterThan(0);
    expect(log.hurt.some(h => h.kind === 'intent')).toBe(true);
    clone.dispose();
  });

  it('dashes with Irimi, and never without it', () => {
    const go = (items: string[]) => {
      const a = arena({ items });
      a.run(20, () => {
        const b = a.self.body, shot = a.threats[0];
        if (shot && Math.hypot(shot.x - b.x, shot.z - b.z) < 9) shot.x -= 14 * DT;
        else a.threats[0] = { key: {}, x: b.x + 7, y: b.y + 1, z: b.z, vx: -14, vy: 0, vz: 0, gravity: 0 };
      });
      return a.clone.acts.dash;
    };
    expect(go(['irimi'])).toBeGreaterThan(0);
    expect(go([])).toBe(0);
  });

  it('strikes with each of your weapons', () => {
    const one = (id: string) => ITEMS.find(i => i.weapon?.id === id)!.id;
    for (const [weapon, items] of [['blade', [one('blade')]], ['beam', [one('beam')]], ['greatcut', [one('blade'), one('beam')]]] as const) {
      const { clone, log, run } = arena({ items });
      expect(clone.inventory.weapon).toBe(weapon);
      run(16);
      expect(clone.acts.stroke, weapon).toBeGreaterThan(0);
      expect(log.hurt.length, weapon).toBeGreaterThan(0);
      clone.dispose();
    }
  });

  it('spends your bombs, by hand or as missiles', () => {
    const a = arena({ bombs: 2 });
    a.foe.body.x = 2;
    a.run(20);
    expect(a.clone.acts.bomb).toBe(a.log.bombs);
    expect(a.clone.player.bombs).toBe(2 - a.log.bombs);
    expect(a.log.bombs).toBeGreaterThan(0);
    const b = arena({ items: ['drlauncher'], bombs: 3 });
    b.foe.body.x = 9;
    b.run(20);
    expect(b.clone.acts.missile).toBeGreaterThan(0);
  });

  it('picks up loose cubes, throws them and hurts you with them', () => {
    const { clone, debris, log, run } = arena();
    for (let k = 0; k < 6; k++) debris.spawn(MAT.stone, -2 + k * 0.7, 0.3, 3);
    run(40);
    expect(clone.acts.pickup).toBeGreaterThan(0);
    expect(clone.acts.throw).toBeGreaterThan(0);
    expect(log.hurt.some(h => h.kind === 'kick')).toBe(true);
  });

  it('kicks a cube when its hands are full', () => {
    const { clone, debris, run } = arena({ hand: Array.from({ length: 12 }, () => MAT.stone) });
    for (let x = -3; x <= 3; x++) for (let z = -2; z <= 2; z++) debris.spawn(MAT.stone, x, 0.3, z);
    run(4);
    expect(clone.acts.kick).toBeGreaterThan(0);
    expect(clone.acts.pickup).toBe(0);
  });

  it('takes hearts, bombs and keys from the floor', () => {
    const { clone, self, loot, run } = arena();
    self.hp = 40;
    for (const kind of ['heart', 'bomb', 'key'] as const) {
      const l = { kind, x: 0, y: 0, z: 0, gone: false, take() { l.gone = true; } };
      loot.push(l);
    }
    run(0.1);
    expect(self.hp).toBe(48);
    expect(clone.picked).toEqual({ bomb: 1, key: 1 });
  });

  it('fights the same way twice from the same seed', () => {
    const go = () => { const a = arena({ items: ['irimi'], bombs: 2 }, 3); a.run(10); return [a.self.body.x, a.self.body.z, { ...a.clone.acts }]; };
    expect(go()).toEqual(go());
  });
});

describe('the clone: its judgement', () => {
  const senses = (over: Partial<Senses> = {}): Senses => ({
    dt: DT, threats: [], bombs: [], loot: [], cubes: [],
    me: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, eye: 1.6, h: 1.8, onGround: true, life: 1, safe: false, hand: 0, carry: 3, bombs: 0, airJumps: 0, canDash: false, canCrouch: false },
    foe: { x: 6, y: 0, z: 0, vx: 0, vy: 0, vz: 0, h: 1.8, life: 1, safe: false, still: false },
    arms: { weapon: 'intent', speed: 16, flight: 0.5, gravity: 22, reach: 12, blade: 2.5, charge: 1, throwing: 9, missile: false, bombRadius: 2.5 },
    solid: (_x, y) => y < 0, harm: () => false, sees: () => true,
    path: to => { const l = Math.hypot(to.x, to.z) || 1; return [to.x / l, to.z / l]; },
    ...over,
  });
  const live = (brain: Brain, s: Senses, seconds: number) => { const acts: Act[] = []; for (let t = 0; t < seconds; t += DT) acts.push(brain.think(s)); return acts; };

  it('goes for a heart when it is badly hurt', () => {
    const s = senses({ loot: [{ kind: 'heart', x: 0, y: 0, z: 5 }] });
    s.me.life = 0.25;
    const brain = new Brain(new Rng(1)), last = live(brain, s, 3).at(-1)!;
    expect(brain.goal).toBe('heart');
    expect(last.z).toBeGreaterThan(0.3);
  });

  it('leaves the reach of a lit bomb', () => {
    const s = senses({ bombs: [{ x: 1, y: 0, z: 0, fuse: 1, radius: 3, kickable: false }] });
    expect(live(new Brain(new Rng(1)), s, 1).at(-1)!.x).toBeLessThan(0);
  });

  it('reacts to most of the shots that would hit it, never to one that flies wide', () => {
    let hits = 0, wide = 0;
    for (let n = 0; n < 40; n++) for (const z of [0, 6]) {
      const brain = new Brain(new Rng(n)), s = senses();
      live(brain, s, 2);
      const before = brain.dodges;
      const shot = { key: {}, x: 7, y: 1, z, vx: -14, vy: 0, vz: 0, gravity: 0 };
      s.threats = [shot];
      for (let t = 0; t < 0.45; t += DT) { shot.x -= 14 * DT; brain.think(s); }
      if (brain.dodges > before) { if (z) wide++; else hits++; }
    }
    expect(hits).toBeGreaterThan(14);
    expect(hits).toBeLessThan(40);
    expect(wide).toBe(0);
  });
});
