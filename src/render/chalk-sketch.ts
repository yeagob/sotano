import { palCss, type PalToken } from '../content/palette';
import { unit } from './dressing-plan';

export type Dot = readonly [number, number];
export interface Stroke { readonly dots: readonly Dot[]; readonly width: number }

const LETTERS: Readonly<Record<string, string>> = {
  A: '00 26 40|12 32', B: '00 06 36 45 44 33 03|33 42 41 30 00', C: '45 36 16 05 01 10 30 41', D: '00 06 26 44 42 20 00',
  E: '46 06 00 40|03 33', F: '46 06 00|03 33', G: '45 36 16 05 01 10 30 41 43 23', H: '06 00|46 40|03 43', I: '00 06',
  J: '36 31 20 10 01', K: '06 00|46 03 40', L: '06 00 40', M: '00 06 23 46 40', N: '00 06 40 46', O: '10 01 05 16 36 45 41 30 10',
  P: '00 06 36 45 44 33 03', Q: '10 01 05 16 36 45 41 30 10|22 40', R: '00 06 36 45 44 33 03|23 40', S: '45 36 16 05 04 13 33 42 41 30 10 01',
  T: '06 46|26 20', U: '06 01 10 30 41 46', V: '06 20 46', W: '06 10 23 30 46', X: '00 46|06 40', Y: '06 23 46|23 20', Z: '06 46 00 40',
  0: '10 01 05 16 36 45 41 30 10', 1: '04 16 10', 2: '05 16 36 45 44 00 40', 3: '06 46 23 33 42 41 30 10 01', 4: '30 36 02 42',
  5: '46 06 03 33 42 41 30 10 01', 6: '36 16 05 01 10 30 41 42 33 03', 7: '06 46 10', 8: '13 04 05 16 36 45 44 33 13 02 01 10 30 41 42 33',
  9: '10 30 41 45 36 16 05 04 13 43', '°': '05 16 25 14 05', '.': '00 00', ',': '11 00', ':': '01 01|04 04', '-': '03 23', '!': '06 02|00 00', "'": '06 05',
};

const ACCENTS: Readonly<Record<string, readonly Dot[]>> = {
  '\u0301': [[-0.3, 6.9], [0.7, 8.1]],
  '\u0303': [[-1.3, 7], [-0.5, 7.7], [0.5, 7], [1.3, 7.7]],
};

interface Glyph { readonly lines: readonly (readonly Dot[])[]; readonly width: number }

function glyph(char: string): Glyph {
  const [base = '', ...marks] = char.normalize('NFD');
  const spec = LETTERS[base];
  if (!spec) return { lines: [], width: 1.6 };
  const lines = spec.split('|').map(s => s.split(' ').map((d): Dot => [Number(d[0]), Number(d[1])]));
  const width = Math.max(...lines.flat().map(d => d[0]));
  return { lines: [...lines, ...marks.flatMap(m => ACCENTS[m] ? [ACCENTS[m].map((d): Dot => [d[0] + width / 2, d[1]])] : [])], width };
}

const letters = (text: string) => [...text.toUpperCase().normalize('NFC')].map(glyph);
const GAP = 1.5;

export const drawable = (text: string): boolean => [...text.toUpperCase()].every(c => c === ' ' || glyph(c).lines.length > 0);
export const textWidth = (text: string, size: number): number => letters(text).reduce((n, g) => n + g.width + GAP, -GAP) * size / 6;

export class Sketch {
  readonly strokes: Stroke[] = [];
  smallest = Infinity;

  constructor(readonly w: number, readonly h: number) {}

  line(dots: readonly Dot[], width = 0.065): this {
    this.strokes.push({ dots, width });
    return this;
  }

  arc(x: number, y: number, rx: number, ry = rx, from = 0, to = Math.PI * 2, width?: number): this {
    const n = Math.max(6, Math.ceil(Math.abs(to - from) * 5));
    return this.line(Array.from({ length: n + 1 }, (_, i): Dot => { const a = from + (to - from) * i / n; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; }), width);
  }

