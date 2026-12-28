import { palCss, type PalToken } from '../content/palette';

type P = readonly [number, number];

const W = 176, H = 72, MID = W / 2;
const PANEL = { left: 26, right: 150, top: 14, bottom: 46 };
const BARK: readonly PalToken[] = ['mat.rootbark.dark', 'mat.rootbark.base', 'mat.rootbark.hi', 'bone.faded'];

const FRAME: readonly (readonly P[])[] = [
  [[MID, 47], [104, 49], [122, 45], [138, 46]],
  [[138, 46], [148, 46.5], [151, 42], [150, 34]],
  [[150, 34], [149, 27], [152, 14], [141, 13.5]],
  [[141, 13.5], [124, 12], [114, 16], [101, 13]],
  [[101, 13], [96, 11.5], [93, 8], [97, 6]],
];
const TENDRILS: readonly { path: readonly P[]; from: number }[] = [
  { path: [[149, 41], [158, 44], [165, 38], [161, 32]], from: 1.3 },
  { path: [[161, 32], [158, 28], [153, 32], [157, 35]], from: 0.8 },
  { path: [[147, 16], [154, 14], [160, 11], [158, 5]], from: 1.1 },
  { path: [[128, 46], [131, 52], [124, 56], [127, 64]], from: 1.1 },
  { path: [[126, 56], [122, 58], [121, 61], [117, 62]], from: 0.7 },
  { path: [[108, 47], [106, 52], [111, 54], [109, 59]], from: 0.9 },
];
const LEAVES: readonly P[] = [[157, 3], [98, 4]];

function at(p: readonly P[], t: number): P {
  const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [k.reduce((s, w, i) => s + w * p[i]![0], 0), k.reduce((s, w, i) => s + w * p[i]![1], 0)];
}

export function rootFrame(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  const dot = (x: number, y: number, token: PalToken) => {
    g.fillStyle = palCss(token);
    g.fillRect(x, y, 1, 1);
    g.fillRect(W - 1 - x, y, 1, 1);
  };
  g.fillStyle = palCss('mat.rootbark.outline');
  g.fillRect(PANEL.left, PANEL.top, PANEL.right - PANEL.left, PANEL.bottom - PANEL.top);
  const stroke = (path: readonly P[], from: number, to: number) => {
    for (let i = 0; i <= 160; i++) {
      const [cx, cy] = at(path, i / 160), r = from + (to - from) * i / 160;
      for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        if (dx * dx + dy * dy > r * r + 0.2) continue;
        const side = -dy / Math.max(r, 1);
        const light = side > 0.35 ? 2 : side < -0.35 ? 0 : 1;
        dot(x, y, BARK[light + (r > 1.2 && light === 2 && (x * 7 + y * 3) % 11 < 2 ? 1 : 0)]!);
      }
    }
  };
  for (const { path, from } of TENDRILS) stroke(path, from, 0.5);
  FRAME.forEach((path, i) => stroke(path, 2.4 - i * 0.36, 2.4 - (i + 1) * 0.36));
  for (const [x, y] of LEAVES) {
    for (const [dx, dy] of [[0, 1], [1, 0], [1, 1], [2, 0]] as const) dot(x + dx, y + dy, 'mat.leaf.base');
    dot(x + 2, y - 1, 'mat.leaf.hi');
  }
  return canvas;
}
