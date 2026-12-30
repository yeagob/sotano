// Issue #306: the feel of Irimi's dash beyond its trail. Speed streaks only on a forward dash, an aura on
// every side of the body while it runs, and a camera push that lasts through the dash and ends after it.
import { TierFourWelcome } from '../src/game/tier-four';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Player, type PlayerHooks, type PlayerMedium } from '../src/entities/player';
import { computeStats, type Stats } from '../src/core/stats';
import { DASH_TIME } from '../src/entities/dash';
import {
  auraMotes, dashFovKick, dashStreaks, streakSpawns,
  AURA_HIGH, AURA_MOTES, AURA_RADIUS, DASH_FOV_FORWARD, DASH_FOV_RELAX, DASH_FOV_SIDE, STREAK_OFF_AXIS,
} from '../src/game/dash-feel';
import type { DashDir } from '../src/input/gestures';
import type { Input } from '../src/input/input';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
});

type Rig = Record<string, any>;

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
}, 240000);

const DT = 1 / 60;
const DIRS: DashDir[] = ['forward', 'back', 'left', 'right'];
const dry: PlayerMedium = { feet: null, head: null };
/** A fixed sequence in [0, 1), so every spawn is the same on every run. */
function seq() { let i = 0; return () => ((i++ * 0.618034) % 1); }

function rig() {
  const p = new Player();
  const stats: Stats = computeStats([{ stat: 'dash', layer: 'add', value: 1, source: 'test' }]);
  const hooks: PlayerHooks = { jump: v => v, land: () => {}, bump: v => v };
  let pending: DashDir | null = null;
  const input = {
    hit: (a: string) => a === 'dash' && pending !== null,
    get dashDir() { return pending; },
    held: () => false,
    move: { x: 0, y: 0 },
    lookDX: 0, lookDY: 0, sensitivity: 0.0022,
  } as unknown as Input;
  const solid = (_x: number, y: number) => y < 0;
  const step = (dir: DashDir | null = null) => { pending = dir; p.update(DT, input, stats, solid, hooks, dry); pending = null; };
  p.spawnAt(0.5, 0, 0.5);
  for (let i = 0; i < 12; i++) step();
  return { p, step, move: input.move };
}

/** A game with only what the dash feel reads: the player, a particle pool that records, a camera. */
function gameRig(player: Player) {
  const motes: any[] = [];
  const camera = { fov: 75, updateProjectionMatrix: vi.fn() };
  const g: Rig = Object.assign(Object.create(Game.prototype), {
    tierFour: new TierFourWelcome(),
    player, particles: { mote: (m: unknown) => motes.push(m), burst: vi.fn() }, camera, fovNow: 75,
    input: { playing: true }, simulateUnlocked: false, restartT: 0, expelT: 0, revealT: -1, gate: { busy: false },
    hud: { screenOpen: false, tollOpen: false, sanctuaryOpen: false },
  });
  return { g, motes, camera };
}

describe('speed streaks: only a forward dash draws them', () => {
  it('the rule: forward yes, back, left and right no', () => {
    expect(DIRS.filter(dashStreaks)).toEqual(['forward']);
  });

  it('a forward dash lays streaks ahead of the eye, off the reticle, lying along the dash', () => {
    const eye = { x: 0, y: 1.62, z: 0 }, v = { x: 0, y: 0, z: -25 };
    const out = streakSpawns('forward', eye, v, seq());
    expect(out.length).toBeGreaterThan(0);
    for (const s of out) {
      const ahead = -(s.z - eye.z);
      const off = Math.hypot(s.x - eye.x, s.y - eye.y);
      expect(ahead).toBeGreaterThan(1.9);
      expect(off).toBeGreaterThanOrEqual(STREAK_OFF_AXIS[0] - 1e-9);
      expect(s.dir).toEqual({ x: 0, y: 0, z: -1 });
      expect(s.vz).toBeGreaterThan(0);
    }
  });

  it('no streak for back, left or right, nor for a dash a wall has stopped', () => {
    const eye = { x: 0, y: 1.62, z: 0 }, v = { x: 25, y: 0, z: 0 };
    for (const d of ['back', 'left', 'right'] as const) expect(streakSpawns(d, eye, v, seq())).toEqual([]);
    expect(streakSpawns('forward', eye, { x: 0, y: 0, z: 0 }, seq())).toEqual([]);
  });

  it('in the game, a forward dash draws streaks and a side dash draws none', () => {
    for (const d of DIRS) {
      const r = rig();
      r.step(d);
      const { g, motes } = gameRig(r.p);
      g.dashSpeedStreaks();
      expect(motes.some(m => m.len), d).toBe(d === 'forward');
    }
  });
});

