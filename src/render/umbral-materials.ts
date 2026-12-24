import { MAT, MATERIALS, type MaterialDef } from '../content/materials';
import { pal, palCss } from '../content/palette';
import { ATLAS_COLS, TILE_PX, TILE_BAMBOO_TOP, TILE_GRASS_TOP, TILE_LOG_TOP, TILE_SKYWOOD_TOP } from '../content/tiles';
import { Rng } from '../core/rng';
import type { DoorLook } from './atlas';

const T = TILE_PX;
const rootTiles = [MAT.loam, MAT.flagstone, MAT.frame, MAT.goldframe];

function refineRootTiles(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  for (const id of rootTiles) {
    const x0 = (id % ATLAS_COLS) * T;
    const y0 = Math.floor(id / ATLAS_COLS) * T;
    const [outline, dark, base, high] = MATERIALS[id].ramp.map(palCss);
    const pixel = (x: number, y: number, color: string, alpha = 1) => {
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      ctx.fillRect(x0 + x, y0 + y, 1, 1);
    };
    if (id === MAT.loam) {
      // The strata stay visible under irregular, overlapping patches of pressed clay.
      ctx.globalAlpha = 0.62;
      ctx.fillStyle = base;
      ctx.fillRect(x0, y0, T, T);
      const patches = [
        [1, 1, [4, 6, 5, 2]], [10, 4, [3, 5, 4, 2]], [3, 8, [3, 6, 5, 4]],
        [12, 12, [3, 5, 6, 3]], [6, 14, [2, 4]],
      ] as const;
      patches.forEach(([x, y, widths], patch) => widths.forEach((width, row) => {
        const shift = row > 1 ? 1 : 0;
        for (let i = 0; i < width; i++) {
          const tone = row === 0 || (row === 1 && i === 0) ? high : dark;
          pixel((x + i + shift) % T, (y + row) % T, tone, patch % 2 ? 0.42 : 0.56);
        }
      }));
      for (const [x, y] of [[7, 5], [2, 11], [10, 10], [0, 7]]) {
        pixel(x, y, outline, 0.50);
        pixel(x + 1, y + 1, high, 0.58);
      }
    } else if (id === MAT.frame || id === MAT.goldframe) {
      // Dressed stone: preserve the courses and joints, interrupt the straight bevel and chip two edges.
      for (const [x, y, length] of [[0, 0, 5], [8, 0, 4], [1, 7, 3], [10, 7, 3]]) {
        for (let i = 0; i < length; i++) pixel(x + i, y, base, 0.74);
      }
      for (const [x, y] of [[4, 0], [4, 1], [12, 7], [13, 7]]) pixel(x, y, dark, 0.82);
      for (const [x, y] of [[4, 2], [5, 1], [12, 8], [13, 8], [2, 11], [3, 11], [10, 4], [11, 4]]) {
        pixel(x, y, high, 0.42);
      }
      pixel(4, 0, outline, 0.66);
      for (const [x, y, w] of [[2, 2, 5], [8, 3, 5], [1, 9, 3], [9, 10, 5], [10, 13, 3]]) {
        for (let i = 0; i < w; i++) pixel(x + i, y, dark, 0.46);
        for (let i = 1; i < w - 1; i++) pixel(x + i, y + 1, high, 0.38);
      }
    } else {
      // Keep the flagstone plate pattern visible beneath scuffed, flatter tops.
      for (const [x, y] of [[2, 2], [9, 4], [5, 9], [12, 12]]) {
        pixel(x, y, base, 0.60);
        pixel(x + 1, y, high, 0.40);
        pixel(x + 1, y + 1, base, 0.52);
      }
    }
    ctx.globalAlpha = 1;
  }
}



