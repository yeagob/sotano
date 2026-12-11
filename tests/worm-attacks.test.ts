// The wild worm's three patterns (issue #354, the owner's rules after PR #412): the burrow ambush (A), the bite (B) and
// the cobra crush (C), with the appearance's walk timer, the bite window and the jaws. Pure rules: no Game, no THREE.

import { describe, expect, it } from 'vitest';
import { PALETTE } from '../src/content/palette';
import { Rng } from '../src/core/rng';
import { SandWorm, WORM, crushDamage, wormOpening, type WormBody, type WormHost } from '../src/entities/sand-worm';
import { MARKER_BORDER, MARKER_FILL, MOUTH_HALF, jawShut } from '../src/render/worm-model';

const GROUND = 20;
const DT = 1 / 60;
const WALK = 4.6;

function rig(seed = 7) {
  const rng = new Rng(seed);
  const log: string[] = [];
  const burrows: [number, number, number][] = [];
  const host: WormHost = {
    ground: () => GROUND,
    random: () => rng.next(),
    crack: (_x, _z, i) => log.push(`crack ${i}`),
    burrow: (x, y, z) => burrows.push([x, y, z]),
    rumble: () => log.push('rumble'),
  };
  const worm = new SandWorm(host, 0, 0);
  const body: WormBody = { x: 10, y: GROUND, z: -6, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true };
  return { worm, body, log, burrows };
}

/** A body that stays put on the sand (unless the test moves it). */
function frame(worm: SandWorm, b: WormBody, inDesert = true) {
  const r = worm.update(DT, b, inDesert);
  b.y = GROUND; b.vy = 0; b.onGround = true;
  return r;
}
function until(worm: SandWorm, b: WormBody, state: string, max = 60 * 120) {
  for (let i = 0; i < max && worm.state !== state; i++) frame(worm, b);
  expect(worm.state).toBe(state);
}

describe('the appearance: time in the desert, longer the first time, heard before it is seen (owner)', () => {
  it('the first ambush begins after FIRST_WAIT_S in the desert, the later ones after WAIT_S, which is shorter', () => {
    expect(WORM.firstWaitS).toBeGreaterThan(WORM.waitS);
    expect(WORM.waitS).toBe(30);
    const { worm, body } = rig();
    let t = 0;
    while (worm.state === 'hidden' && t < 60) { frame(worm, body); t += DT; }
    expect(worm.state).toBe('telegraph');
    expect(t).toBeGreaterThanOrEqual(WORM.firstWaitS - DT);
    expect(t).toBeLessThan(WORM.firstWaitS + 0.1);
    // after its dive it is hidden again: the next ambush waits WAIT_S
    until(worm, body, 'dive', 60 * 120);
    until(worm, body, 'hidden', 60 * 60);
    t = 0;
    while (worm.state === 'hidden' && t < 60) { frame(worm, body); t += DT; }
    expect(worm.state).toBe('telegraph');
    expect(t).toBeGreaterThanOrEqual(WORM.waitS - DT);
    expect(t).toBeLessThan(WORM.waitS + 0.1);
    expect(worm.appearances).toBe(2);
  });

  it('leaving the desert resets the walk: 20 s in, one step out, and it needs the whole wait again', () => {
    const { worm, body } = rig();
    for (let i = 0; i < 60 * 20; i++) frame(worm, body);
    expect(worm.walked).toBeGreaterThan(19.9);
    frame(worm, body, false);
    expect(worm.walked).toBe(0);
    for (let i = 0; i < 60 * (WORM.firstWaitS - 1); i++) frame(worm, body);
    expect(worm.state).toBe('hidden');
    for (let i = 0; i < 90; i++) frame(worm, body);
    expect(worm.state).toBe('telegraph');
  });

  it('the tremor plays first, with the ambush, before the first crack and long before the worm comes out', () => {
    const { worm, body, log } = rig();
    until(worm, body, 'telegraph');
    expect(log[0]).toBe('rumble');
    until(worm, body, 'rear');
    expect(log.indexOf('rumble')).toBeLessThan(log.indexOf('crack 0'));
    expect(log.filter(l => l === 'rumble')).toHaveLength(1);
  });

  it('the same seed gives the same first spot', () => {
    const a = rig(11), b = rig(11);
    until(a.worm, a.body, 'telegraph');
    until(b.worm, b.body, 'telegraph');
    expect(a.worm.emerge).toEqual(b.worm.emerge);
    expect(a.worm.crackLine).toEqual(b.worm.crackLine);
  });
});

