import math
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
SOURCE = (ROOT / 'src/content/palette.ts').read_text(encoding='utf-8')
TOKENS = {
    name: tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))
    for name, value in re.findall(r"'([\w.-]+)':\s*'#([0-9A-Fa-f]{6})'", SOURCE)
}
W, H, SCALE = 192, 108, 5
MAX_COLOURS = 12
KEPT = {
    'hall': ('mat.leaf.outline', 'mat.leaf.dark', 'mat.leaf.base'),
    'seal': ('cloth.hi', 'mat.crate.base'),
    'dig': ('copper.hi', 'mat.crate.base'),
}
HORIZON = 62
Y, X = np.mgrid[0:H, 0:W].astype(float)
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32
DITHER = np.tile(BAYER, (H // 4, W // 4))
ALL = np.ones((H, W), bool)


def ramp_of(prefix, steps='outline dark base hi'):
    return [f'{prefix}.{step}' for step in steps.split()]


def drawn(paint):
    image = Image.new('1', (W, H))
    paint(ImageDraw.Draw(image))
    return np.array(image)


def poly(*points):
    return drawn(lambda d: d.polygon(points, fill=1))


def rect(x0, y0, x1, y1):
    return (X >= x0) & (X <= x1) & (Y >= y0) & (Y <= y1)


def oval(cx, cy, rx, ry):
    return ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 <= 1


def line(points, width=1):
    return drawn(lambda d: d.line(points, fill=1, width=width))


def curve(points, start=1.0, end=1.0):
    pts = [points[0], *points, points[-1]]
    mask = np.zeros((H, W), bool)
    spans = len(points) - 1
    for i in range(spans):
        a, b, c, d = (np.array(p, float) for p in pts[i:i + 4])
        steps = int(np.hypot(*(c - b)) * 2) + 2
        for s in range(steps + 1):
            t = s / steps
            p = 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
            r = (start + (end - start) * (i + t) / spans) / 2
            if r <= 0.6:
                x, y = int(round(p[0])), int(round(p[1]))
                if 0 <= x < W and 0 <= y < H:
                    mask[y, x] = True
            else:
                mask |= (X - p[0]) ** 2 + (Y - p[1]) ** 2 <= r * r
    return mask


def shift(mask, dx, dy):
    out = np.zeros_like(mask)
    out[max(dy, 0):H + min(dy, 0), max(dx, 0):W + min(dx, 0)] = \
        mask[max(-dy, 0):H + min(-dy, 0), max(-dx, 0):W + min(-dx, 0)]
    return out


def rim(mask, dx, dy):
    return mask & ~shift(mask, dx, dy)


def around(mask):
    return (shift(mask, 1, 0) | shift(mask, -1, 0) | shift(mask, 0, 1) | shift(mask, 0, -1)) & ~mask


def noise(seed, sx, sy):
    grid = np.random.default_rng(seed).random((int(H / sy) + 3, int(W / sx) + 3))
    gx, gy = X / sx, Y / sy
    ix, iy = gx.astype(int), gy.astype(int)
    fx, fy = gx - ix, gy - iy
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    top = grid[iy, ix] * (1 - fx) + grid[iy, ix + 1] * fx
    low = grid[iy + 1, ix] * (1 - fx) + grid[iy + 1, ix + 1] * fx
    return top * (1 - fy) + low * fy


def far(cx, cy, rx=1.0, ry=1.0):
    return np.hypot((X - cx) / rx, (Y - cy) / ry)


def turned(cx, cy, degrees):
    a = math.radians(degrees)
    dx, dy = X - cx, Y - cy
    return dx * math.cos(a) + dy * math.sin(a), -dx * math.sin(a) + dy * math.cos(a)


class Canvas:
    def __init__(self):
        self.rgb = np.zeros((H, W, 3), np.uint8)

    def fill(self, mask, token):
        self.rgb[mask] = TOKENS[token]

    def shade(self, mask, field, tokens, dither=1.0):
        steps = np.floor(np.clip(field, 0, 1) * len(tokens) + (DITHER - 0.5) * dither)
        steps = np.clip(steps, 0, len(tokens) - 1).astype(int)
        self.rgb[mask] = np.array([TOKENS[t] for t in tokens], np.uint8)[steps][mask]

    def dots(self, points, token):
        for x, y in points:
            self.rgb[int(y), int(x)] = TOKENS[token]

    def limit(self, most, kept_tokens):
        colours, index, counts = np.unique(self.rgb.reshape(-1, 3), axis=0, return_inverse=True, return_counts=True)
        index, counts = index.reshape(-1), counts.astype(float)
        weights = np.array([2, 4, 3])
        gaps = ((colours[:, None].astype(float) - colours[None]) ** 2 * weights).sum(2)
        target = np.arange(len(colours))
        safe = {TOKENS[t] for t in TOKENS if t.startswith('light.')} | {TOKENS[t] for t in kept_tokens}
        guard = np.array([1e6 if tuple(int(v) for v in colour) in safe else 1 for colour in colours])
        gaps[:, guard > 1] = np.inf
        np.fill_diagonal(gaps, np.inf)
        for _ in range(max(0, len(colours) - most)):
            cost = gaps * (counts * guard)[:, None]
            lost, kept = np.unravel_index(np.argmin(cost), cost.shape)
            target[target == lost] = kept
            counts[kept] += counts[lost]
            gaps[lost, :] = gaps[:, lost] = np.inf
        self.rgb = colours[target[index]].reshape(H, W, 3)

    def save(self, path):
        image = Image.fromarray(self.rgb).resize((W * SCALE, H * SCALE), Image.NEAREST)
        image.save(path, 'WEBP', lossless=True, quality=100, method=6)


def stars(canvas, seed, count, bottom, token, free=ALL):
    rng = np.random.default_rng(seed)
    points = [(rng.integers(3, W - 3), rng.integers(3, bottom)) for _ in range(count)]
    canvas.dots([p for p in points if free[p[1], p[0]]], token)


def chair(canvas, x, base, size, dark, body, light):
    w, back, leg = round(11 * size), round(16 * size), round(10 * size)
    seat = base - leg
    for lx in (x, x + w):
        canvas.fill(rect(lx, seat - back, lx + 1, base), body)
        canvas.fill(rect(lx, seat - back, lx, base), light)
    canvas.fill(rect(x + 3, seat, x + 3, base - 3), dark)
    canvas.fill(rect(x + w - 2, seat, x + w - 2, base - 3), dark)
    for part in (0, 5):
        top = seat - back + 2 + round(part * size)
        canvas.fill(rect(x, top, x + w + 1, top + 2), body)
        canvas.fill(rect(x, top, x + w + 1, top), light)
    canvas.fill(rect(x - 1, seat - 1, x + w + 2, seat + 1), body)
    canvas.fill(rect(x - 1, seat - 1, x + w + 2, seat - 1), light)
    canvas.fill(rect(x, seat + 2, x + w + 1, seat + 2), dark)


def hall(c):
    ground = 58 + 2 * np.sin(X / 17) - 3 * np.exp(-((X - 96) / 26) ** 2)
    c.shade(ALL, Y / 70 + 0.1 * noise(1, 30, 9), ['ink.void', 'cold.deep', 'cloth.base'])
    stars(c, 4, 46, 50, 'light.core')
    hills = Y > 50 + 4 * np.sin(X / 23 + 1)
    c.fill(hills, 'ink.void')
    bark = ['mat.dirt.outline', 'mat.dirt.outline', 'mat.dirt.dark']
    trunk = curve([(96, 62), (95, 48), (96, 34), (94, 22)], 17, 8)
    trunk |= poly((76, 60), (87, 52), (90, 44), (102, 44), (106, 53), (118, 60))
    for limb in ([(95, 44), (78, 37), (58, 34)], [(97, 42), (114, 35), (136, 33)], [(95, 34), (84, 22), (72, 14)], [(96, 34), (108, 22), (122, 14)]):
        trunk |= curve(limb, 7, 3)
    leaves = [(46, 36, 19, 9), (146, 35, 20, 9), (66, 28, 24, 12), (126, 27, 25, 12), (96, 25, 23, 11), (76, 16, 25, 11), (117, 15, 25, 11), (96, 10, 25, 8)]
    crown = np.zeros((H, W), bool)
    for cx, cy, rx, ry in leaves:
        wobble = 1 + 0.35 * (noise(int(cx), 5, 4) - 0.5)
        blob = far(cx, cy, rx, ry) < wobble
        crown |= blob
        tone = 0.42 - 0.34 * (X - cx) / rx - 0.42 * (Y - cy) / ry + 0.45 * (noise(int(cx) + 9, 3, 2) - 0.5)
        c.shade(blob, tone, ['mat.leaf.outline', 'mat.leaf.outline', 'mat.leaf.dark', 'mat.leaf.dark', 'mat.leaf.base'], 0.7)
    show = trunk & (~crown | (Y > 35) | (noise(5, 5, 5) > 0.6))
    c.shade(show, 0.6 - (X - 96) / 24 + 0.5 * (noise(8, 2, 14) - 0.5), bark, 0.6)
    soil = Y > ground
    glow = far(96, 85, 74, 32)
    c.shade(soil, 1 - glow + 0.25 * (noise(3, 6, 4) - 0.5), ['ink.void', 'mat.dirt.outline', 'mat.dirt.dark'])
    c.fill(rim(soil, 0, 1), 'mat.leaf.dark')
    roots = np.zeros((H, W), bool)
    for side in (-1, 1):
        for path, w in (
            ([(5, 58), (17, 68), (22, 82), (13, 96), (-3, 99)], 7),
            ([(13, 58), (34, 66), (42, 82), (31, 100), (24, 107)], 6),
            ([(17, 59), (46, 63), (64, 76), (78, 79), (92, 90)], 5),
            ([(3, 58), (8, 68), (12, 75), (9, 78)], 4),
            ([(42, 80), (52, 90), (68, 97)], 3),
            ([(22, 84), (30, 90), (33, 97)], 2),
        ):
            roots |= curve([(96 + side * x, y) for x, y in path], w, 1)
    c.fill(around(roots) & soil, 'mat.dirt.outline')
    lit = 1.22 - far(96, 85, 62, 42)
    c.shade(roots & soil, lit, ['mat.dirt.dark', 'mat.dirt.dark', 'mat.bough.base', 'light.ember', 'light.gold'], 0.8)
    seed = oval(96, 87, 6, 8) | poly((93, 81), (96, 75), (99, 81))
    halo = (far(96, 86, 11, 12) < 1) & ~roots & ((X + Y) % 2 == 0)
    c.fill(halo, 'light.ember')
    c.fill(seed, 'light.gold')
    c.fill(oval(95, 86, 4, 6), 'light.hot')
    c.fill(oval(95, 85, 2, 3.4), 'light.core')
    c.fill(line([(97, 76), (100, 72), (103, 72)], 1), 'light.core')


def gift(c):
    mist = ['rock.f2.dark', 'rock.f2.base', 'rock.f2.hi', 'cold.dim', 'cold.rim', 'cold.body']
    c.shade(ALL, 1 - far(96, 46, 120, 74) + 0.35 * (noise(2, 44, 6) - 0.5), mist)
    floor = Y > HORIZON + 4
    c.shade(floor, 0.86 - (Y - HORIZON) / 110 - np.abs(X - 96) / 230 + 0.25 * (noise(6, 40, 3) - 0.5), mist)
    beam = poly((82, 69), (110, 69), (134, 107), (58, 107))
    c.shade(beam, 1.1 - (Y - 69) / 48, ['rock.f2.hi', 'cold.dim', 'cold.rim', 'cold.body', 'cold.white'])
    c.fill(rect(77, 13, 115, 69), 'rock.f2.dark')
    c.fill(rect(77, 13, 115, 14) | rect(77, 13, 78, 69), 'cold.rim')
    c.shade(rect(82, 18, 110, 69), 1.0 - far(96, 46, 30, 48), ['cold.body', 'cold.white', 'light.core'])
    leaf = poly((111, 18), (143, 11), (143, 77), (111, 69))
    c.fill(leaf, 'rock.f2.base')
    c.fill(rim(leaf, -1, 0) | rim(leaf, 0, 1), 'cold.dim')
    for a, b in ((0, 0.44), (0.54, 0.95)):
        panel = poly((117, 22 + a * 45), (137, 18 + a * 54), (137, 18 + b * 54), (117, 22 + b * 45))
        c.fill(panel, 'rock.f2.dark')
        c.fill(rim(panel, 0, -1), 'cold.dim')
    c.fill(rect(138, 45, 140, 47), 'light.gold')
    c.fill(line([(111, 18), (111, 69)]), 'rock.f2.outline')
    for i, x in enumerate((14, 45, 76, 107, 138, 169)):
        size = 0.68 if i == 3 else 1
        base = 100 if i != 3 else 99
        reach = poly((x, base), (x + 12, base), (x + 13 + (x - 90) * 0.12, base + 5), (x + 1 + (x - 90) * 0.12, base + 5))
        c.fill(reach, 'rock.f2.dark')
        chair(c, x if i != 3 else x + 2, base, size, 'rock.f2.outline', 'rock.f2.outline', 'rock.f2.base')
    wisps = (noise(9, 36, 3) > 0.7) & (Y > 60) & (Y < 82) & (DITHER > 0.5) & (np.abs(X - 96) > 34)
    c.fill(wisps, 'cold.rim')


def spring(c):
    sky = ['mat.ashlar.outline', 'mat.ashlar.dark', 'mat.ashlar.base', 'mat.ashlar.hi', 'el.water.foam']
    c.shade(ALL, 0.95 - far(98, 44, 130, 72) + 0.4 * (noise(12, 40, 7) - 0.5), sky[:4])
    roof = poly((18, 108), (96, 66), (174, 108))
    ridge = poly((10, 107), (96, 61), (182, 107), (174, 108), (96, 67), (18, 108))
    c.fill(roof, 'mat.wetbrick.outline')
    for row, y in enumerate(range(68, 112, 6)):
        for x in range(-6 + (row % 2) * 6, W + 8, 12):
            tile = roof & (oval(x + 5.5, y + 1, 6, 6)) & (Y >= y + 1)
            c.fill(tile, 'mat.wetbrick.base' if (x * 7 + row * 5) % 4 else 'mat.wetbrick.dark')
            c.fill(rim(tile, 0, -1), 'mat.wetbrick.outline')
    c.fill(ridge, 'mat.rootbark.dark')
    c.fill(rim(ridge, 0, 1), 'mat.bough.base')
    window = oval(96, 86, 9, 9)
    c.fill(oval(96, 86, 11, 11), 'mat.rootbark.dark')
    c.fill(window, 'light.ember')
    c.shade(window, 1 - far(94, 84, 10, 10), ['light.dusk', 'light.ember', 'light.hot'])
    c.fill((rect(96, 76, 96, 95) | rect(86, 86, 105, 86)) & oval(96, 86, 9, 9), 'mat.rootbark.dark')
    dark, body, hi = 'mat.obsidian.dark', 'brass.dark', 'brass.hi'
    pole = curve([(96, 64), (96, 55), (91, 48), (99, 42), (104, 35)], 3.4, 2.6)
    u, v = turned(104, 27, 17)
    shaft = (np.abs(v - 9) <= 1) & (np.abs(u) < 33)
    tip = (u > 25) & (u < 40) & (np.abs(v - 9) < (40 - u) * 0.6)
    tail = (u < -23) & (u > -37) & (np.abs(v - 9) < 6) & (u + 37 > 4 - np.abs(v - 9) * 0.6)
    cock = ((u / 13) ** 2 + ((v - 1) / 8) ** 2 < 1) & (v > -3)
    cock |= (u > 4) & (u < 11) & (v < 2) & (v > -13)
    cock |= ((u - 8) / 5) ** 2 + ((v + 12) / 4.6) ** 2 < 1
    cock |= (u > 12) & (u < 18) & (np.abs(v + 11) < (18 - u) * 0.5)
    plumes = np.zeros((H, W), bool)
    for radius, reach in ((9, 0.2), (13, 0.0), (17, -0.2)):
        ring = np.hypot(u + 9 + radius * 0.35, v - 3 + radius * 0.2)
        angle = np.arctan2(v - 3 + radius * 0.2, u + 9 + radius * 0.35)
        plumes |= (np.abs(ring - radius * 0.72) < 1.7) & ((angle < reach) | (angle > 2.6)) & (angle < 2.9 + reach)
    cock |= plumes
    comb = (((u - 5) / 1.8) ** 2 + ((v + 17) / 2.4) ** 2 < 1) | (((u - 9) / 1.8) ** 2 + ((v + 17.5) / 2.6) ** 2 < 1)
    wattle = ((u - 12) / 1.7) ** 2 + ((v + 6.5) / 2.6) ** 2 < 1
    comb |= wattle | (((u - 1.5) / 1.6) ** 2 + ((v + 15.5) / 2) ** 2 < 1)
    legs = (np.abs(np.abs(u - 1) - 2.5) < 0.8) & (v > 6) & (v < 9)
    whole = pole | shaft | tip | tail | cock | comb | legs
    c.fill(around(whole), dark)
    c.fill(whole, body)
    c.shade(cock | tail | tip, 0.75 - (v + 4) / 22, [dark, body, 'brass.base', hi], 0.6)
    c.fill(rim(pole | shaft, 1, 0) & ~cock, 'brass.base')
    c.fill(comb, 'light.dusk')
    c.fill(((u - 9) ** 2 + (v + 12) ** 2) < 1.6, dark)
    gusts = [
        ([(3, 22), (26, 17), (46, 22), (57, 18), (55, 11), (48, 13)], 1),
        ([(2, 52), (22, 57), (44, 52), (63, 56), (72, 50), (66, 45)], 1),
        ([(189, 12), (170, 17), (153, 12), (143, 17), (147, 23), (153, 20)], 1),
        ([(189, 60), (168, 54), (150, 58), (133, 53), (133, 46), (140, 47)], 1),
        ([(68, 2), (72, 8), (68, 14), (76, 19)], 1),
        ([(8, 74), (24, 72), (36, 77), (44, 72), (40, 67)], 1),
        ([(186, 80), (166, 76), (154, 80), (149, 74), (154, 71)], 1),
        ([(134, 2), (128, 7), (133, 12)], 1),
    ]
    for path, w in gusts:
        stroke = curve(path, 2.2, w) & ~whole
        c.fill(shift(stroke, 1, 2) & ~whole & ~roof & ~ridge, 'mat.ashlar.dark')
        c.fill(stroke, 'el.water.foam')
    for x, y in ((30, 34), (60, 36), (160, 34), (147, 68), (42, 63), (176, 44), (20, 10), (114, 6)):
        c.fill(line([(x, y), (x + 3, y - 2)], 2), 'mat.bough.base')


def crates(c):
    c.shade(ALL, Y / 82 + 0.28 * (noise(15, 34, 9) - 0.5), ['mat.wetbrick.outline', 'mat.wetbrick.dark', 'mat.wetbrick.base', 'mat.wetbrick.hi'])
    for x, y, w in ((0, 38, 25), (24, 47, 18), (42, 41, 20), (118, 44, 19), (137, 36, 26), (163, 46, 30)):
        roof = poly((x - 1, y + 5), (x + w / 2, y - 7), (x + w, y + 5))
        c.fill(rect(x, y + 5, x + w - 1, HORIZON + 4) | roof, 'mat.wetbrick.outline')
    c.fill(rect(148, 48, 151, 53), 'light.ember')
    c.shade(Y > HORIZON + 4, (Y - 60) / 90 + 0.25 * (noise(17, 20, 3) - 0.5), ['mat.wetbrick.dark', 'mat.wetbrick.outline', 'mat.wetbrick.outline'])
    wood = ['mat.crate.outline', 'mat.crate.dark', 'mat.crate.base', 'mat.crate.hi']
    for x in (42, 122):
        c.fill(rect(x, 40, x + 3, 93), 'iron.dark')
        c.fill(rect(x, 40, x, 93), 'iron.hi')
        c.fill(rect(x - 4, 90, x + 7, 93), 'iron.dark')
    for y in (42, 50):
        c.shade(rect(34, y, 134, y + 5), 0.62 + 0.8 * (noise(20 + y, 15, 1.5) - 0.5), wood[1:], 0.5)
        c.fill(rect(34, y, 134, y), wood[3])
        c.fill(rect(34, y + 6, 134, y + 6), wood[0])
    c.shade(poly((30, 74), (36, 66), (132, 66), (138, 74)), 0.7 + 0.7 * (noise(33, 16, 1.5) - 0.5), wood[1:], 0.5)
    c.fill(rect(36, 69, 132, 69), wood[1])
    c.fill(rect(30, 75, 138, 78), wood[1])
    c.fill(rect(30, 79, 138, 79), wood[0])
    pool = far(104, 98, 72, 9) + 0.25 * (noise(24, 16, 3) - 0.5) < 1
    c.fill(pool, 'el.water.body')
    c.shade(pool, 1 - far(104, 96, 62, 8), ['el.water.body', 'mat.wetbrick.base', 'mat.wetbrick.hi'])
    c.fill(rim(pool, 0, 1), 'el.water.foam')
    for x, y, r in ((62, 98, 8), (118, 101, 10), (150, 97, 7), (90, 104, 5)):
        c.fill(oval(x, y, r, r / 3.4) & ~oval(x, y, r - 1.2, r / 3.4 - 1) & pool, 'el.water.foam')
    fallen = np.random.default_rng(8)
    for _ in range(95):
        x, y, n = fallen.integers(0, W + 40), fallen.integers(-6, 92), fallen.integers(5, 10)
        c.fill(line([(x, y), (x - n * 0.55, y + n)]), 'mat.wetbrick.hi' if n < 7 else 'cold.rim')
    ux, uy = 93, 95
    u, v = turned(ux, uy, -73)
    canopy = (u > 5) & (u < 48) & (np.abs(v) < np.where(u < 40, 2 + (u - 5) * 0.17, 8 - (u - 40) * 0.65))
    tip = (u >= 0) & (u <= 6) & (np.abs(v) < 1.1)
    stem = (u > 46) & (u < 64) & (np.abs(v) < 1.5)
    hook = (np.abs(np.hypot(u - 64, v + 5) - 5) < 1.6) & (u >= 64)
    hook |= (np.abs(v + 10) < 1.6) & (u > 60) & (u <= 64)
    whole = canopy | tip | stem | hook
    c.fill(around(whole) | around(around(whole) | whole), 'mat.wetbrick.outline')
    c.shade(canopy, 0.5 - v / 13 - 0.32 * (np.mod(v + u * 0.07, 5) < 1.4), ['copper.dark', 'copper.base', 'copper.hi'], 0.5)
    c.fill(canopy & (np.abs(u - 31 - v * 0.4) < 1.6), 'copper.dark')
    c.fill(rim(canopy, 1, 0) & (u > 12), 'copper.hi')
    c.fill(tip | stem, 'iron.hi')
    c.fill(hook, 'light.ember')
    c.fill(line([(94, 97), (99, 102)], 3) & pool, 'copper.dark')


def seal(c):
    c.shade(ALL, (Y + X * 0.18) / 128 + 0.22 * (noise(41, 40, 8) - 0.5), ['mat.darkbrick.outline', 'mat.darkbrick.dark', 'mat.darkbrick.base', 'mat.darkbrick.hi'])
    c.fill(Y > 74 + 9 * np.sin(X / 15) * np.sin(X / 37 + 2), 'mat.darkbrick.dark')
    edge = 104 - X * 0.33
    slope = Y > edge
    c.shade(slope, 0.95 - (Y - edge) / 44 + 0.4 * (noise(43, 9, 4) - 0.5), ['mat.obsidian.dark', 'mat.darkbrick.outline', 'mat.darkbrick.dark', 'mat.slate.dark'])
    c.fill(slope & (Y - edge < 1.6), 'mat.slate.hi')
    for x, r in ((22, 3), (44, 2), (143, 3), (168, 4), (182, 2)):
        y = 104 - x * 0.33
        c.fill(oval(x, y, r * 1.5, r), 'mat.slate.dark')
        c.fill(rim(oval(x, y, r * 1.5, r), 1, 1), 'mat.slate.hi')
    cx, cy = 93, 47
    turn = np.arctan2(Y - cy, X - cx)
    shape = far(cx, cy, 31, 23) < 1 + 0.05 * np.sin(turn * 5 + 1) + 0.03 * np.sin(turn * 8)
    centres = [(-19, -13), (2, -18), (20, -11), (-25, 4), (-4, 1), (27, 6), (-15, 17), (3, 20), (18, 16), (13, 3)]
    tones = np.array([0.95, 0.86, 0.6, 0.74, 0.7, 0.28, 0.36, 0.24, 0.12, 0.5])
    nearest = np.argmin([(X - cx - a) ** 2 + (Y - cy - b) ** 2 - (150 if i == 4 else 0) for i, (a, b) in enumerate(centres)], axis=0)
    tone = tones[nearest] + 0.12 * (noise(45, 4, 3) - 0.5)
    for hip, knee, foot, tone_leg in (((83, 65), (77, 71), (78, 78), 'mat.slate.dark'), ((104, 65), (113, 63), (112, 67), 'mat.slate.base')):
        leg = line([hip, knee, foot], 5)
        boot = oval(foot[0] + 2, foot[1], 6, 2.8) & (Y <= foot[1] + 1)
        c.fill(around(leg | boot), 'mat.obsidian.dark')
        c.fill(leg, tone_leg)
        c.fill(boot, 'mat.crate.base')
    c.fill(around(shape), 'mat.obsidian.dark')
    c.shade(shape, tone, ['mat.slate.outline', 'mat.slate.dark', 'mat.slate.base', 'mat.slate.hi', 'limestone.base'], 0.5)
    for x in (82, 97):
        c.fill(rect(x, 44, x + 4, 47), 'mat.obsidian.dark')
        c.fill(rect(x - 1, 42, x + 5, 43), 'mat.slate.dark')
        c.fill(rect(x + 3, 44, x + 4, 45), 'limestone.base')
    c.fill(line([(87, 55), (90, 53), (95, 53), (98, 55)]), 'mat.obsidian.dark')
    c.fill(rect(106, 41, 107, 44) | rect(105, 43, 108, 44), 'cold.body')
    body = poly((84, 25), (86, 14), (93, 14), (95, 25))
    legs = line([(91, 24), (99, 24), (100, 31)], 3)
    head = oval(89.5, 9, 4.2, 4.4)
    arm = line([(91, 18), (99, 17)], 2)
    c.fill(around(body | legs | head | arm), 'mat.obsidian.dark')
    c.fill(body | arm, 'cloth.hi')
    c.fill(legs, 'cloth.cuff')
    c.fill(head, 'bone.dim')
    c.fill(line([(98, 19), (112, 6)]), 'mat.crate.hi')
    c.fill(line([(112, 6), (112, 11)]), 'mat.crate.hi')
    c.fill((far(112, 15) < 8) & ((X + Y) % 2 == 0) & ~shape, 'light.dusk')
    c.fill(rect(109, 12, 115, 18), 'light.ember')
    c.fill(rect(111, 13, 113, 17), 'light.core')


def bridge(c):
    top = 38
    c.shade(Y < top, Y / 42 + 0.3 * (noise(51, 40, 6) - 0.5), ['living.dark', 'living.base', 'living.hi'])
    trees = Y > 27 - 7 * noise(52, 9, 90) - 5 * noise(53, 30, 90) + 4
    c.fill(trees & (Y < top), 'mat.leaf.outline')
    c.fill(trees & (Y < top) & (noise(55, 4, 3) > 0.62), 'living.dark')
    water = Y >= top
    c.shade(water, 1.05 - (Y - top) / 74 - np.abs(X - 96) / 210 + 0.16 * (noise(54, 40, 3) - 0.5), ['mat.leaf.outline', 'living.dark', 'mat.leaf.dark', 'mat.leaf.base'])
    c.fill(rect(0, top, W, top + 1), 'living.glow')
    c.fill((Y >= top + 2) & (Y <= top + 5) & (noise(56, 18, 1.4) > 0.55), 'living.hi')
    for x in (60, 104, 128):
        ray = poly((x, top + 5), (x + 9, top + 5), (x - 14, 104), (x - 32, 104))
        c.fill(ray & ((X + 2 * Y) % 4 == 0) & (Y < 96), 'living.base')
    mud = Y > 99 + 4 * np.sin(X / 21) - 5 * np.exp(-((X - 96) / 30) ** 2)
    parts = [poly((82, 80), (112, 80), (115, 107), (79, 107))]
    fingers = [oval(80 + i * 11, 61 + abs(i - 1.3) * 1.6, 6.6, 7) | (rect(74 + i * 11, 61 + i * 0.5, 85 + i * 11, 79 - i)) for i in range(4)]
    palm = rect(74, 73, 118, 83) | oval(96, 82, 22, 8)
    thumb = curve([(73, 80), (80, 76), (91, 77), (100, 78)], 12, 10)
    whole = parts[0] | palm | thumb
    for finger in fingers:
        whole |= finger
    c.fill(around(whole) | around(whole | around(whole)), 'mat.leaf.outline')
    stone = ['mat.rubble.outline', 'mat.rubble.dark', 'mat.rubble.base', 'mat.rubble.hi', 'living.glow']
    rough = 0.3 * (noise(57, 4, 3) - 0.5)
    c.shade(parts[0] | palm, 0.5 - (X - 96) / 60 - (Y - 86) / 40 + rough, stone[:3], 0.7)
    for i, finger in enumerate(fingers):
        c.fill(around(finger) & whole, stone[0])
        c.shade(finger, 0.88 - (Y - 55) / 28 - (X - 80 - i * 11) / 26 + rough, stone, 0.7)
    c.fill(around(thumb) & whole, stone[0])
    c.shade(thumb, 0.78 - (Y - 72) / 18 + rough, stone[:4], 0.7)
    nail = oval(99, 77, 3.4, 2.6)
    c.fill(nail, stone[3])
    c.fill(rim(nail, 0, -1), stone[1])
    c.fill(mud, 'mat.rubble.outline')
    c.fill(rim(mud, 0, 1), 'mat.rubble.dark')
    for x, h in ((62, 9), (67, 5), (127, 8), (122, 5)):
        c.fill(curve([(x, 98), (x + 2, 98 - h / 2), (x - 1, 98 - h)], 2, 1), 'mat.leaf.hi')
    swimmers = [(48, 64, 1, 1.25, 'living.glow'), (31, 81, 1, 0.9, 'living.hi'), (146, 58, -1, 1.1, 'living.glow'), (158, 79, -1, 1.35, 'living.hi'), (131, 90, -1, 0.85, 'living.hi'), (97, 49, 1, 0.95, 'light.gold'), (54, 91, 1, 0.8, 'living.hi')]
    for x, y, d, s, token in swimmers:
        fish = oval(x, y, 8 * s, 4 * s) | poly((x - d * 6 * s, y), (x - d * 13 * s, y - 4.5 * s), (x - d * 11 * s, y), (x - d * 13 * s, y + 4.5 * s))
        fish |= poly((x - 3 * s, y - 3 * s), (x + 2 * s, y - 3 * s), (x - d * 3 * s, y - 6.5 * s))
        c.fill(around(fish), 'mat.leaf.outline')
        c.fill(fish, token)
        c.fill(fish & (Y > y + 1.3 * s), 'light.ember' if token == 'light.gold' else 'living.base')
        c.fill(rect(x + d * 4 * s - 0.5, y - 1.5, x + d * 4 * s + 0.6, y - 0.4), 'mat.leaf.outline')
        c.fill(line([(x + d * s, y - 2), (x, y), (x + d * s, y + 2)]), 'living.base' if token != 'light.gold' else 'light.ember')
    for x, h, lean in ((5, 32, 2), (12, 45, -2), (19, 36, 3), (27, 26, 2), (163, 28, -2), (172, 40, 3), (180, 34, -3), (187, 46, 1)):
        base = top + 15
        c.fill(curve([(x, base), (x, base - h / 2), (x + lean, base - h)], 2, 1), 'mat.leaf.hi')
        c.fill(curve([(x, base), (x + 4, base - h / 3), (x + 8, base - h / 1.8)], 2, 1), 'mat.leaf.base')
        c.fill(oval(x + lean, base - h + 3, 2.2, 5), 'mat.crate.base')
        c.fill(rect(x + lean - 1, base - h, x + lean - 1, base - h + 5), 'mat.crate.hi')


def pit(c):
    c.shade(ALL, Y / 100 + 0.22 * (noise(61, 40, 8) - 0.5), ['ui.night', 'cold.deep', 'cloth.base', 'cold.dim'])
    stars(c, 14, 40, 60, 'cold.rim')
    c.fill(Y > 80 + 6 * np.sin(X / 13) * np.sin(X / 29 + 1), 'cold.deep')
    c.fill(Y > 96 + 2 * np.sin(X / 11), 'ui.night')
    stone = ['rock.f3.outline', 'rock.f3.dark', 'rock.f3.base', 'rock.f3.hi']

    def wall(x0, y0, x1, y1, tone, teeth):
        body = rect(x0, y0, x1, y1)
        for x in range(x0, x1, teeth * 2):
            body |= rect(x, y0 - 4, min(x + teeth - 1, x1), y0)
        c.fill(around(body), stone[0])
        course = ((Y - y0) // 5).astype(int)
        block = ((X + course * 5) // 10 * 3 + course * 7) % 5
        c.shade(body, tone - (X - x0) / (x1 - x0) * 0.62 + block * 0.035, stone, 0.45)
        joint = body & (((Y - y0) % 5 == 4) | ((X + course * 5) % 10 == 9)) & (Y > y0)
        c.fill(joint, stone[1])
        c.fill(rim(body, 0, 1), 'cold.dim')

    wall(44, 84, 66, 107, 0.72, 4)
    wall(126, 78, 148, 107, 0.6, 4)
    wall(56, 62, 78, 107, 0.86, 4)
    wall(114, 54, 136, 107, 0.7, 4)
    wall(70, 21, 122, 107, 0.98, 5)
    wall(66, 27, 78, 66, 0.95, 3)
    wall(114, 22, 126, 60, 0.75, 3)
    wall(84, 13, 108, 30, 0.9, 4)
    for x, y in ((72, 23), (120, 18)):
        cap = poly((x - 9, y), (x, y - 15), (x + 9, y))
        c.fill(around(cap), stone[0])
        c.shade(cap, 0.7 - (X - x) / 18, ['mat.darkbrick.outline', 'mat.darkbrick.dark', 'mat.darkbrick.base'], 0.5)
    for x, y in ((72, 42), (120, 37), (64, 74), (128, 66), (54, 93), (138, 89), (86, 90), (106, 82)):
        c.fill(rect(x, y, x + 1, y + 6), stone[0])
    arch = rect(85, 46, 107, 69) | oval(96, 46, 11.4, 10.4)
    c.fill(arch, stone[0])
    room = rect(88, 46, 104, 66) | oval(96, 46, 8.4, 7.6)
    c.shade(room, 1.1 - far(96, 48, 15, 28), ['light.ember', 'light.gold', 'light.hot'], 0.8)
    c.fill(room & (Y > 63), 'mat.crate.dark')
    ink = 'mat.crate.outline'
    c.fill(rect(91, 44, 92, 64) | rect(99, 55, 100, 64) | rect(91, 54, 101, 55) | rect(92, 60, 99, 60), ink)
    c.fill(rect(84, 69, 108, 71), 'rock.f3.hi')
    for x in range(12, 190, 9):
        c.fill(curve([(x, 107), (x + 1, 102), (x + 3, 99)], 2, 1), 'cloth.base')


def mend(c):
    c.shade(Y <= HORIZON, Y / HORIZON + 0.18 * (noise(71, 46, 5) - 0.5), ['mat.obsidian.base', 'mat.darkbrick.dark', 'mat.darkbrick.base', 'captive.ember', 'el.lava.molten', 'el.lava.hot'])
    sun = oval(96, HORIZON - 3, 17, 17) & (Y <= HORIZON)
    c.fill(sun, 'el.lava.hot')
    c.fill(oval(96, HORIZON - 2, 13, 13) & (Y <= HORIZON), 'el.lava.vein')
    for y in (HORIZON - 10, HORIZON - 5):
        c.fill(sun & rect(0, y, W, y), 'el.lava.hot')
    ground = Y > HORIZON
    bend = 5 * np.sin((Y - HORIZON) / 9)
    half = 9 + (Y - HORIZON) * 0.78
    river = ground & (np.abs(X - 96 - bend * 0.8) < half)
    wave = noise(73, 13, 1.5) - 0.5
    c.shade(river, 0.86 - np.abs(X - 96 - bend * 0.8) / half * 0.6 - (Y - HORIZON) / 130 + 0.5 * wave, ['el.fire.deep', 'el.fire.deep', 'sky.dawnLow', 'sky.dawnLow', 'el.lava.hot', 'el.lava.vein'])
    bank = ground & ~river
    c.shade(bank, 0.75 - np.abs(X - 96) / 105 + 0.4 * (noise(74, 9, 4) - 0.5), ['mat.obsidian.dark', 'mat.obsidian.base', 'mat.darkbrick.dark', 'mat.darkbrick.base'])
    c.fill(bank & (shift(river, -1, 0) | shift(river, 1, 0) | shift(river, 0, 1)), 'el.lava.hot')
    c.fill(rect(0, HORIZON + 1, W, HORIZON + 1) & bank, 'mat.darkbrick.hi')
    for side in (-1, 1):
        def at(*points):
            return [(96 + side * (96 - x), y) for x, y in points]
        lift = 0 if side < 0 else 3
        post = line(at((35, 45 + lift), (33, 99)), 5)
        c.fill(around(post), 'mat.obsidian.dark')
        c.fill(post, 'mat.crate.dark')
        c.fill(rim(post, side, 0), 'mat.crate.hi')
        palm = [(8, 21), (15, 19), (37, 19), (43, 21), (45, 24), (45, 43), (41, 46), (15, 46), (8, 44)]
        hand = poly(*at(*[(x, y + lift) for x, y in palm]))
        finger = poly(*at((40, 21 + lift), (69, 22 + lift), (72, 25 + lift), (69, 29 + lift), (40, 29 + lift)))
        thumb = line(at((26, 21 + lift), (36, 13 + lift)), 6) | oval(*at((37, 13 + lift))[0], 3, 3)
        whole = hand | finger | thumb
        c.fill(around(whole) | around(whole | around(whole)), 'mat.obsidian.dark')
        c.shade(whole, 0.72 + 0.7 * (noise(76 + side, 18, 1.6) - 0.5), ['mat.crate.base', 'mat.crate.hi', 'mat.bough.hi'], 0.4)
        c.fill(rim(whole, 0, 1), 'el.lava.vein')
        for y in (30, 35, 40):
            c.fill(line(at((29, y + lift), (46, y + lift))), 'mat.crate.outline')
            c.fill(line(at((28, y + lift), (28, y + 4 + lift))), 'mat.crate.outline')
        cuff = poly(*at((3, 18 + lift), (12, 18 + lift), (12, 47 + lift), (3, 47 + lift)))
        c.fill(around(cuff), 'mat.obsidian.dark')
        c.fill(cuff, 'mat.darkbrick.base')
        c.fill(rim(cuff, 0, 1), 'mat.darkbrick.hi')
        c.fill(rect(*sorted((at((7, 0))[0][0], at((9, 0))[0][0]))[:1], 40 + lift, max(at((7, 0))[0][0], at((9, 0))[0][0]), 42 + lift), 'el.lava.vein')
        for x, y in ((14, 98), (24, 102), (44, 101), (52, 92)):
            c.fill(line(at((x, y), (x + 1, y - 5))) | line(at((x + 2, y), (x + 5, y - 4))), 'mat.darkbrick.hi')


def dig(c):
    c.shade(ALL, Y / 66 + 0.25 * (noise(81, 42, 7) - 0.5), ['rock.f4.dark', 'rock.f4.base', 'rock.f4.hi'])
    c.fill(oval(152, 20, 9, 9), 'limestone.base')
    c.fill(oval(149, 18, 7, 7), 'limestone.hi')
    ridge = Y > HORIZON - 5 - 5 * noise(82, 24, 90)
    c.fill(ridge, 'rock.f4.dark')
    ground = Y > HORIZON
    c.shade(ground, 0.85 - (Y - HORIZON) / 60 + 0.45 * (noise(84, 8, 3) - 0.5), ['mat.flagstone.outline', 'mat.flagstone.dark', 'mat.flagstone.base', 'mat.flagstone.hi'])
    for k, (x, y, w) in enumerate(((10, 67, 38), (150, 66, 34))):
        c.fill(oval(x + w / 2, y, w / 2, 2), 'mat.flagstone.outline')
        c.fill(rect(x + 4, y - 3, x + w - 4, y - 2) & (noise(85 + k, 4, 2) > 0.3), 'mat.flagstone.hi')
    left = 80 - (Y - 76) * 0.75 + 3 * noise(90, 90, 4)
    right = 178 + (Y - 76) * 0.5
    hole = (Y > 75 + 2 * noise(87, 9, 90)) & (X > left) & (X < right)
    c.fill(around(hole) | shift(around(hole), 0, -1) & ~hole, 'mat.flagstone.hi')
    c.fill(hole, 'ink.void')
    back = hole & (Y < 90 + 2 * noise(86, 11, 90)) & (X > left + 5) & (X < right - 5)
    c.shade(back, 1.0 - (Y - 76) / 17 + 0.3 * (noise(83, 7, 1.6) - 0.5), ['mat.flagstone.outline', 'mat.flagstone.dark', 'mat.flagstone.base'])
    for x, n in ((108, 9), (133, 6), (156, 10)):
        c.fill(curve([(x, 77), (x + 2, 77 + n / 2), (x - 1, 77 + n)], 2, 1), 'mat.crate.base')
    c.fill((far(118, 99, 13, 5) < 1) & ((X + Y) % 2 == 0), 'light.dusk')
    c.fill(oval(118, 99, 6, 2.2), 'light.ember')
    c.fill(oval(118, 99, 3, 1), 'light.hot')
    heap = Y > 84 - 20 * np.exp(-((X - 14) / 15) ** 2)
    c.shade(heap & (Y < 84), 0.9 - (Y - 64) / 26 - (X - 20) / 90 + 0.4 * (noise(88, 4, 3) - 0.5), ['mat.flagstone.outline', 'mat.flagstone.dark', 'mat.flagstone.base', 'mat.flagstone.hi'])
    spade = line([(16, 70), (22, 40)], 3)
    c.fill(spade, 'mat.crate.base')
    c.fill(line([(17, 39), (27, 41)], 3), 'mat.crate.base')
    shadow = oval(66, 88, 20, 3) & ~hole
    c.fill(shadow, 'mat.flagstone.outline')
    for hip, knee, foot in (((60, 64), (57, 74), (56, 85)), ((72, 66), (74, 75), (70, 84))):
        leg = line([hip, knee, foot], 4)
        shoe = oval(foot[0] + 3, foot[1] + 1, 7, 3.2) & (Y <= foot[1] + 2)
        c.fill(around(leg | shoe), 'ink.void')
        c.fill(leg, 'bone.faded')
        c.fill(shoe, 'mat.crate.base')
        c.fill(rim(shoe, 0, 1), 'copper.base')
    u, v = turned(72, 40, 24)
    width = np.where(v < 0, 20 * np.sqrt(np.sqrt(np.clip(1 - (v / 27) ** 4, 0, 1))), 20 * np.sqrt(np.clip(1 - (v / 31) ** 2, 0, 1)))
    face = (np.abs(u) < width) & (v > -27 + (u / 7.4) ** 2) & (v < 31)
    side = shift(face, -4, 1) & ~face
    tie = curve([(56, 27), (44, 31), (38, 41), (42, 49), (35, 58)], 3, 2) | curve([(56, 28), (48, 39), (48, 49), (44, 56)], 3, 2)
    c.fill(tie, 'copper.base')
    c.fill(around(face | side), 'ink.void')
    c.fill(side, 'bone.faded')
    c.shade(face, 0.98 - (v + 24) / 95 + u / 90 + 0.12 * (noise(89, 9, 6) - 0.5), ['bone.faded', 'bone.dim', 'bone.paper', 'bone.paper'], 0.7)
    for ex in (-6, 11):
        eye = ((u - ex) / 5.2) ** 2 + ((v + 1) / 6.2) ** 2 < 1
        c.fill(eye, 'ink.void')
        c.fill(rim(eye, 0, -1), 'bone.faded')
        brow = (np.abs(u - ex) < 5.5) & (np.abs(v + 11 - (1 if ex > 0 else -1) * (u - ex) * 0.3) < 1.1)
        c.fill(brow, 'copper.dark')
    nose = (u > 1.5) & (u < 4.5) & (v > 4) & (v < 11)
    c.fill(nose, 'bone.dim')
    c.fill((u > 1) & (u < 6) & (np.abs(v - 11) < 0.9), 'bone.faded')
    mouth = ((u - 3) / 4.6) ** 2 + ((v - 19) / 3.2) ** 2 < 1
    c.fill(mouth, 'ink.void')
    cheeks = (((u + 11) / 3.4) ** 2 + ((v - 10) / 2.6) ** 2 < 1) | (((u - 14.5) / 2.6) ** 2 + ((v - 10) / 2.6) ** 2 < 1)
    c.fill(cheeks & face, 'copper.hi')


def step(c):
    ice = ['mat.wetbrick.dark', 'path.emotion.dark', 'path.emotion.base', 'cold.body', 'cold.white']
    c.shade(ALL, Y / 74 + 0.2 * (noise(91, 44, 7) - 0.5), ['cold.deep', 'path.emotion.dark', 'cold.dim', 'cold.rim'])
    peaks = [(8, 26, 40), (44, 38, 34), (150, 34, 36), (184, 22, 44)]
    for x, y, w in peaks:
        hill = poly((x - w, HORIZON), (x, y), (x + w, HORIZON))
        snow = noise(int(x) + 92, 5, 4) * 13
        c.shade(hill, 0.6 - (X - x) / w * 0.9, ['cold.deep', 'path.emotion.dark', 'path.emotion.dark'], 0.4)
        c.fill(hill & (Y < y + 5 + snow) & (X < x + 2 + snow / 4), 'cold.white')
        c.fill(hill & (Y < y + 5 + snow) & (X >= x + 2 + snow / 4), 'cold.rim')
    lake = Y > HORIZON
    c.shade(lake, 0.98 - far(96, 82, 125, 50) + 0.3 * (noise(94, 34, 2.4) - 0.5), ice[1:4])
    c.fill((Y > HORIZON) & (Y < HORIZON + 3), 'cold.white')
    for r in (15, 28, 43, 61):
        ring = np.abs(far(96, 88, r, r * 0.27) - 1) < 1.1 / (r * 0.27) * 0.55
        c.fill(shift(ring, 0, 1), 'path.emotion.dark')
        c.fill(ring, 'cold.white')
    for crack in ([(34, 72), (24, 79), (28, 86), (12, 95), (4, 106)], [(28, 86), (40, 93), (38, 104)], [(158, 70), (166, 78), (160, 86), (176, 97), (180, 107)], [(160, 86), (148, 95), (152, 106)]):
        c.fill(shift(line(crack), 1, 1), 'path.emotion.dark')
        c.fill(line(crack), 'cold.white')
    c.shade(oval(96, 88, 11, 3), 1 - far(96, 88, 11, 3), ['path.emotion.dark', 'cold.deep'])
    dy = Y - 58
    round_part = oval(96, 59, 18, 18)
    neck = (Y > 13) & (Y <= 54) & (np.abs(X - 96) < 18 * np.clip((Y - 13) / 44, 0, 1) ** 1.7 + 0.5)
    tear = round_part | neck
    c.fill(around(tear) | around(tear | around(tear)), 'cold.deep')
    facets = (np.floor((X - 96) / 6 + (Y % 17) / 17) + np.floor((Y - X * 0.35) / 9)) % 3
    tone = 0.62 - (X - 96) / 44 - dy / 75 + (facets - 1) * 0.09
    c.shade(tear, tone, ['path.emotion.dark', 'path.emotion.base', 'el.water.foam', 'cold.white'], 0.6)
    c.fill(rim(tear, 1, 0) | rim(tear, 1, 1), 'cold.white')
    c.fill(rim(tear, -2, -1), 'path.emotion.dark')
    c.fill(oval(87, 54, 2.6, 5), 'cold.white')
    c.fill((far(99, 62, 7, 7) < 1) & ((X + Y) % 2 == 0), 'light.gold')
    c.fill(oval(99, 62, 3.4, 3.4), 'light.hot')
    c.fill(oval(99, 62, 1.6, 1.6), 'light.core')
    for x, y in ((67, 40), (125, 34), (60, 20), (136, 53), (112, 15), (78, 28), (160, 14), (30, 15), (120, 69), (71, 70)):
        c.dots([(x, y), (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], 'cold.body')


def door(c):
    c.shade(ALL, 0.9 - far(100, 52, 120, 70) + 0.3 * (noise(101, 34, 12) - 0.5), ['mat.bedrock.outline', 'mat.obsidian.outline', 'ink.void', 'mat.deepstone.outline', 'ink.line'])
    c.fill(rect(104, 48, 106, 50), 'bone.paper')


PAINTINGS = (hall, gift, spring, crates, seal, bridge, pit, mend, dig, step, door)


def main():
    if len(sys.argv) != 2:
        raise SystemExit('usage: paint.py <output folder>')
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    for paint in PAINTINGS:
        canvas = Canvas()
        paint(canvas)
        canvas.limit(MAX_COLOURS, KEPT.get(paint.__name__, ()))
        path = folder / f'painting-{paint.__name__}.webp'
        canvas.save(path)
        colours = len(np.unique(canvas.rgb.reshape(-1, 3), axis=0))
        print(f'{path.name} {path.stat().st_size / 1024:.1f} KB {colours} colours')


if __name__ == '__main__':
    main()