function finishSanctuaryTiles(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  for (const id of [MAT.loam, MAT.dirt, MAT.stone, MAT.flagstone, MAT.bedrock, MAT.frame, MAT.goldframe]) {
    const x0 = (id % ATLAS_COLS) * T, y0 = Math.floor(id / ATLAS_COLS) * T;
    const [outline, dark, base, high] = MATERIALS[id].ramp.map(palCss);
    const paint = (x: number, y: number, w: number, h: number, color: string, alpha: number) => {
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      ctx.fillRect(x0 + x, y0 + y, w, h);
    };

    if (id === MAT.loam) {
      // Sparse compacted ridges in the clay, with the low contrast finish from round one.
      for (const [x, y, w] of [[0, 3, 5], [6, 4, 5], [10, 8, 6], [0, 9, 3], [4, 12, 6]]) {
        paint(x, y, w, 1, dark, 0.26);
        paint(x + 1, y + 1, w - 2, 1, high, 0.23);
      }
    } else if (id === MAT.dirt) {
      // Loose earth has darker clumps and softly embedded stones, distinct from the walls.
      paint(0, 0, T, T, base, 0.44);
      for (const [x, y, w] of [[1, 2, 5], [9, 4, 6], [4, 9, 5], [11, 12, 4]]) {
        paint(x + 1, y, w - 2, 1, high, 0.48);
        paint(x, y + 1, w, 2, dark, 0.55);
        paint(x + 1, y + 3, w - 2, 1, outline, 0.42);
      }
      paint(7, 7, 2, 1, palCss('limestone.dark'), 0.56);
      paint(3, 13, 2, 1, palCss('limestone.dark'), 0.52);
    } else if (id === MAT.frame || id === MAT.goldframe) {
      // Quiet the repeated chips; retain thin polished brass edges or dressed stone, respectively.
      for (const [x, y, w, h] of [[1, 1, 14, 4], [1, 8, 5, 6], [8, 8, 7, 6]]) {
        paint(x, y, w, h, base, id === MAT.goldframe ? 0.68 : 0.49);
      }
      for (const [x, y, w] of [[3, 3, 4], [10, 2, 3], [2, 10, 2], [11, 12, 3]]) {
        paint(x, y, w, 1, dark, 0.46);
        paint(x + 1, y - 1, w - 1, 1, high, 0.26);
      }
    } else {
      // Keep the underlying plate shapes and give each stone family a flatter, worn surface.
      const strength = id === MAT.flagstone ? 0.36 : id === MAT.stone ? 0.40 : 0.24;
      paint(0, 0, T, T, base, strength);
      for (const [x, y, w] of [[1, 3, 4], [8, 5, 5], [3, 11, 4], [10, 13, 3]]) {
        paint(x, y, w, 1, high, 0.26);
        paint(x + 1, y + 1, w - 1, 1, dark, 0.30);
      }
    }
    ctx.globalAlpha = 1;
  }
}



type AtlasContext = CanvasRenderingContext2D;

function tile(id: number) {
  return [(id % ATLAS_COLS) * T, Math.floor(id / ATLAS_COLS) * T] as const;
}

/** Capture the original two doorway tiles, then blend their faces back into the finished atlas. */
function keepQuietFrames(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const original = document.createElement('canvas');
  original.width = T * 2;
  original.height = T;
  const dest = original.getContext('2d')!;
  const ids = [MAT.frame, MAT.goldframe];
  ids.forEach((id, i) => dest.drawImage(canvas, ...tile(id), T, T, i * T, 0, T, T));
  return () => {
    ctx.globalAlpha = 0.69;
    ids.forEach((id, i) => ctx.drawImage(original, i * T, 0, T, T, ...tile(id), T, T));
    ctx.globalAlpha = 1;
  };
}

