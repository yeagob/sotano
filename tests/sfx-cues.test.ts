// The sound design's tables and rules (issue #217, docs/design/built/feel/AUDIO.md). Node only: no WebAudio is
// built here (audio stays locked, every cue is a no-op), so these test the data and the rules, never the sound.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as audio from '../src/audio/sfx';
import {
  BOSS_VOICE, CREATURE_RULE, CREATURE_VOICE, CUE_FAMILY, MOTIF_RULE, MUTE_RATE, PROJECTION_MOTIF, SPATIAL_KIND, SPATIAL_PROFILES,
  STAT_TICKS, VOICE_BUDGET, easeToward, floorEnterVoice, motifOf, muteLevel, pickVoice, spatialGain, statTicks, uiCueFor, voiceState,
} from '../src/audio/cues';
import { ENEMIES } from '../src/content/enemies';
import { BOSSES } from '../src/content/bosses';
import { CREATURES } from '../src/content/creatures';

const GROUPS = ['sfx', 'sfx2', 'sfx3', 'sfxHeart', 'sfxKairos', 'sfxBoss', 'sfxWorld', 'sfxUi', 'sfxStat'] as const;
const src = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');

function sources(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(join(__dirname, '..', dir), { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...sources(p));
    else if (p.endsWith('.ts')) out.push(p);
  }
  return out;
}