describe('the aura: every side of the body while the dash runs', () => {
  it('its motes sit on a ring as wide as what the dash touches, in all four quarters, under the eye', () => {
    const body = { x: 3, y: 0, z: -2, h: 1.8 };
    const out = auraMotes(body, seq());
    expect(out).toHaveLength(AURA_MOTES);
    const quarters = new Set<number>();
    for (const m of out) {
      expect(Math.hypot(m.x - body.x, m.z - body.z)).toBeCloseTo(AURA_RADIUS, 6);
      expect(m.y).toBeLessThanOrEqual(body.y + body.h * AURA_HIGH + 1e-9);
      // pushed outwards
      expect((m.x - body.x) * m.vx + (m.z - body.z) * m.vz).toBeGreaterThan(0);
      quarters.add(Math.floor((Math.atan2(m.z - body.z, m.x - body.x) + Math.PI) / (Math.PI / 2)) % 4);
    }
    expect([...quarters].sort()).toEqual([0, 1, 2, 3]);
  });

  it('in the game, a dash in each direction lays the aura on all sides, in front, behind and to both sides', () => {
    for (const d of DIRS) {
      const r = rig();
      r.step(d);
      const { g, motes } = gameRig(r.p);
      g.dashAura();
      const b = r.p.body, f = { x: -Math.sin(r.p.yaw), z: -Math.cos(r.p.yaw) }, side = { x: Math.cos(r.p.yaw), z: -Math.sin(r.p.yaw) };
      const ahead = (m: any) => (m.x - b.x) * f.x + (m.z - b.z) * f.z, right = (m: any) => (m.x - b.x) * side.x + (m.z - b.z) * side.z;
      expect(motes.some(m => ahead(m) > 0.5), `${d} front`).toBe(true);
      expect(motes.some(m => ahead(m) < -0.5), `${d} behind`).toBe(true);
      expect(motes.some(m => right(m) > 0.5), `${d} right`).toBe(true);
      expect(motes.some(m => right(m) < -0.5), `${d} left`).toBe(true);
    }
  });
});