function finishTile(ctx: AtlasContext, id: number) {
  const [x0, y0] = tile(id);
  const [outline, dark, base, high] = MATERIALS[id].ramp.map(palCss);
  const wash = (x: number, y: number, w: number, h: number, color: string, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x0 + x, y0 + y, w, h);
  };

  if (id === MAT.brick || id === MAT.wetbrick) {
    // Follow the original running bond and keep its bottom mortar line clean.
    for (let row = 0; row < 4; row++) for (let block = -1; block <= 1; block++) {
      const start = block * 8 + (row % 2) * 4;
      const y = row * 4;
      const strength = id === MAT.wetbrick ? 0.64 : 0.53;
      for (let x = 0; x < 7; x++) {
        const col = start + x;
        if (col < 0 || col >= T) continue;
        wash(col, y, 1, 1, base, strength);
        if (x > 0 && x < 6) wash(col, y + 2, 1, 1, base, 0.36);
      }
    }
    wash(2, 4, 2, 1, high, 0.28);
    wash(11, 12, 1, 1, dark, 0.46);
  } else if (id === MAT.rubble) {
    // Low contrast faces retain the irregular joints beneath a dry olive patina.
    wash(0, 0, T, T, base, 0.28);
    for (const [x, y, width] of [[2, 2, 3], [9, 5, 2], [4, 10, 4], [10, 13, 3]]) {
      wash(x, y, width, 1, high, 0.22);
      wash(x + 1, y + 1, width - 1, 1, dark, 0.24);
    }
  } else if (id === MAT.ashlar) {
    // Large slate green pavers: reduce hard bevels while retaining the two courses.
    for (const [x, y, width] of [[1, 0, 7], [10, 0, 5], [6, 8, 6], [0, 8, 3], [14, 8, 2]]) {
      wash(x, y, width, 1, base, 0.75);
    }
    wash(3, 3, 4, 1, dark, 0.27);
    wash(4, 4, 2, 1, high, 0.24);
    wash(8, 12, 3, 1, dark, 0.26);
  } else if (id === MAT.crate) {
    // Age the boards inside the wooden frame, leaving the nail heads and seams clear.
    for (const [y, x] of [[3, 4], [7, 8], [11, 5]]) {
      wash(3, y, 9, 1, base, 0.60);
      wash(x, y + 1, 3, 1, dark, 0.40);
      wash(x + 1, y + 2, 3, 1, high, 0.29);
    }
    wash(5, 0, 6, 1, base, 0.60);
  } else if (id === MAT.pedestal) {
    // Pale worked stone; soften the straight grooves but leave their rhythm.
    wash(0, 1, T, 13, base, 0.27);
    wash(2, 4, 3, 1, dark, 0.22);
    wash(10, 9, 3, 1, high, 0.23);
  } else if (id === MAT.ore || id === MAT.obsidian) {
    // Preserve the material signal by keeping the copper and the dark accent visible.
    wash(0, 0, T, T, base, id === MAT.obsidian ? 0.17 : 0.12);
    wash(2, 8, 2, 1, outline, 0.20);
  }
  ctx.globalAlpha = 1;
}

function finishDescentTiles(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  for (const id of [MAT.brick, MAT.rubble, MAT.wetbrick, MAT.ashlar, MAT.crate, MAT.pedestal, MAT.ore, MAT.obsidian]) finishTile(ctx, id);
}


// These materials have dedicated finishes, including the two chest atlas fallbacks.
const approved = new Set([
  MAT.loam, MAT.dirt, MAT.stone, MAT.bedrock, MAT.flagstone, MAT.frame, MAT.goldframe, MAT.brick,
  MAT.rubble, MAT.wetbrick, MAT.ashlar, MAT.crate, MAT.pedestal, MAT.ore, MAT.obsidian, MAT.chest, MAT.chestopen,
]);
const otherRenderers = new Set([MAT.air, MAT.bomb, MAT.alembic, MAT.kitchen, MAT.affirmedcrate, MAT.softloam]);
const topFaces = [
  [TILE_GRASS_TOP, MAT.grass],
  [TILE_LOG_TOP, MAT.log],
  [TILE_SKYWOOD_TOP, MAT.skywood],
  [TILE_BAMBOO_TOP, MAT.bamboo],
] as const;