describe('the cue register', () => {
  const played = GROUPS.flatMap(g => Object.keys((audio as unknown as Record<string, Record<string, unknown>>)[g]).map(k => `${g}.${k}`));

  it('lists every one-shot cue the code plays, and nothing else', () => {
    expect([...played].sort()).toEqual(Object.keys(CUE_FAMILY).sort());
  });

  it('has no cue name twice', () => {
    expect(new Set(played).size).toBe(played.length);
  });

  it('gives every spatial kind the game plays a reach', () => {
    const kinds = new Set<string>();
    for (const f of sources('src')) {
      const text = readFileSync(join(__dirname, '..', f), 'utf8');
      for (const m of text.matchAll(/\bcue\(e, '([a-z]+)'\)/g)) kinds.add(m[1]);
      for (const m of text.matchAll(/spatial\.cue\('([a-z]+)'/g)) kinds.add(m[1]);
    }
    for (const m of src('src/audio/sky/lion.ts').matchAll(/'([a-z]+)'/g)) if (m[1] in SPATIAL_KIND) kinds.add(m[1]);
    expect(kinds.size).toBeGreaterThan(10);
    for (const k of kinds) expect(SPATIAL_KIND[k], k).toBeDefined();
  });
});

describe('the spatial reaches', () => {
  it('are sane and ordered: a heavy sound carries farther than a room sound, a room sound farther than a near one', () => {
    for (const p of Object.values(SPATIAL_PROFILES)) {
      expect(p.ref).toBeGreaterThan(0);
      expect(p.rolloff).toBeGreaterThan(0);
      expect(p.max).toBeGreaterThan(p.ref);
      expect(spatialGain(p, p.ref)).toBe(1);
      expect(spatialGain(p, p.ref + 4)).toBeLessThan(spatialGain(p, p.ref + 1));
      expect(spatialGain(p, p.max + 50)).toBe(spatialGain(p, p.max));
    }
    const at = (d: number) => [SPATIAL_PROFILES.near, SPATIAL_PROFILES.room, SPATIAL_PROFILES.heavy].map(p => spatialGain(p, d));
    const [n, r, h] = at(10);
    expect(n).toBeLessThan(r);
    expect(r).toBeLessThan(h);
  });
});

describe('the beings\' voices', () => {
  it('every boss has a voice, and every voice is a boss', () => {
    expect(Object.keys(BOSS_VOICE).sort()).toEqual(BOSSES.map(b => b.id).sort());
  });

  it('every projection has a motif, and every motif is a projection', () => {
    expect(Object.keys(PROJECTION_MOTIF).sort()).toEqual(ENEMIES.map(e => e.id).sort());
  });

  it('every creature has an idle voice, and every voice is a creature', () => {
    expect(Object.keys(CREATURE_VOICE).sort()).toEqual(CREATURES.map(c => c.id).sort());
  });

  it('every being with a fight or a home has a motif', () => {
    for (const d of [...ENEMIES, ...BOSSES, ...CREATURES]) expect(motifOf(d.id), d.id).not.toBeNull();
    expect(motifOf('no-such-being')).toBeNull();
  });

  it('no two projections share a motif', () => {
    const sig = Object.values(PROJECTION_MOTIF).map(m => `${m.root}|${m.wave}|${m.steps.join(',')}`);
    expect(new Set(sig).size).toBe(sig.length);
  });

  it('a motif is short and keeps to the voice budget', () => {
    for (const m of [...Object.values(PROJECTION_MOTIF), ...Object.values(CREATURE_VOICE), ...BOSSES.map(b => motifOf(b.id)!)]) {
      expect(m.steps.length).toBeGreaterThan(0);
      expect(m.steps.length).toBeLessThanOrEqual(VOICE_BUDGET.oscillators);
      expect(m.gap * m.steps.length).toBeLessThanOrEqual(0.6 + 1e-9);
      expect(m.root).toBeGreaterThan(60);
      expect(m.root * Math.pow(2, Math.max(...m.steps) / 12)).toBeLessThan(8000);
    }
  });
});

describe('the near beings\' scheduler', () => {
  it('picks the nearest being in reach', () => {
    const st = voiceState();
    const pick = pickVoice([{ id: 1, d: 5 }, { id: 2, d: 3 }, { id: 3, d: MOTIF_RULE.range + 1 }], 10, st, MOTIF_RULE);
    expect(pick?.id).toBe(2);
  });

  it('keeps one voice per gap over all beings, and each being to its own wait', () => {
    const st = voiceState();
    const near = [{ id: 1, d: 2 }, { id: 2, d: 4 }];
    expect(pickVoice(near, 0, st, MOTIF_RULE)?.id).toBe(1);
    expect(pickVoice(near, MOTIF_RULE.gap / 2, st, MOTIF_RULE)).toBeNull();
    expect(pickVoice(near, MOTIF_RULE.gap, st, MOTIF_RULE)?.id).toBe(2);
    expect(pickVoice(near, MOTIF_RULE.gap * 2, st, MOTIF_RULE)).toBeNull();
    expect(pickVoice(near, MOTIF_RULE.each, st, MOTIF_RULE)?.id).toBe(1);
  });

  it('forgets beings once their wait is over, so its memory stays small', () => {
    const st = voiceState();
    for (let i = 0; i < 50; i++) pickVoice([{ id: i, d: 1 }], i * CREATURE_RULE.gap, st, CREATURE_RULE);
    expect(st.each.size).toBeLessThanOrEqual(Math.ceil(CREATURE_RULE.each / CREATURE_RULE.gap) + 1);
  });
});

describe('the floor entry', () => {
  it('goes one semitone lower per floor and darker in the deep circles', () => {
    for (let d = 1; d <= 12; d++) expect(floorEnterVoice(d).root).toBeLessThan(floorEnterVoice(d - 1).root);
    expect(floorEnterVoice(1).steps).toEqual([0, 4, 7]);
    expect(floorEnterVoice(6).steps).toEqual([0, 3, 7]);
    expect(floorEnterVoice(12).steps).toEqual([0, 3, 6]);
    expect(floorEnterVoice(99)).toEqual(floorEnterVoice(12));
    expect(floorEnterVoice(-3)).toEqual(floorEnterVoice(0));
    expect(floorEnterVoice(12).drop).toBeGreaterThan(30);
  });
});

describe('the menus and the stats', () => {
  it('maps a menu act to its sound, and leaves acts with their own sound alone', () => {
    expect(uiCueFor('tab-items')).toBe('move');
    expect(uiCueFor('tab-map')).toBe('move');
    expect(uiCueFor('presence-offer-accept')).toBe('confirm');
    expect(uiCueFor('presence-choice-2')).toBe('confirm');
    expect(uiCueFor('resume')).toBe('back');
    expect(uiCueFor('presence-offer-decline')).toBe('back');
    expect(uiCueFor('restart')).toBeNull();
    expect(uiCueFor('fov-up')).toBeNull();
  });

  it('ticks once per stat that changed, ups first, never more than the cap', () => {
    expect(statTicks([{ from: 1, to: 2 }, { from: 3, to: 1 }, { from: 2, to: 2 }])).toEqual(['up', 'down']);
    expect(statTicks([{ from: 1, to: 0 }, { from: 0, to: 1 }])).toEqual(['up', 'down']);
    expect(statTicks(Array.from({ length: 9 }, () => ({ from: 0, to: 1 })))).toHaveLength(STAT_TICKS);
    expect(statTicks([])).toEqual([]);
  });
});

describe('the mute rule', () => {
  it('silences the effects bus when muted and leaves it whole when not', () => {
    expect(muteLevel(true)).toBe(0);
    expect(muteLevel(false)).toBe(1);
  });

  it('fades rather than cuts: small steps per frame, silent within half a second, never past the target', () => {
    let g = 1;
    const frame = 1 / 60;
    for (let t = 0; t < 0.5; t += frame) {
      const next = easeToward(g, 0, MUTE_RATE, frame);
      expect(g - next).toBeLessThan(0.2);
      expect(next).toBeGreaterThanOrEqual(0);
      g = next;
    }
    expect(g).toBeLessThan(0.01);
    expect(easeToward(0.5, 1, MUTE_RATE, 0)).toBe(0.5);
  });

  it('reaches the sky voices that skip the master, and not the meditation app', () => {
    expect(src('src/audio/sky/entity.ts')).toContain('effectsOut()');
    expect(src('src/audio/sky/totality.ts')).toContain('effectsOut()');
    expect(src('src/audio/meditation.ts')).not.toContain('effectsOut');
    expect(src('src/audio/sfx.ts')).toContain("isMuted('sfx')");
  });
});

describe('the randomness rule', () => {
  it('the effects draw their jitter from the presentation stream, never Math.random', () => {
    for (const f of ['src/audio/sfx.ts', 'src/audio/cues.ts']) expect(src(f), f).not.toMatch(/Math\.random/);
    expect(src('src/audio/sfx.ts')).toContain("from '../core/fx'");
  });
});
