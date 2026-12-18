import { Box3, Color, Euler, Matrix4, Vector3 } from 'three';
import { CREATURE_BY_ID } from '../content/creatures';
import { ENEMY_BY_ID } from '../content/enemies';
import { MOUNTAIN_GOAT, GOLDEN_EAGLE } from '../content/enemies/mountain-wildlife';
import { pal } from '../content/palette';
import type { ModelPart } from '../enemies/types';
import { HARBOUR_RAY } from '../game/harbour-ray';
import { HARBOUR_SHARK } from '../game/harbour-shark';

// Ice giants are terrain, not actors. Draw their standing stones and lit eyes on the same scale.
const giant: ModelPart[] = [
  { pos: [0, 0, 0], size: [4, 3, 2], color: pal('cold.dim') },
  { pos: [0, 2.5, 0], size: [3, 2, 2], color: pal('cold.body') },
  ...[-1, 1].flatMap((side): ModelPart[] => [
    { pos: [side * 2.5, .5, 0], size: [1, 4, 2], color: pal('cold.rim') },
    { pos: [side, -2.5, 0], size: [1.5, 2, 2], color: pal('cold.deep') },
    { pos: [side * .7, 2.5, 1], size: [.6, .5, .3], color: pal('cold.white'), glow: true },
  ]),
];

const exterior = [HARBOUR_RAY, HARBOUR_SHARK, MOUNTAIN_GOAT, GOLDEN_EAGLE];
const cache = new Map<string, string>();
const faces = [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]];

/** Small orthographic plates from the live voxel models. No extra WebGL context or frame loop. */
export function recipePortrait(source: string): string | undefined {
  if (cache.has(source)) return cache.get(source);
  const def = ENEMY_BY_ID.get(source) ?? CREATURE_BY_ID.get(source) ?? exterior.find(e => e.id === source);
  const model = source === 'ice-giant' ? giant : def?.model;
  if (!model?.length) return;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 80;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const view = new Matrix4().makeRotationFromEuler(new Euler(.21, -.4, 0));
  const parents = new Map<string, Matrix4>();
  const bounds = new Box3();
  const quads = model.flatMap(p => {
    const pose = new Matrix4().makeRotationFromEuler(new Euler(...(p.rot ?? [p.tilt ?? 0, 0, 0])))
      .setPosition(...p.pos).premultiply(p.parent && parents.get(p.parent) || view);
    if (p.name && !parents.has(p.name)) parents.set(p.name, pose);
    const points = Array.from({ length: 8 }, (_, i) => {
      const v = new Vector3(...p.size.map((s, j) => s * (i & (1 << j) ? .5 : -.5))).applyMatrix4(pose);
      bounds.expandByPoint(v);
      return v;
    });
    return faces.flatMap(face => {
      const vertices = face.map(i => points[i]);
      const [a, b, c] = vertices;
      const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      if (normal.z <= 0) return [];
      const light = p.glow ? 1.4 : .58 + normal.y * .48 + normal.z * .57;
      return [{ vertices, fill: new Color(p.color).multiplyScalar(light).getStyle(),
        depth: vertices.reduce((n, v) => n + v.z, 0) / 4 + (p.inlay ? .001 : 0) }];
    });
  });
  const center = bounds.getCenter(new Vector3());
  const size = bounds.getSize(new Vector3());
  const scale = 76 / Math.max(size.x, size.y);
  for (const q of quads.sort((a, b) => a.depth - b.depth)) {
    ctx.beginPath();
    for (const v of q.vertices) ctx.lineTo(40 + (v.x - center.x) * scale, 40 - (v.y - center.y) * scale);
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = q.fill;
    ctx.lineWidth = .55;
    ctx.fill();
    ctx.stroke();
  }
  const url = canvas.toDataURL();
  cache.set(source, url);
  return url;
}