  dashes(dots: readonly Dot[], dash = 0.16, gap = 0.12, width?: number): this {
    for (let i = 1; i < dots.length; i++) {
      const [ax, ay] = dots[i - 1]!, [bx, by] = dots[i]!, l = Math.hypot(bx - ax, by - ay);
      for (let s = 0; s < l; s += dash + gap) {
        const e = Math.min(l, s + dash);
        this.line([[ax + (bx - ax) * s / l, ay + (by - ay) * s / l], [ax + (bx - ax) * e / l, ay + (by - ay) * e / l]], width);
      }
    }
    return this;
  }

  arrow(dots: readonly Dot[], head = 0.2, width?: number): this {
    this.line(dots, width);
    const [ax, ay] = dots[dots.length - 2]!, [bx, by] = dots[dots.length - 1]!, a = Math.atan2(by - ay, bx - ax);
    return this.line([-2.5, 0, 2.5].map((d): Dot => d ? [bx + Math.cos(a + d) * head, by + Math.sin(a + d) * head] : [bx, by]), width);
  }

  hop(x0: number, y0: number, x1: number, y1: number, rise: number, head = 0.22, width = 0.08): this {
    const dots = Array.from({ length: 13 }, (_, i): Dot => { const t = i / 12; return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * rise]; });
    return this.arrow(dots, head, width);
  }

  text(text: string, x: number, y: number, size: number, max = this.w - 0.2, width?: number): this {
    const s = Math.min(size, size * max / textWidth(text, size)) / 6;
    this.smallest = Math.min(this.smallest, s * 6);
    let at = x - textWidth(text, s * 6) / 2;
    for (const g of letters(text)) {
      for (const l of g.lines) this.line(l.map((d): Dot => [at + d[0] * s, y + d[1] * s]), width ?? Math.max(0.042, s * 0.95));
      at += (g.width + GAP) * s;
    }
    return this;
  }

  cap(text: string, x: number, y: number, size: number, max = this.w - 0.5): this {
    const icon = Object.hasOwn(CAP_ICONS, text) ? CAP_ICONS[text] : undefined;
    if (icon) icon(this, x, y + size * 0.5, size * 0.62);
    const s = icon ? size : Math.min(size, size * max / textWidth(text, size)), w = icon ? size * 0.95 : Math.max(textWidth(text, s) + size * 0.9, size * 1.7) / 2, b = y - size * 0.4, t = y + size * 1.4, r = size * 0.3;
    if (!icon) this.text(text, x, y + (size - s) / 2, s, max);
    return this.line([[x - w + r, b], [x + w - r, b], [x + w, b + r], [x + w, t - r], [x + w - r, t], [x - w + r, t], [x - w, t - r], [x - w, b + r], [x - w + r, b]], 0.05)
      .line([[x - w + r, b - 0.07], [x + w - r, b - 0.07]], 0.05);
  }

  crack(x: number, y: number, r: number): this {
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + 0.3, b = a + (i % 2 ? 0.35 : -0.35), l = r * (0.75 + 0.25 * unit(i, 5));
      this.line([[x + Math.cos(a) * 0.06, y + Math.sin(a) * 0.06], [x + Math.cos(b) * l * 0.5, y + Math.sin(b) * l * 0.5], [x + Math.cos(a) * l, y + Math.sin(a) * l]]);
    }
    return this;
  }

  burst(x: number, y: number, rx: number, ry: number, ray: number): this {
    for (let i = 0; i < 14; i++) {
      const a = i * Math.PI / 7 + 0.1, l = ray * (0.7 + 0.5 * unit(i, 9));
      this.line([[x + Math.cos(a) * rx, y + Math.sin(a) * ry], [x + Math.cos(a) * (rx + l), y + Math.sin(a) * (ry + l)]]);
    }
    return this;
  }

  bolt(x: number, y: number, r: number): this {
    return this.line([[x + r * 0.3, y + r], [x - r * 0.45, y - r * 0.05], [x + r * 0.35, y + r * 0.1], [x - r * 0.25, y - r]], 0.075);
  }

  sun(x: number, y: number, r: number): this {
    this.arc(x, y, r * 0.5);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; this.line([[x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7], [x + Math.cos(a) * r, y + Math.sin(a) * r]]); }
    return this;
  }

  cube(x: number, y: number, s: number): this {
    const d = s * 0.35;
    return this.line([[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]])
      .line([[x, y + s], [x + d, y + s + d], [x + s + d, y + s + d], [x + s + d, y + d], [x + s, y]])
      .line([[x + s, y + s], [x + s + d, y + s + d]]);
  }

  key(x: number, y: number, r: number): this {
    return this.arc(x - r, y, r * 0.5, r * 0.5, 0, Math.PI * 2, 0.08).line([[x - r * 0.5, y], [x + r * 1.4, y]], 0.08)
      .line([[x + r * 0.8, y], [x + r * 0.8, y - r * 0.45]], 0.08).line([[x + r * 1.35, y], [x + r * 1.35, y - r * 0.55]], 0.08);
  }

  bomb(x: number, y: number, r: number): this {
    this.arc(x, y, r, r, 0, Math.PI * 2, 0.08).arc(x, y, r * 0.65, r * 0.65, 1.9, 2.9);
    this.line([[x + r * 0.7, y + r * 0.75], [x + r * 1.05, y + r * 1.25], [x + r * 1.45, y + r * 1.2]]);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4; this.line([[x + r * 1.6 + Math.cos(a) * r * 0.15, y + r * 1.2 + Math.sin(a) * r * 0.15], [x + r * 1.6 + Math.cos(a) * r * 0.4, y + r * 1.2 + Math.sin(a) * r * 0.4]]); }
    return this;
  }
}