describe('pattern A, the burrow ambush', () => {
  it('sinks into a tunnel that breaks sand as it goes, then stops breaking and is gone from the world', () => {
    const { worm, body, burrows } = rig();
    until(worm, body, 'dive', 60 * 120);
    const before = burrows.length;
    for (let i = 0; i < 60 * 3; i++) frame(worm, body);
    expect(burrows.length).toBeGreaterThan(before);
    until(worm, body, 'hidden', 60 * 60);
    expect(worm.segments).toHaveLength(0);
    expect(worm.visible).toBe(false);
    const h = worm.head;
    expect(worm.segmentAt(h.x, h.y, h.z, 5)).toBe(-1);
    const hidden = burrows.length;
    for (let i = 0; i < 60 * 10; i++) frame(worm, body);
    expect(burrows.length).toBe(hidden);
  });

  it('reappears near the player with the crack telegraph pointing at where it rises, toward them', () => {
    const { worm, body, log } = rig();
    until(worm, body, 'dive', 60 * 120);
    until(worm, body, 'hidden', 60 * 60);
    // the player has walked elsewhere in the desert
    body.x = -30; body.z = 25;
    until(worm, body, 'telegraph', 60 * 60);
    expect(log.filter(l => l === 'rumble')).toHaveLength(2);
    const [ex, ez] = worm.emerge;
    expect(Math.hypot(ex - body.x, ez - body.z)).toBeCloseTo(WORM.emergeDist, 5);
    const line = worm.crackLine;
    for (let i = 1; i < line.length; i++) expect((line[i][0] - line[i - 1][0]) * worm.dir[0] + (line[i][1] - line[i - 1][1]) * worm.dir[1]).toBeGreaterThan(0);
    // the line runs at the player
    expect(ex + worm.dir[0] * WORM.emergeDist).toBeCloseTo(body.x, 5);
    expect(ez + worm.dir[1] * WORM.emergeDist).toBeCloseTo(body.z, 5);
  });
});