describe('the camera push: active through the dash, ended after it', () => {
  it('the curve rises through the dash, peaks as it ends, and is gone DASH_FOV_RELAX later', () => {
    expect(dashFovKick(0, 'forward', false)).toBe(0);
    expect(dashFovKick(DASH_TIME / 2, 'forward', false)).toBeGreaterThan(0);
    expect(dashFovKick(DASH_TIME, 'forward', false)).toBeCloseTo(DASH_FOV_FORWARD, 6);
    expect(dashFovKick(DASH_TIME, 'left', false)).toBeCloseTo(DASH_FOV_SIDE, 6);
    expect(dashFovKick(DASH_TIME + DASH_FOV_RELAX / 2, 'forward', false)).toBeCloseTo(DASH_FOV_FORWARD / 2, 6);
    expect(dashFovKick(DASH_TIME + DASH_FOV_RELAX, 'forward', false)).toBe(0);
    expect(dashFovKick(Infinity, 'forward', false)).toBe(0);
  });

  it('with reduced motion the view never moves', () => {
    for (const d of DIRS) for (let a = 0; a < 0.5; a += 0.01) expect(dashFovKick(a, d, true)).toBe(0);
  });

  it('keeps the widened view during sustained travel and relaxes after landing', () => {
    const r = rig(); r.p.spawnAt(0.5, 20, 0.5); r.step();
    const { g, camera } = gameRig(r.p);
    r.move.y = 1; r.step('forward');
    for (let i = 0; i < 40; i++) r.step();
    expect(r.p.airTravelActive).toBe(true);
    g.kickFov(true);
    expect(camera.fov).toBeCloseTo(75 + DASH_FOV_FORWARD);
    for (let i = 0; i < 300 && r.p.airTravelActive; i++) r.step();
    expect(r.p.airTravelActive).toBe(false);
    for (let i = 0; i < 12; i++) r.step();
    g.kickFov(true);
    expect(camera.fov).toBe(75);
  });

  it('in the game, the field of view widens during the dash and is back at its own value after it', () => {
    const r = rig();
    const { g, camera } = gameRig(r.p);
    g.kickFov(true);
    expect(camera.fov).toBe(75);
    r.step('forward');
    const seen: number[] = [];
    while (r.p.dashT > 0) { g.kickFov(true); seen.push(camera.fov); r.step(); }
    expect(Math.min(...seen)).toBeGreaterThan(75);
    expect(Math.max(...seen)).toBeLessThanOrEqual(75 + DASH_FOV_FORWARD + 1e-9);
    for (let t = 0; t < DASH_FOV_RELAX + DT; t += DT) r.step();
    g.kickFov(true);
    expect(camera.fov).toBe(75);
  });
});

describe('the camera push ends when the world stops mid-dash', () => {
  /** One game frame as `frame` draws it: the world steps only while it runs, the view is drawn every frame. */
  function frame(r: ReturnType<typeof rig>, g: Rig) {
    const running = g.worldRuns();
    if (running) r.step();
    g.kickFov(running);
  }
  function midDash() {
    const r = rig();
    const { g, camera } = gameRig(r.p);
    r.step('forward');
    for (let i = 0; i < 4; i++) frame(r, g);
    expect(r.p.dashT).toBeGreaterThan(0);
    expect(camera.fov).toBeGreaterThan(75);
    return { r, g, camera };
  }

  it('a dash with no interruption still follows its curve, frame by frame', () => {
    const r = rig();
    const { g, camera } = gameRig(r.p);
    r.step('forward');
    for (let i = 0; i < 40; i++) {
      frame(r, g);
      expect(camera.fov).toBeCloseTo(75 + dashFovKick(r.p.dashAge, 'forward', false), 9);
    }
    expect(camera.fov).toBe(75);
  });

  it('opening the pause menu mid-dash puts the view back at its own value, and it stays there when play resumes', () => {
    const { r, g, camera } = midDash();
    const invuln = r.p.invulnT, left = r.p.dashT;
    g.input.playing = false;
    frame(r, g);
    expect(camera.fov).toBe(75);
    for (let i = 0; i < 30; i++) frame(r, g);
    expect(camera.fov).toBe(75);
    // the pause holds the dash, it does not end it: its way and its invulnerability are as they were
    expect(r.p.dashT).toBe(left);
    expect(r.p.invulnT).toBe(invuln);
    g.input.playing = true;
    for (let i = 0; i < 30; i++) { frame(r, g); expect(camera.fov).toBe(75); }
  });

  it('a death mid-dash puts the view back at its own value while the death screen shows', () => {
    const { r, g, camera } = midDash();
    r.p.dead = true;
    frame(r, g);
    expect(camera.fov).toBe(75);
    for (let i = 0; i < 30; i++) { frame(r, g); expect(camera.fov).toBe(75); }
  });

  it('a screen over the world (the inventory) does the same', () => {
    const { r, g, camera } = midDash();
    g.hud.screenOpen = true;
    frame(r, g);
    expect(camera.fov).toBe(75);
  });
});