const CAP_ICONS: Readonly<Record<string, (s: Sketch, x: number, y: number, r: number) => void>> = {
  '@cast': (s, x, y, r) => { s.arc(x, y, r * 0.9).arc(x, y, r * 0.35); },
  '@jump': (s, x, y, r) => { s.arrow([[x, y - r], [x, y + r]], r * 0.8); },
  '@bomb': (s, x, y, r) => { s.bomb(x - r * 0.2, y - r * 0.2, r * 0.62); },
};

export const CHALK_SCALE = 64;

export function paintSketch(g: CanvasRenderingContext2D, s: Sketch, ox: number, oy: number, seed: number, tone: PalToken = 'bone.paper') {
  const k = CHALK_SCALE, h = s.h * k;
  const trace = (stroke: Stroke, n: number, shake: number) => {
    g.beginPath();
    let first = true;
    for (let i = 0; i < stroke.dots.length; i++) {
      const [ax, ay] = stroke.dots[Math.max(0, i - 1)]!, [bx, by] = stroke.dots[i]!;
      const parts = i ? Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.18)) : 1;
      for (let j = 1; j <= parts; j++) {
        const t = j / parts, x = (ax + (bx - ax) * t + (unit(seed, n, i, j) - 0.5) * shake) * k, y = h - (ay + (by - ay) * t + (unit(seed, n, i, j + 50) - 0.5) * shake) * k;
        if (first) { g.moveTo(ox + x, oy + y); g.lineTo(ox + x + 0.1, oy + y); first = false; } else g.lineTo(ox + x, oy + y);
      }
    }
    g.stroke();
  };
  g.save();
  g.beginPath();
  g.rect(ox, oy, s.w * k, h);
  g.clip();
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = palCss('ink.line');
  g.globalAlpha = tone === 'bone.paper' ? 0.5 : 0.85;
  for (const [n, stroke] of s.strokes.entries()) { g.lineWidth = (stroke.width + (tone === 'bone.paper' ? 0.06 : 0.12)) * k; trace(stroke, n, 0.02); }
  g.strokeStyle = palCss(tone);
  g.globalAlpha = 1;
  for (const [n, stroke] of s.strokes.entries()) { g.lineWidth = stroke.width * k; trace(stroke, n, 0.02); }
  g.globalCompositeOperation = 'destination-out';
  const grain = k / 16;
  for (let y = 0; y < h; y += grain) for (let x = 0; x < s.w * k; x += grain) {
    const n = unit(seed, x / grain, y / grain);
    if (n > 0.45) continue;
    g.globalAlpha = n < 0.07 ? 0.55 : 0.18;
    g.fillRect(ox + x, oy + y, grain, grain);
  }
  g.restore();
}