describe('pattern B, the bite: a seeded window, jaws that snap, one heart on the snap', () => {
  it('each surfacing draws a bite window of 25 to 45 s from the seed: the same seed, the same windows; another surfacing, another', () => {
    const run = (seed: number) => {
      const { worm, body } = rig(seed);
      // the cobra or the leap: both end in the swim
      for (let n = 0; n < 3; n++) { until(worm, body, 'cruise', 60 * 120); until(worm, body, 'hidden', 60 * 120); }
      return [...worm.windows];
    };
    const a = run(5), b = run(5);
    expect(a).toEqual(b);
    expect(a.length).toBe(3);
    for (const w of a) { expect(w).toBeGreaterThanOrEqual(25); expect(w).toBeLessThanOrEqual(45); }
    expect(new Set(a.map(w => w.toFixed(3))).size).toBeGreaterThan(1);
    // a different seed gives different windows
    expect(run(6)).not.toEqual(a);
  });

  it('the worm swims in bite mode for exactly its window, then sinks, rider or not', () => {
    const { worm, body } = rig();
    until(worm, body, 'cruise');
    body.x = 500; // far away: no cobra
    let up = 0;
    while (worm.state === 'cruise' && up < 60) { frame(worm, body); up += DT; }
    expect(worm.state).toBe('dive');
    expect(up).toBeGreaterThanOrEqual(worm.window - 0.05);
    expect(up).toBeLessThan(worm.window + 0.1);
  });

  it('the jaws open wide and snap shut on a rhythm between 1.5 s and 1 s; the snap is the only moment they hurt', () => {
    const { worm, body } = rig();
    until(worm, body, 'cruise');
    expect(worm.bitePeriod).toBeCloseTo(WORM.biteSlowS, 1);
    let open = 0, shut = 0, hits = 0, hitsNotOnSnap = 0;
    const snapTimes: number[] = [];
    for (let i = 0; i < 60 * 20 && worm.state === 'cruise'; i++) {
      // the body stands in the mouth all the time
      const s = worm.segments[0], mid = s.top - WORM.radius;
      body.x = s.x + s.hx * (WORM.plate / 2 - 0.5); body.z = s.z + s.hz * (WORM.plate / 2 - 0.5);
      const snaps = worm.snaps;
      worm.update(DT, { ...body, y: mid - body.h / 2 }, true);
      const snapped = worm.snaps > snaps;
      if (snapped) snapTimes.push(worm.upFor);
      if (worm.jaw > 0.99) open++;
      if (worm.jaw < 0.05) shut++;
      const bites = worm.hits.filter(h => h.kind === 'bite');
      hits += bites.length;
      if (bites.length && !snapped) hitsNotOnSnap++;
      for (const b of bites) expect(b.points).toBe(8);
      expect(WORM.bitePoints).toBe(8);
    }
    expect(open).toBeGreaterThan(0);
    expect(shut).toBeGreaterThan(0);
    expect(hits).toBe(snapTimes.length);
    expect(hits).toBeGreaterThan(5);
    expect(hitsNotOnSnap).toBe(0);
    for (let i = 1; i < snapTimes.length; i++) {
      const gap = snapTimes[i] - snapTimes[i - 1];
      expect(gap).toBeGreaterThan(WORM.biteFastS - 0.05);
      expect(gap).toBeLessThan(WORM.biteSlowS + 0.05);
    }
    expect(worm.bitePeriod).toBeLessThan(WORM.biteSlowS);
    expect(worm.bitePeriod).toBeGreaterThanOrEqual(WORM.biteFastS);
    // the bite never hurts the worm itself
    expect(worm.dead).toBe(false);
    expect(worm.mouthBlasts).toBe(0);
  });

  it('a body outside the mouth is never bitten, and the jaws meet when shut', () => {
    const { worm, body } = rig();
    until(worm, body, 'cruise');
    body.x = 500;
    let hits = 0;
    for (let i = 0; i < 60 * 10; i++) { frame(worm, body); hits += worm.hits.filter(h => h.kind === 'bite').length; }
    expect(hits).toBe(0);
    expect(jawShut(1)).toBe(0);
    expect(jawShut(0)).toBeCloseTo(MOUTH_HALF - 0.3, 9);
  });
});

