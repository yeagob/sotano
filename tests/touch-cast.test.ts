import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PALETTE } from '../src/content/palette';
import { HUD_ICONS, intentGlyph } from '../src/content/hud-icons';
import { BINDING } from '../src/input/bindings';
import { bombColourToken, bombGlyph, bombOutlineToken, castGlyph, fireColourToken, PaintCache, paintKey } from '../src/input/touch';

describe('touch fire button: polarity colour', () => {
  it('is the gold of the positive intention (unchanged)', () => {
    expect(fireColourToken('positive')).toBe('light.gold');
  });

  it('is the attack red of the negative intention (owner, 2026-11-28)', () => {
    expect(fireColourToken('negative')).toBe('attack.red.base');
  });

  it('is always a palette token, and the two polarities differ', () => {
    const pos = fireColourToken('positive'), neg = fireColourToken('negative');
    expect(PALETTE[pos]).toBeDefined();
    expect(PALETTE[neg]).toBeDefined();
    expect(pos).not.toBe(neg);
  });

  it('the fire button\'s red does not reach the bomb', () => {
    expect(bombColourToken('negative')).not.toBe(fireColourToken('negative'));
  });
});

describe('touch fire button: the glyph follows the polarity as the PC mark does (owner, 2026-11-28)', () => {
  it('is the gold bead when positive and the charred bead when negative', () => {
    expect(castGlyph('positive')).toBe('intentPositive');
    expect(castGlyph('negative')).toBe('intentNegative');
  });

  it('is exactly the PC mark\'s glyph for both polarities (one mapping, intentGlyph)', () => {
    for (const p of ['positive', 'negative'] as const) expect(castGlyph(p)).toBe(intentGlyph(p));
  });

  it('the two beads differ in pixels, so the glyph changes when the polarity does', () => {
    const px = (i: { rows: string[]; palette: Record<string, string> }) => i.rows.map(r => [...r].map(c => c === '.' ? '.' : i.palette[c]).join(',')).join('|');
    expect(px(HUD_ICONS[castGlyph('positive')])).not.toBe(px(HUD_ICONS[castGlyph('negative')]));
  });

  it('the PC mark reads its bead from the same mapping, not from a CSS rule of its own', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    expect(html).toContain('var(--intent, var(--ico-intentPositive))');
    expect(html).not.toContain('#polarity[data-polarity="negative"]');
  });

  it('the cast binding rests on the positive bead, not a glyph of its own', () => {
    expect(BINDING.cast.touch.icon).toBe('intentPositive');
    expect(HUD_ICONS).not.toHaveProperty('touchCast');
  });
});

