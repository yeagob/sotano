// The three secret sittings of the Sanctuary (docs/design/built/presences/MEDITATION-APP.md §3a, issue #1077):
// Mula bandha, the Sufi circle and the Breath of fire. They open with the six meditation achievements or the hour,
// read from the save's achievements; until then nothing names them. Each keeps the owner's timing, has its words in
// English and Spanish, its own colours and scene. Collectively they award Kundalini Yoga.

import { describe, expect, it } from 'vitest';
import {
  ALL_SEQUENCES, HOUR_ACHIEVEMENT, SECRET_SEQUENCES, SECRET_SEQUENCE_IDS, SEQUENCE, SEQUENCES, SEQUENCE_IDS, SIX_ACHIEVEMENTS,
  blurbKey, lineKey, momentAt, nameKey, palOf, partAt, partKey, planSitting, secretMeditationsOpen, sittingLengthSec, skipPart,
  type PaletteRole, type Sequence,
} from '../src/content/presences/meditations';
import { MeditationApp } from '../src/game/meditation-app';
import { nearestTile } from '../src/game/meditation-view';
import { ACHIEVEMENTS } from '../src/content/achievements';
import { isUnlocked, track } from '../src/game/achievements';
import { EFFECTS, makeScene, type SceneFrame } from '../src/render/meditation-scenes';
import { PALETTE } from '../src/content/palette';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const en = EN.messages as Record<string, unknown>;
const es = ES.messages as Record<string, unknown>;
const S = 1000;
const seq = (id: string) => SECRET_SEQUENCES.find(s => s.id === id)!;
const partMs = (s: Sequence, sec: number, id: string) => {
  const plan = planSitting(s, sec, () => 0);
  const i = s.parts.findIndex(p => p.id === id);
  return plan.bounds[i + 1] - plan.bounds[i];
};
/** Every whole-second length a sitting can roll. */
const lengths = (s: Sequence) => { const [lo, hi] = s.length!; return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i); };
/** A save record that holds these achievements, as the keeper reads it. */
const save = (ids: readonly string[]) => ({ achievements: Object.fromEntries(ids.map(id => [id, 1])) });
const opens = (ids: readonly string[]) => secretMeditationsOpen(id => isUnlocked(save(ids), id));

describe('the unlock', () => {
  it('stays closed with five of the six meditation achievements, whichever one is missing', () => {
    for (const missing of SIX_ACHIEVEMENTS) expect(opens(SIX_ACHIEVEMENTS.filter(id => id !== missing)), missing).toBe(false);
  });

  it('opens with all six meditation achievements', () => {
    expect(SIX_ACHIEVEMENTS).toEqual(['meditation.ground', 'meditation.dusk', 'meditation.night', 'meditation.box', 'meditation.warm', 'meditation.river']);
    expect(opens(SIX_ACHIEVEMENTS)).toBe(true);
  });

  it('opens with the hour alone', () => {
    expect(HOUR_ACHIEVEMENT).toBe('meditation.hour');
    expect(opens([HOUR_ACHIEVEMENT])).toBe(true);
    expect(opens(['meditation.ground', HOUR_ACHIEVEMENT])).toBe(true);
  });

  it('stays closed with neither, however many other achievements the save holds', () => {
    expect(opens([])).toBe(false);
    expect(opens(['meditation.another', 'book.page.7', 'presence.child', 'meditation.ground', 'meditation.dusk'])).toBe(false);
  });

  it('the six and the hour are real achievements of the catalogue, the six each three sittings', () => {
    for (const id of SIX_ACHIEVEMENTS) expect(ACHIEVEMENTS.find(a => a.id === id)?.times, id).toBe(3);
    expect(ACHIEVEMENTS.find(a => a.id === HOUR_ACHIEVEMENT)?.times).toBe(3600);
  });

  it('closed, the library offers the six and names none of the secret sittings; open, all nine', () => {
    const closed = new MeditationApp(undefined, () => 0, undefined, false);
    closed.act('meditate', 0);
    expect(closed.tiles).toEqual(SEQUENCE_IDS.map(id => `seq:${id}`));
    for (const id of SECRET_SEQUENCE_IDS) expect(closed.tiles.join()).not.toContain(id);
    expect(closed.act('seq:mula', 0)).toBeNull();
    expect(closed.screen, 'a closed secret sitting cannot be started').toBe('library');

    const open = new MeditationApp(undefined, () => 0, undefined, true);
    open.act('meditate', 0);
    expect(open.tiles).toEqual([...SEQUENCE_IDS, 'mula', 'sufi', 'fire'].map(id => `seq:${id}`));
    open.act('seq:sufi', 0);
    expect(open.screen).toBe('session');
    expect(open.plan!.seq.id).toBe('sufi');
  });
});