describe('pattern C, the cobra crush: the first movement of every surfacing (#648); tracked, wide and fast', () => {
  /** Up to the moment the opening cobra's marker locks, the player standing where the ambush found them. */
  function toLock() {
    const r = rig();
    until(r.worm, r.body, 'telegraph');
    let markerBefore = false;
    for (let i = 0; i < 60 * 30 && r.worm.state !== 'crush'; i++) {
      frame(r.worm, r.body);
      if (r.worm.state === 'aim' && r.worm.marker) markerBefore = true;
    }
    expect(r.worm.state).toBe('crush');
    expect(markerBefore).toBe(true);
    return r;
  }

  it('its first movement is the cobra: the head rises out of the sand where the cracks end, rears, then swims; no leap', () => {
    const r = rig();
    until(r.worm, r.body, 'telegraph');
    const seen: string[] = [];
    let lowest = Infinity, highest = -Infinity;
    for (let i = 0; i < 60 * 20 && r.worm.state !== 'cruise'; i++) {
      frame(r.worm, r.body);
      if (seen[seen.length - 1] !== r.worm.state) seen.push(r.worm.state);
      if (r.worm.state === 'rear') { lowest = Math.min(lowest, r.worm.head.y); highest = Math.max(highest, r.worm.head.y); }
    }
    // telegraph, then the cobra's four beats in order, and only then the swim
    expect(seen).toEqual(['telegraph', 'rear', 'aim', 'crush', 'recover', 'cruise']);
    // it rises from under the sand to the cobra's height over it
    expect(lowest).toBeLessThan(GROUND);
    expect(highest).toBeGreaterThan(GROUND + WORM.cobra.height - 2);
    // it rose where the crack line ends
    expect(r.worm.segments.length).toBe(WORM.segments);
    // once a surfacing: no second cobra while it swims its window
    let again = 0;
    const state = () => r.worm.state as string;
    while (state() === 'cruise') { frame(r.worm, r.body); if (state() === 'rear') again++; }
    expect(again).toBe(0);
  });

  it('its marker on the ground tracks the player until it locks', () => {
    const r = rig();
    until(r.worm, r.body, 'rear');
    expect(r.worm.marker).toBeNull();
    until(r.worm, r.body, 'aim', 120);
    frame(r.worm, r.body);
    const m1 = { ...r.worm.marker! };
    expect(m1.y).toBe(GROUND);
    expect(m1.locked).toBe(false);
    expect(m1.r).toBe(WORM.cobra.radius);
    r.body.x += 3;
    frame(r.worm, r.body);
    expect(r.worm.marker!.x).toBeCloseTo(r.body.x, 9);
    // the warning before the lock is short (owner: shortened), and the strike leaves just the time to leave the zone at a walk
    expect(WORM.cobra.aimS).toBeLessThan(1.5);
    expect(WORM.cobra.radius / WALK).toBeLessThan(WORM.cobra.strikeS);
    expect(WORM.cobra.radius / WALK).toBeGreaterThan(WORM.cobra.strikeS * 0.85);
    expect(WORM.cobra.radius * 2).toBeGreaterThanOrEqual(12);
  });

  it('standing still under the marker: it lands and takes three hearts; the marker stays on the ground until then', () => {
    const { worm, body } = toLock();
    const [tx, tz] = [worm.marker!.x, worm.marker!.z];
    expect(worm.marker!.locked).toBe(true);
    body.x = tx; body.z = tz;
    let crush = null, markerFrames = 0;
    for (let i = 0; i < 60 * 3 && !crush; i++) {
      frame(worm, body);
      crush = worm.hits.find(h => h.kind === 'crush') ?? null;
      if (!crush) { expect(worm.marker).not.toBeNull(); expect(worm.marker!.y).toBe(GROUND); markerFrames++; }
    }
    expect(crush?.points).toBe(24);
    expect(markerFrames / 60).toBeGreaterThan(WORM.cobra.strikeS - 0.1);
    expect(worm.marker).toBeNull();
  });

  it('leaving the zone at a walk as soon as it locks escapes; at half the pace, or by standing still, it does not', () => {
    const tryEscape = (speed: number) => {
      const { worm, body } = toLock();
      const [tx, tz] = [worm.marker!.x, worm.marker!.z];
      body.x = tx; body.z = tz;
      for (let i = 0; i < 60 * 3; i++) {
        body.x += speed * DT;
        frame(worm, body);
        if (worm.hits.some(h => h.kind === 'crush')) return true;
        if (worm.state === 'recover') return false;
      }
      return false;
    };
    expect(tryEscape(0)).toBe(true);
    expect(tryEscape(WALK / 2)).toBe(true);
    expect(tryEscape(WALK)).toBe(false);
  });

  it('is never lethal: it leaves the last point of health', () => {
    expect(crushDamage(24)).toBe(23);
    expect(crushDamage(25)).toBe(24);
    expect(crushDamage(80)).toBe(24);
    expect(crushDamage(1)).toBe(0);
  });

  it('its marker reads on the pale sand and in the colour-blind check: a dark border under the warning yellow', () => {
    const lum = (hex: string) => {
      const n = parseInt(hex.slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const ratio = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const sand = '#B8AC94'; // mat.palestone.base, the sand's ramp
    expect(MARKER_FILL).toBe('attack.warn.base');
    // luminance contrast holds under every colour-blindness (it is not a hue): the border on the sand, the fill on the border
    expect(ratio(PALETTE[MARKER_BORDER], sand)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(PALETTE[MARKER_FILL], PALETTE[MARKER_BORDER])).toBeGreaterThanOrEqual(4.5);
  });
});

describe('the opening (#648): the first surfacing is the cobra, each later one the cobra or the leap', () => {
  /** A worm whose next surfacing is a later one (the first is behind it), at its telegraph. */
  const later = (seed: number) => {
    const r = rig(seed);
    r.worm.appearances = 1;
    until(r.worm, r.body, 'telegraph');
    return r;
  };
  const leapSeed = () => { for (let s = 1; s < 60; s++) if (later(s).worm.opening === 'breach') return s; throw new Error('no leap'); };

  it('the decision: appearance 1 is the cobra without a draw; later ones split the draw between the cobra and the leap', () => {
    let draws = 0;
    expect(wormOpening(1, () => { draws++; return 0.99; })).toBe('cobra');
    expect(draws).toBe(0);
    expect(wormOpening(2, () => 0)).toBe('cobra');
    expect(wormOpening(2, () => WORM.cobraShare - 1e-9)).toBe('cobra');
    expect(wormOpening(2, () => WORM.cobraShare)).toBe('breach');
    expect(wormOpening(7, () => 0.99)).toBe('breach');
  });

  it('from the first crack to the swim of the first surfacing, the only blow is the cobra\'s crush, once', () => {
    for (const seed of [1, 5, 7, 11]) {
      const { worm, body } = rig(seed);
      until(worm, body, 'telegraph');
      expect(worm.opening).toBe('cobra');
      const blows: string[] = [], states = new Set<string>();
      while (worm.state !== 'cruise') { frame(worm, body); states.add(worm.state); blows.push(...worm.hits.map(h => h.kind)); }
      expect(blows).toEqual(['crush']);
      expect(states.has('breach')).toBe(false);
    }
  });

  it('later surfacings are seeded: the same seed, the same opening; across seeds both openings come', () => {
    const kinds = new Set<string>();
    for (let s = 1; s <= 12; s++) {
      const a = later(s).worm.opening;
      expect(later(s).worm.opening).toBe(a);
      kinds.add(a);
    }
    expect(kinds).toEqual(new Set(['cobra', 'breach']));
  });

  it('the leap: half a heart twice and a push of 12 across and 7 up, once a leap, only to a body in the head\'s way', () => {
    expect(WORM.strike).toBe(2);
    expect(WORM.strikePush).toEqual([12, 7]);
    const seed = leapSeed();
    const { worm, body } = later(seed);
    const blows: string[] = [];
    while (worm.state !== 'cruise') { frame(worm, body); blows.push(...worm.hits.map(h => h.kind)); }
    expect(blows.filter(b => b !== 'strike')).toEqual([]);
    expect(blows.length).toBeLessThanOrEqual(1);
    expect(worm.marker).toBeNull();
    // behind the leap point, on the crack line, it is safe
    const r2 = later(seed);
    r2.body.x = r2.worm.emerge[0] - r2.worm.dir[0] * 6; r2.body.z = r2.worm.emerge[1] - r2.worm.dir[1] * 6;
    const behind: string[] = [];
    while (r2.worm.state !== 'cruise') { r2.worm.update(DT, r2.body, true); behind.push(...r2.worm.hits.map(h => h.kind)); }
    expect(behind).toEqual([]);
  });

  it('the leap arches out of the sand and is seen from its first frame', () => {
    const { worm, body } = later(leapSeed());
    until(worm, body, 'breach');
    expect(worm.visible).toBe(true);
    let peak = -Infinity;
    while (worm.state === 'breach') { frame(worm, body); peak = Math.max(peak, worm.head.y); }
    // at the top of the arch the head's back stands far over the sand
    expect(peak + WORM.radius).toBeGreaterThan(GROUND + WORM.breachPeak / 2);
    expect(worm.state).toBe('cruise');
  });
});