describe('the bomb has its own palette (owner, 2026-11-28)', () => {
  const hex = (t: string) => PALETTE[t as keyof typeof PALETTE];
  const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16))); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const mix = (a: string, b: string, p: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * p + parseInt(b.slice(i, i + 2), 16) * (1 - p)).toString(16).padStart(2, '0')).join('');

  it('is black for a negative intention and light for a positive one', () => {
    expect(bombColourToken('negative')).toBe('ink.void');
    expect(bombColourToken('positive')).toBe('bone.paper');
  });

  it('is neither the light\'s gold nor ember, and the count outline is the other value', () => {
    for (const p of ['positive', 'negative'] as const) {
      expect(['light.gold', 'light.ember']).not.toContain(bombColourToken(p));
      expect(bombOutlineToken(p)).not.toBe(bombColourToken(p));
    }
  });

  it('follows the seed: the white seed in a light frame, the black seed in a black frame', () => {
    expect(bombGlyph('positive')).toBe('seedLove');
    expect(bombGlyph('negative')).toBe('seed');
  });

  it('keeps the charred shell legible with a thin bone rim on the ink panel', () => {
    const rim = HUD_ICONS.seed.palette.o;
    expect(rim).toBe('bone.faded');
    expect(ratio(hex(rim), hex('ink.panel'))).toBeGreaterThanOrEqual(4.5);
  });

  it('the light frame reads on the panel, and the black frame reads on the lifted negative face (≥ 3:1)', () => {
    const panel = hex('ink.panel');
    expect(ratio(hex(bombColourToken('positive')), panel)).toBeGreaterThanOrEqual(3);
    // a black frame on the bare panel would vanish: that is why the negative face is lifted in index.html
    expect(ratio(hex(bombColourToken('negative')), panel)).toBeLessThan(1.2);
    const face = mix(hex('bone.faded'), panel, 0.6);
    expect(ratio(hex(bombColourToken('negative')), face)).toBeGreaterThanOrEqual(3);
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    expect(html).toContain('.tb-bomb[data-polarity="negative"] { background-color: color-mix(in srgb, var(--pal-bone-faded) 60%, var(--ui-panel))');
  });

  it('each count digit reads against its outline (≥ 4.5:1)', () => {
    for (const p of ['positive', 'negative'] as const) {
      expect(ratio(hex(bombColourToken(p)), hex(bombOutlineToken(p))), p).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('touch fire button: repaint on every change', () => {
  const base = { hand: 1, bombs: 0, items: 0, drink: '', power: '0.000' };

  it('the paint key changes with the polarity, so a flip repaints the fire button', () => {
    expect(paintKey({ ...base, polarity: 'positive' })).not.toBe(paintKey({ ...base, polarity: 'negative' }));
  });

  it('an unchanged key is not repainted, and a changed key is', () => {
    const cache = new PaintCache();
    const k = paintKey({ ...base, polarity: 'positive' });
    expect(cache.changed(k)).toBe(true);
    expect(cache.changed(k)).toBe(false);
    expect(cache.changed(paintKey({ ...base, polarity: 'negative' }))).toBe(true);
  });

  it('a polarity flip back repaints too (the key is not kept as a one-time value)', () => {
    const cache = new PaintCache();
    cache.changed(paintKey({ ...base, polarity: 'positive' }));
    cache.changed(paintKey({ ...base, polarity: 'negative' }));
    expect(cache.changed(paintKey({ ...base, polarity: 'positive' }))).toBe(true);
  });

  it('a reset (the half turn, the set coming into play) repaints even with the same key', () => {
    const cache = new PaintCache();
    const k = paintKey({ ...base, polarity: 'negative' });
    cache.changed(k);
    cache.reset();
    expect(cache.changed(k)).toBe(true);
  });
});

describe('touch fire button: the two colours stay apart for colour-blind players', () => {
  // Machado 2009 at severity 1.0, the same matrices as tests/attack-colour.test.ts (linear RGB)
  const MATRIX: Record<string, number[][]> = {
    normal: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
    protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
  };
  const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const lab = (hex: string, m: number[][]) => {
    const l = [0, 2, 4].map(i => lin(parseInt(hex.slice(1 + i, 3 + i), 16)));
    const [r, g, b] = m.map(row => Math.max(0, Math.min(1, row[0] * l[0] + row[1] * l[1] + row[2] * l[2])));
    const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
    const f = (t: number) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
  };
  it('gold and attack red are ΔE ≥ 20 apart under normal vision and all three colour-blindness simulations', () => {
    const a = PALETTE[fireColourToken('positive')], b = PALETTE[fireColourToken('negative')];
    for (const [name, m] of Object.entries(MATRIX)) {
      const A = lab(a, m), B = lab(b, m);
      const d = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
      expect(d, name).toBeGreaterThanOrEqual(20);
    }
  });
});

describe('polarity look: the bomb and the marks', () => {
  it('the bomb is the white seed for a positive intention and the black seed for a negative one', () => {
    expect(bombGlyph('positive')).toBe('seedLove');
    expect(bombGlyph('negative')).toBe('seed');
  });

  it('the 10-pixel polarity marks and 12-pixel bomb glyphs use only palette tokens', () => {
    for (const name of ['seed', 'seedLove', 'intentPositive', 'intentNegative'] as const) {
      const icon = HUD_ICONS[name] as { rows: string[]; palette: Record<string, string> };
      const size = name.startsWith('seed') ? 12 : 10;
      expect(icon.rows, name).toHaveLength(size);
      for (const row of icon.rows) expect(row, name).toHaveLength(size);
      for (const row of icon.rows) for (const ch of row) {
        if (ch === '.') continue;
        const token = icon.palette[ch];
        expect(token, `${name}:${ch}`).toBeDefined();
        expect(PALETTE[token as keyof typeof PALETTE], `${name}:${ch}`).toBeDefined();
      }
    }
  });

  it('the two marks have the same silhouette, so the value of the bead carries the polarity', () => {
    const shape = (rows: string[]) => rows.map(r => r.replace(/[^.]/g, '#')).join('\n');
    expect(shape(HUD_ICONS.intentPositive.rows)).toBe(shape(HUD_ICONS.intentNegative.rows));
  });
});
