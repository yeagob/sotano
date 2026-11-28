// The Cartographer's secret room (issue #414): it exists in every run, in an empty cell of the Cartographer's floor,
// drawn from its own fork, sealed in ordinary blocks (found by digging), with a stone frame inside. Owner, 2026-11-28.
import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { dwellerFloorOf } from '../src/content/presences';
import { NO_MARKS, floorStarMap } from '../src/game/star-map';
import { CARTOGRAPHER_SHELLS, CARTOGRAPHER_THREADS, PORTAL_H, PORTAL_W, inSecretRoom, secretCells, secretPieceOf } from '../src/world/secret-room';
import { PART_BY_ID } from '../src/content/parts';
import { buildRun } from './helpers';

const SEEDS = [1, 2, 3, 7, 42, 99, 0xBEEF, 1234, 31337, 777];

describe('the Cartographer\'s secret room', () => {
  const runs = SEEDS.map(seed => ({ seed, run: buildRun(seed) }));

  it('exists in every run, on the Cartographer\'s floor and on no other, beside its Cartographer', () => {
    for (const { seed, run } of runs) {
      const at = dwellerFloorOf(run.rr, 'cartographer');
      const withRoom = run.floors.filter(f => f.secret).map(f => f.floor);
      expect(withRoom, `seed ${seed}`).toEqual([at]);
      expect(run.floors[at].rooms.some(r => r.presence === 'cartographer'), `seed ${seed}`).toBe(true);
    }
  });

  it('takes an empty cell of the plan that no room uses, and the seed decides which (no fixed place)', () => {
    const cells = new Set<string>();
    for (const { seed, run } of runs) {
      const f = run.floors.find(x => x.secret)!, s = f.secret!;
      const free = secretCells(f.plan, f.space).map(([x, z]) => `${x},${z}`);
      expect(free, `seed ${seed}`).toContain(`${s.gx},${s.gz}`);
      cells.add(`${f.floor}:${s.gx},${s.gz}`);
    }
    expect(cells.size).toBeGreaterThan(3);
  });

  it('is the same room for the same seed', () => {
    const again = buildRun(SEEDS[4]).floors.find(f => f.secret)!.secret;
    expect(again).toEqual(runs[4].run.floors.find(f => f.secret)!.secret);
  });

  it('is sealed: air inside, ordinary breakable blocks all round, no air touching it from outside', () => {
    for (const { seed, run } of runs) {
      const s = run.floors.find(f => f.secret)!.secret!, w = run.w;
      let air = 0;
      for (let z = s.z0 - 1; z <= s.z0 + s.d; z++) for (let y = s.y0 - 1; y <= s.y0 + s.h; y++) for (let x = s.x0 - 1; x <= s.x0 + s.w; x++) {
        const inside = inSecretRoom(s, x, y, z), m = w.get(x, y, z);
        if (inside) { if (m === AIR) air++; continue; }
        // the shell: a block a pickaxe or an intention can break (never bedrock, never an unbreakable chest)
        expect(m, `seed ${seed} shell at ${x},${y},${z}`).not.toBe(AIR);
        expect(m).not.toBe(MAT.bedrock);
      }
      expect(air, `seed ${seed}`).toBeGreaterThan(s.w * s.d * s.h - 2 * PORTAL_W * PORTAL_H);
      // one block further out is never air: no door, corridor or neighbouring room reaches it
      for (let z = s.z0 - 2; z <= s.z0 + s.d + 1; z++) for (let x = s.x0 - 2; x <= s.x0 + s.w + 1; x++) for (let y = s.y0; y < s.y0 + s.h; y++) {
        const ring = x === s.x0 - 2 || x === s.x0 + s.w + 1 || z === s.z0 - 2 || z === s.z0 + s.d + 1;
        if (ring) expect(w.get(x, y, z), `seed ${seed} rock at ${x},${y},${z}`).not.toBe(AIR);
      }
    }
  });

  it('holds the stone frame, open in its middle: the portal stands inside', () => {
    const s = runs[0].run.floors.find(f => f.secret)!.secret!, w = runs[0].run.w;
    const { x, y, z } = s.portal;
    expect(w.get(x, y, z)).toBe(AIR);
    expect(w.get(x + 1, y + 2, z)).toBe(AIR);
    expect(w.get(x - 1, y, z)).not.toBe(AIR);
    expect(w.get(x + 2, y, z)).not.toBe(AIR);
    expect(w.get(x, y - 1, z)).not.toBe(AIR);
    expect(w.get(x, y + 3, z)).not.toBe(AIR);
  });

  it('asks a thread and a shell: the parts the issue names, and nothing else', () => {
    for (const id of CARTOGRAPHER_THREADS) { expect(PART_BY_ID.has(id), id).toBe(true); expect(secretPieceOf(id)).toBe('thread'); }
    for (const id of CARTOGRAPHER_SHELLS) { expect(PART_BY_ID.has(id), id).toBe(true); expect(secretPieceOf(id)).toBe('shell'); }
    expect(secretPieceOf('doubt.flesh')).toBeNull();
  });

  it('shows on the star map once revealed, as a told star with the Cartographer\'s mark and no door', () => {
    const f = runs[0].run.floors.find(x => x.secret)!, s = f.secret!;
    const before = floorStarMap(f, f.floor, new Set(), -1, NO_MARKS);
    expect(before.stars.some(st => st.id === -1)).toBe(false);
    const after = floorStarMap(f, f.floor, new Set(), -1, { ...NO_MARKS, secret: { floor: f.floor, gx: s.gx, gz: s.gz } });
    const star = after.stars.find(st => st.id === -1)!;
    expect([star.gx, star.gz, star.state, star.cartographer]).toEqual([s.gx, s.gz, 'told', true]);
    expect(after.lines.some(([a, b]) => a === -1 || b === -1)).toBe(false);
  });
});
