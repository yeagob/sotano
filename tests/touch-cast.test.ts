import { describe, expect, it } from 'vitest';
import { PALETTE } from '../src/content/palette';
import { HUD_ICONS } from '../src/content/hud-icons';
import { bombColourToken, bombGlyph, fireColourToken, PaintCache, paintKey } from '../src/input/touch';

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

  it('the bomb keeps gold and ember: the fire button\'s red does not reach it', () => {
    expect(bombColourToken('positive')).toBe('light.gold');
    expect(bombColourToken('negative')).toBe('light.ember');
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

  it('the polarity marks and the white seed are 10 × 10, and every colour they use is a palette token', () => {
    for (const name of ['seedLove', 'intentPositive', 'intentNegative'] as const) {
      const icon = HUD_ICONS[name] as { rows: string[]; palette: Record<string, string> };
      expect(icon.rows, name).toHaveLength(10);
      for (const row of icon.rows) expect(row, name).toHaveLength(10);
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