describe('the three sittings', () => {
  it('are three, secret, with their own scenes and effects, and shares that add to 100', () => {
    expect(SECRET_SEQUENCE_IDS).toEqual(['mula', 'sufi', 'fire']);
    expect(SEQUENCES.some(s => s.secret)).toBe(false);
    const effects = new Set(SEQUENCES.flatMap(s => s.parts.map(p => p.effect)));
    for (const s of SECRET_SEQUENCES) {
      expect(s.secret, s.id).toBe(true);
      expect(s.practice, s.id).toBeNull();
      expect(s.parts.reduce((a, p) => a + p.share, 0), s.id).toBe(100);
      expect(s.parts.map(p => p.effect), s.id).toEqual(EFFECTS[s.scene]);
      for (const p of s.parts) { expect(effects.has(p.effect), p.effect).toBe(false); effects.add(p.effect); }
    }
    expect(new Set(ALL_SEQUENCES.map(s => s.scene)).size).toBe(9);
  });

  it('each one fills its length exactly, for every length it can roll', () => {
    for (const s of SECRET_SEQUENCES) for (const sec of lengths(s)) {
      const plan = planSitting(s, sec, () => 0.5);
      expect(plan.bounds[0]).toBe(0);
      expect(plan.bounds.at(-1), `${s.id} ${sec}`).toBe(sec * S);
      const sum = s.parts.reduce((a, _, i) => a + plan.bounds[i + 1] - plan.bounds[i], 0);
      expect(sum, `${s.id} ${sec}`).toBe(sec * S);
      expect(momentAt(plan, sec * S - 1).done).toBe(false);
      expect(momentAt(plan, sec * S).done).toBe(true);
    }
  });

  it('rolls only inside its own range, ends included', () => {
    for (const s of SECRET_SEQUENCES) {
      const [lo, hi] = s.length!;
      expect(sittingLengthSec(s, () => 0)).toBe(lo);
      expect(sittingLengthSec(s, () => 0.9999)).toBe(hi);
      for (let r = 0; r < 1; r += 0.013) {
        const sec = sittingLengthSec(s, () => r);
        expect(sec).toBeGreaterThanOrEqual(lo);
        expect(sec).toBeLessThanOrEqual(hi);
      }
    }
  });

  it('Mula bandha: one in-breath, then a held breath of 20 to 30 seconds, then the release', () => {
    const s = seq('mula');
    expect(s.parts.map(p => p.id)).toEqual(['arrive', 'inhale', 'hold', 'release']);
    for (const sec of lengths(s)) {
      const hold = partMs(s, sec, 'hold');
      expect(hold, `${sec}`).toBeGreaterThanOrEqual(20 * S);
      expect(hold, `${sec}`).toBeLessThanOrEqual(30 * S);
      const plan = planSitting(s, sec, () => 0);
      // the whole hold is one held breath, its count running down the whole hold
      for (let t = plan.bounds[2]; t < plan.bounds[3]; t += 250) {
        const m = momentAt(plan, t);
        expect(m.breath, `${sec} at ${t}`).toBe('full');
        expect(m.lung).toBe(1);
      }
      const start = momentAt(plan, plan.bounds[2]);
      expect(Math.round(start.beatS * S)).toBe(hold);
      expect(momentAt(plan, plan.bounds[1]).breath).toBe('in');
      expect(momentAt(plan, plan.bounds[3]).breath).toBe('out');
    }
  });

  it('the Sufi circle: 40 seconds, 20 seconds one way and then 20 seconds the other, in forward and out back', () => {
    const s = seq('sufi');
    expect(s.length).toEqual([40, 40]);
    expect(sittingLengthSec(s, () => 0.37)).toBe(40);
    expect(s.parts.map(p => p.id)).toEqual(['one', 'other']);
    expect(partMs(s, 40, 'one')).toBe(20 * S);
    expect(partMs(s, 40, 'other')).toBe(20 * S);
    for (const p of s.parts) expect(p.pace.map(([k]) => k), p.id).toEqual(['in', 'out']);
    const plan = planSitting(s, 40, () => 0);
    expect(partAt(plan, 19999)).toBe(0);
    expect(partAt(plan, 20000)).toBe(1);
  });

  it('the Breath of fire: 20 to 30 seconds of quick breaths that alternate in and out, about one a second', () => {
    const s = seq('fire');
    expect(s.parts.map(p => p.id)).toEqual(['arrive', 'fire', 'rest']);
    for (const sec of lengths(s)) {
      const fire = partMs(s, sec, 'fire');
      expect(fire, `${sec}`).toBeGreaterThanOrEqual(20 * S);
      expect(fire, `${sec}`).toBeLessThanOrEqual(30 * S);
      const plan = planSitting(s, sec, () => 0);
      const kinds: string[] = [];
      let lastBeat = -1;
      for (let t = plan.bounds[1]; t < plan.bounds[2]; t += 50) {
        const m = momentAt(plan, t);
        if (m.beat !== lastBeat) { kinds.push(m.breath); lastBeat = m.beat; }
      }
      expect(kinds.length, `${sec}: beats`).toBeGreaterThanOrEqual(38);
      for (const [i, k] of kinds.entries()) expect(k, `${sec}: beat ${i}`).toBe(i % 2 ? 'out' : 'in');
      expect(kinds.at(-1)).toBe('out');
    }
  });

  it('never lengthens: no Add time, and Next part shortens the sitting so a hold never grows', () => {
    const app = new MeditationApp(undefined, () => 0, undefined, true);
    app.act('meditate', 0);
    app.act('seq:mula', 0);
    expect(app.tiles).not.toContain('extend');
    expect(app.canExtend).toBe(false);
    expect(app.extend()).toBe(false);
    const plan = app.plan!, hold = plan.bounds[3] - plan.bounds[2];
    const skipped = skipPart(plan, 1000);
    expect(skipped.bounds[3] - skipped.bounds[2]).toBe(hold);
    expect(skipped.totalMs).toBe(plan.totalMs - (plan.bounds[1] - 1000));
    expect(skipped.bounds.at(-1)).toBe(skipped.totalMs);
    expect(partAt(skipped, 1000)).toBe(1);
    // the six keep their rule: the length stays and Add time is offered
    const six = new MeditationApp(undefined, () => 0, undefined, true);
    six.act('meditate', 0);
    six.act('seq:box', 0);
    expect(six.tiles).toContain('extend');
    expect(six.canExtend).toBe(true);
  });
});

