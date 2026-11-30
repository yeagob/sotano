// The secret room (issue #414): it exists in every run, in an empty cell of the Cartographer's floor,
// drawn from its own fork, sealed in ordinary blocks (found by digging), with a stone frame inside. Owner, 2026-11-28.
import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { dwellerFloorOf } from '../src/content/presences';
import { NO_MARKS, floorStarMap } from '../src/game/star-map';
import { CARTOGRAPHER_SHELLS, CARTOGRAPHER_SILKS, PORTAL_H, PORTAL_W, inSecretRoom, secretCells, secretPieceOf } from '../src/world/secret-room';
import { PART_BY_ID } from '../src/content/parts';
import { rosterOf } from '../src/content/enemies';
import { LAST_FLOOR } from '../src/content/levels';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { buildRun } from './helpers';

const SEEDS = [1, 2, 3, 7, 42, 99, 0xBEEF, 1234, 31337, 777];

describe('the secret room', () => {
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

  it('asks a silk and a shell: the parts the owner names, and nothing else', () => {
    for (const id of CARTOGRAPHER_SILKS) { expect(PART_BY_ID.has(id), id).toBe(true); expect(secretPieceOf(id)).toBe('silk'); }
    for (const id of CARTOGRAPHER_SHELLS) { expect(PART_BY_ID.has(id), id).toBe(true); expect(secretPieceOf(id)).toBe('shell'); }
    expect(secretPieceOf('doubt.flesh')).toBeNull();
  });

  it("has one silk, the Lectern's mind part, and six shells, the parts whose description says shell (owner, 2026-12-02)", () => {
    expect([...CARTOGRAPHER_SILKS]).toEqual(['critic.mind']);
    expect(PART_BY_ID.get('critic.mind')!.name).toBe("The Lectern's silk");
    expect(PART_BY_ID.get('critic.mind')!.description).toMatch(/silk thread/);
    // the silk keeps its kind: not a heart, so the Listener's and the Trickster's heart rule never takes it as a piece
    expect(PART_BY_ID.get('critic.mind')!.kind).toBe('mind');
    expect([...CARTOGRAPHER_SHELLS].sort()).toEqual([
      'alarm.flesh', 'avoidance.essence', 'avoidance.flesh', 'dread.flesh', 'panic.flesh', 'perfectionism.flesh',
    ]);
    for (const id of CARTOGRAPHER_SHELLS) {
      const p = PART_BY_ID.get(id)!;
      expect(`${p.name} ${p.description}`, id).toMatch(/shell|husk/);
    }
    // not shells (owner's call): a figure under the shell, and the parts that are only a ring
    for (const id of ['perfectionism.heart', 'rumination.essence', 'cynicism.flesh', 'dread.mind']) {
      expect(PART_BY_ID.has(id), id).toBe(true);
      expect(secretPieceOf(id), id).toBeNull();
    }
    // the first silk sources are ordinary parts now
    for (const id of ['resentment.flesh', 'paralysis.heart']) {
      expect(PART_BY_ID.has(id), id).toBe(true);
      expect(secretPieceOf(id), id).toBeNull();
    }
  });

  it('names the pieces in both languages: the silk is silk, every shell says "Caparazón" in Spanish', () => {
    const en = EN.content.parts, es = ES.content.parts;
    expect(en['critic.mind']?.name ?? PART_BY_ID.get('critic.mind')!.name).toBe("The Lectern's silk");
    expect(es['critic.mind']!.name).toBe('El hilo de seda del Atril');
    expect(es['critic.mind']!.description).toMatch(/seda/);
    for (const id of CARTOGRAPHER_SHELLS) {
      const enName = en[id]?.name ?? PART_BY_ID.get(id)!.name;
      expect(enName.length, id).toBeGreaterThan(0);
      expect(es[id]?.name, id).toContain('Caparazón');
      expect(es[id]?.name, id).not.toMatch(/cáscara/i);
      expect(es[id]?.description, id).not.toMatch(/cáscara/i);
    }
  });

  it("can be completed on every floor the Cartographer may wait on: each roster holds the silk's and a shell's source", () => {
    const owner = (id: string) => PART_BY_ID.get(id)!.source;
    const silkFrom = new Set([...CARTOGRAPHER_SILKS].map(owner));
    const shellFrom = new Set([...CARTOGRAPHER_SHELLS].map(owner));
    expect([...silkFrom]).toEqual(['critic']);
    for (let k = 1; k <= LAST_FLOOR; k++) {
      const roster = rosterOf(k);
      expect(roster.some(e => silkFrom.has(e)), `floor ${k} silk (${roster.join(', ')})`).toBe(true);
      expect(roster.some(e => shellFrom.has(e)), `floor ${k} shell (${roster.join(', ')})`).toBe(true);
      // Panic's husk walks every floor, so no floor depends on a narrower source
      expect(roster, `floor ${k}`).toContain('panic');
    }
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