function finishFace(ctx: CanvasRenderingContext2D, tile: number, material: MaterialDef) {
  const x = tile % ATLAS_COLS * T, y = Math.floor(tile / ATLAS_COLS) * T;
  const image = ctx.getImageData(x, y, T, T);
  const bytes = image.data;
  const [outline, dark, body, high] = material.ramp.map(pal);
  const reserved = new Set([outline, ...[material.accent, ...material.vein ?? []].filter(token => token !== undefined).map(pal)]);
  const rgb = (at: number) => bytes[at * 4] * 65536 + bytes[at * 4 + 1] * 256 + bytes[at * 4 + 2];
  const values = Array.from({ length: T * T }, (_, index) => rgb(index));
  const usable = (at: number) => at >= 0 && at < values.length && bytes[at * 4 + 3] === 255 && !reserved.has(values[at]);
  // Thin patches on existing faces, never across material boundaries or functional marks.
  const tweak = (at: number, toward: number, strength: number) => {
    for (const [channel, bits] of [16,8,0].entries()) {
      const index = at * 4 + channel;
      const next = (toward >>> bits) & 255;
      bytes[index] = Math.round(bytes[index] + (next - bytes[index]) * strength);
    }
  };
  const strength = material.pattern === 'brick' || material.pattern === 'slate' ? 0.27 : 0.16;
  const rng = new Rng(6420 + tile);
  const clusters: number[][] = [];
  for (let row = 1; row < T - 1; row++) for (let col = 1; col < T - 2; col++) {
    const at = row * T + col;
    if (!usable(at) || !usable(at+1) || values[at] !== values[at+1]) continue;
    if (values[at] !== body && values[at] !== high) continue;
    clusters.push(usable(at+2) && values[at+2] === values[at] ? [at,at+1,at+2] : [at,at+1]);
  }
  for (let patch = 0; patch < 6 && clusters.length; patch++) {
    const cluster = clusters.splice(rng.int(0, clusters.length - 1), 1)[0];
    const tone = values[cluster[0]] === high ? body : dark;
    cluster.forEach(at => tweak(at, tone, strength));
  }
  if (!clusters.length && values.every((value, at) => rgb(at) === value)) {
    const candidates = values.flatMap((value, at) => usable(at) && (value === dark || value === body || value === high) ? [at] : []);
    if (candidates.length) {
      const at = candidates[rng.int(0, candidates.length - 1)];
      tweak(at, values[at] === body ? dark : body, strength);
    }
  }
  ctx.putImageData(image, x, y);
}

/** Extend the approved C finish to all remaining placeable block faces, including alternate tops. */
function finishRemainingTiles(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  for (const material of MATERIALS) {
    if (!approved.has(material.id) && !otherRenderers.has(material.id)) finishFace(ctx, material.id, material);
  }
  for (const [tile, id] of topFaces) finishFace(ctx, tile, MATERIALS[id]);
}


function refineLeaf(ctx: CanvasRenderingContext2D) {
  const grain = palCss('mat.loam.dark');
  const scuff = palCss('mat.loam.hi');
  for (let plank = 0; plank < 6; plank++) {
    for (const [x, y, length] of [[2, 13, 4], [4, 27, 5], [2, 43, 3]]) {
      const col = plank * 8 + x + (plank % 2);
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = grain;
      ctx.fillRect(col, y, 2, length);
      ctx.fillStyle = scuff;
      ctx.fillRect(col + 1, y + 1, 1, length - 2);
    }
  }
  ctx.globalAlpha = 1;
}



/** Apply the material finish once, before the atlas is uploaded. */
export function finishUmbralAtlas(canvas: HTMLCanvasElement) {
  const restoreFrames = keepQuietFrames(canvas);
  refineRootTiles(canvas);
  finishSanctuaryTiles(canvas);
  finishDescentTiles(canvas);
  restoreFrames();
  finishRemainingTiles(canvas);
}

/** Wear on the ordinary door leaves. Keep the captive crack on boss doors intact. */
export function finishUmbralDoor(canvas: HTMLCanvasElement, look: DoorLook) {
  if (look === 'boss') return;
  const ctx = canvas.getContext('2d')!;
  refineLeaf(ctx);
  for (let plank = 0; plank < 6; plank++) {
    const x = plank * 8 + 2;
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = palCss('mat.crate.base');
    ctx.fillRect(x, 12, 4, 9);
    ctx.fillRect(x, 32, 4, 3);
    ctx.fillStyle = palCss('mat.crate.hi');
    ctx.fillRect(x + 1, 14 + (plank % 2) * 2, 1, 4);
    ctx.fillRect(x + 2, 30, 1, 3);
  }
  ctx.globalAlpha = 1;
}