describe('the words', () => {
  it('every name, blurb, part and line of the three is in English and Spanish, short enough for the screen', () => {
    for (const s of SECRET_SEQUENCES) {
      const keys = [nameKey(s), blurbKey(s)];
      for (const [i, p] of s.parts.entries()) {
        keys.push(partKey(s, i));
        for (let n = 1; n <= p.lines; n++) keys.push(lineKey(s, i, n));
        expect(en, `${s.id}.${p.id} has no line past its count`).not.toHaveProperty([`med.${s.id}.${p.id}.${p.lines + 1}`]);
      }
      for (const k of keys) {
        expect(typeof en[k], `en ${k}`).toBe('string');
        expect(typeof es[k], `es ${k}`).toBe('string');
        expect((en[k] as string).length, k).toBeLessThanOrEqual(80);
        expect((es[k] as string).length, k).toBeLessThanOrEqual(90);
      }
    }
    expect(en['sanctuary.secret']).toBe('Secret');
    expect(es['sanctuary.secret']).toBe('Secreta');
  });

  it('keeps the owner names', () => {
    expect([en['med.mula.name'], en['med.sufi.name'], en['med.fire.name']]).toEqual(['Mula bandha', 'Sufi circle', 'Breath of fire']);
    expect([es['med.mula.name'], es['med.sufi.name'], es['med.fire.name']]).toEqual(['Mula bandha', 'Círculo sufí', 'Respiración de fuego']);
  });

  it('says stop if dizzy on the card and in the first line, which is always shown (one line in the first part)', () => {
    for (const s of SECRET_SEQUENCES) {
      expect(s.parts[0].lines, s.id).toBe(1);
      for (const k of [blurbKey(s), lineKey(s, 0, 1)]) {
        expect(en[k] as string, `en ${k}`).toMatch(/dizzy/);
        expect(es[k] as string, `es ${k}`).toMatch(/mareas/);
      }
    }
  });

  it('Mula bandha names the pelvic floor and nothing more explicit', () => {
    const words = Object.entries(en).filter(([k]) => k.startsWith('med.mula.')).map(([, v]) => v as string).join(' ');
    expect(words).toMatch(/pelvic floor/);
    expect(words).not.toMatch(/genital|anus|anal|perine/i);
    const palabras = Object.entries(es).filter(([k]) => k.startsWith('med.mula.')).map(([, v]) => v as string).join(' ');
    expect(palabras).toMatch(/suelo pélvico/);
    expect(palabras).not.toMatch(/genital|ano\b|anal|perin/i);
  });

  it('the Breath of fire counts in, out, in, out, and its out-breath is the strong one, navel in', () => {
    expect(en['med.fire.fire.2']).toMatch(/In, out, in, out/);
    expect(es['med.fire.fire.2']).toMatch(/Inhala, exhala, inhala, exhala/);
    expect(en['med.fire.fire.1']).toMatch(/Out hard.*navel in/);
    expect(es['med.fire.fire.1']).toMatch(/Exhala fuerte.*ombligo/);
  });
});

describe('the look', () => {
  const ROLES: PaletteRole[] = ['high', 'mid', 'deep', 'glow', 'accent', 'accent2', 'mote', 'ink'];
  const lum = (hex: string) => {
    const ch = [0, 2, 4].map(i => parseInt(hex.slice(1 + i, 3 + i), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const contrast = (a: string, b: string) => { const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p); return (hi + 0.05) / (lo + 0.05); };

  it('each has its own palette, none of the six colours, with ink that reads on every background stop', () => {
    const six = new Set(SEQUENCE_IDS.flatMap(id => ROLES.map(r => PALETTE[palOf(id, r)])));
    for (const s of SECRET_SEQUENCES) {
      for (const r of ROLES) {
        const hex = PALETTE[palOf(s.id, r)];
        expect(hex, `${s.id}.${r}`).toMatch(/^#[0-9A-F]{6}$/);
        expect(six.has(hex), `${s.id}.${r} is one of the six`).toBe(false);
      }
      for (const r of ['high', 'mid', 'deep'] as const) {
        expect(contrast(PALETTE[palOf(s.id, 'ink')], PALETTE[palOf(s.id, r)]), `${s.id} ink on ${r}`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(PALETTE[palOf(s.id, 'mote')], PALETTE[palOf(s.id, r)]), `${s.id} secondary on ${r}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(new Set(SECRET_SEQUENCES.map(s => PALETTE[palOf(s.id, 'accent')])).size).toBe(3);
  });

  function canvas() {
    const calls: Record<string, number> = {};
    const gradient = { addColorStop() {} };
    const target = { calls } as Record<string, unknown>;
    return new Proxy(target, {
      get(t, k: string) {
        if (k in t) return t[k];
        if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => gradient;
        return () => { calls[k] = (calls[k] ?? 0) + 1; };
      },
      set(t, k: string, v) { t[k] = v; return true; },
    }) as unknown as CanvasRenderingContext2D & { calls: Record<string, number> };
  }
  const frame = (over: Partial<SceneFrame>): SceneFrame => ({ p: 0, lung: 0.5, breath: 'in', breathT: 0.5, beat: 0, t: 0, dt: 1 / 30, cap: 160, effects: true, sway: true, gather: 0, ...over });

  it('every scene paints a whole sitting under its mote cap, and calm visuals keeps only the still breath shape', () => {
    for (const s of SECRET_SEQUENCES) for (const [w, h, cap] of [[1366, 768, 160], [812, 375, 70]] as const) {
      const plan = planSitting(s, s.length![1], () => 0), scene = makeScene(s.scene), c = canvas();
      let peak = 0;
      for (let t = 0; t < plan.totalMs; t += 33) {
        const m = momentAt(plan, t);
        scene.paint(c, w, h, frame({ p: m.part + m.partT, part: m.part, lung: m.lung, breath: m.breath, breathT: m.breathT, beat: m.beat, t: t / S, cap }));
        peak = Math.max(peak, scene.motes.length);
      }
      expect(peak, `${s.id} ${w}x${h}`).toBeLessThanOrEqual(cap);
      const calm = canvas(), still = makeScene(s.scene);
      for (let i = 0; i < 60; i++) still.paint(calm, w, h, frame({ p: 1.5, t: i / 30, effects: false, sway: false, cap: 0 }));
      expect(still.motes.length).toBe(0);
      expect(calm.calls.translate ?? 0, `${s.id}: no sway`).toBe(0);
      expect(calm.calls.arc, `${s.id}: the breath shape`).toBeGreaterThan(0);
    }
  });

  it('the scenes are marked provisional until the gallery gate', () => {
    const src = readFileSync(join(__dirname, '..', 'src/render/meditation-scenes.ts'), 'utf8');
    expect(src).toMatch(/PROVISIONAL: they have not yet passed the gallery\s*\n?\s*(\/\/ )?gate/);
  });
});

describe('the library around the six', () => {
  // the wide layout (index.html): Mula bandha above the six, the Sufi circle on the left, the Breath of fire on the right
  const tile = (id: string, x: number, y: number, w = 200, h = 100) => ({ id: `seq:${id}`, x, y, w, h });
  const wide = [
    tile('mula', 500, 0), tile('sufi', 0, 170, 220), tile('fire', 980, 170, 220),
    tile('ground', 260, 120), tile('dusk', 500, 120), tile('night', 740, 120),
    tile('box', 260, 240), tile('warm', 500, 240), tile('river', 740, 240),
  ];

  it('a step reaches the tile that lies that way, above and beside the six', () => {
    expect(nearestTile(wide, 'seq:dusk', 0, -1)).toBe('seq:mula');
    expect(nearestTile(wide, 'seq:mula', 0, 1)).toBe('seq:dusk');
    expect(nearestTile(wide, 'seq:ground', -1, 0)).toBe('seq:sufi');
    expect(nearestTile(wide, 'seq:box', -1, 0)).toBe('seq:sufi');
    expect(nearestTile(wide, 'seq:river', 1, 0)).toBe('seq:fire');
    expect(nearestTile(wide, 'seq:sufi', 1, 0)).toMatch(/seq:(ground|box)/);
    expect(nearestTile(wide, 'seq:fire', -1, 0)).toMatch(/seq:(night|river)/);
    expect(nearestTile(wide, 'seq:mula', 0, -1)).toBeNull();
  });

  it('every tile can be reached from every other by steps', () => {
    const ids = wide.map(t => t.id);
    for (const from of ids) {
      const seen = new Set([from]), queue = [from];
      while (queue.length) {
        const at = queue.shift()!;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const n = nearestTile(wide, at, dx, dy);
          if (n && !seen.has(n)) { seen.add(n); queue.push(n); }
        }
      }
      expect(seen.size, from).toBe(ids.length);
    }
  });

  it('the app follows the layout it is given, and keeps the plain grid without one', () => {
    const app = new MeditationApp(undefined, () => 0, undefined, true);
    app.act('meditate', 0);
    app.neighbour = (from, dx, dy) => nearestTile(wide, from, dx, dy);
    app.selected = 'seq:dusk';
    app.move(0, -1, 3);
    expect(app.selected).toBe('seq:mula');
    app.move(0, -1, 3);
    expect(app.selected, 'nothing above: stays').toBe('seq:mula');
  });
});

describe('Kundalini Yoga', () => {
  it('the nine meditation achievements contain one collective award for the three secret sittings', () => {
    const ids = ACHIEVEMENTS.map(a => a.id);
    for (const id of SECRET_SEQUENCE_IDS) expect(ids.join()).not.toContain(id);
    expect(ids.filter(id => id.startsWith('meditation.')).sort()).toEqual([...SIX_ACHIEVEMENTS, 'meditation.another', 'meditation.hour', 'meditation.kundalini'].sort());
    expect(ACHIEVEMENTS.find(a => a.id === 'meditation.kundalini')).toMatchObject({ times: 3, each: { field: 'meditation', values: SECRET_SEQUENCE_IDS } });
    for (const a of ACHIEVEMENTS) {
      const where = (a as { where?: Record<string, unknown> }).where;
      if (where && 'meditation' in where) expect(SECRET_SEQUENCE_IDS, a.id).not.toContain(where.meditation);
    }
  });

  it('finishing each secret sitting three times unlocks only the collective achievement once', () => {
    let state = { achievements: {}, counts: {} } as Parameters<typeof track>[0];
    const unlocked: string[] = [];
    for (let i = 0; i < 10; i++) for (const id of SECRET_SEQUENCE_IDS) {
      const r = track(state, 'meditationComplete', { meditation: id, source: 'vault', seconds: SEQUENCE[id].length![1] }, i);
      state = r.state;
      unlocked.push(...r.unlocked.map(a => (typeof a === 'string' ? a : a.id)));
    }
    expect(unlocked).toEqual(['meditation.kundalini']);
  });
});

describe('a step in the real layout', () => {
  it('a tile of the same row whose centre sits a pixel higher is not above (the rows of the six are uneven)', () => {
    const tiles = [
      { id: 'seq:mula', x: 494, y: 151, w: 292, h: 158 },
      { id: 'seq:ground', x: 306, y: 319, w: 215, h: 133 },
      { id: 'seq:dusk', x: 532, y: 320, w: 215, h: 134 },
    ];
    expect(nearestTile(tiles, 'seq:dusk', 0, -1)).toBe('seq:mula');
    expect(nearestTile(tiles, 'seq:ground', 0, -1)).toBe('seq:mula');
  });
});

describe('a step down the left column', () => {
  it('goes to the tile below in line, not to the side sitting a little lower', () => {
    const tiles = [
      { id: 'seq:sufi', x: 73, y: 395, w: 222, h: 133 },
      { id: 'seq:ground', x: 306, y: 319, w: 215, h: 133 },
      { id: 'seq:box', x: 306, y: 465, w: 215, h: 138 },
    ];
    expect(nearestTile(tiles, 'seq:ground', 0, 1)).toBe('seq:box');
    expect(nearestTile(tiles, 'seq:box', 0, -1)).toBe('seq:ground');
    expect(nearestTile(tiles, 'seq:ground', -1, 0)).toBe('seq:sufi');
  });
});
