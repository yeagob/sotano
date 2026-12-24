import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, PointsMaterial } from 'three';
import { pal } from '../../../../src/content/palette';
import { allyColor } from '../../../../src/enemies/tiers';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

// Original model at 3d49443. Only the private comparison imports this copy.
const before: ModelPart[] = [
  { size: [28 * TX, 20 * TX, 14 * TX], pos: [0, 16 * TX, 0], color: pal('husk.panic.base'), name: 'body' },
  { size: [28 * TX, 2 * TX, 14 * TX], pos: [0, 27 * TX, 0], color: pal('husk.panic.hi') },
  { size: [4 * TX, 4 * TX, TX / 2], pos: [-6 * TX, 17 * TX, 7.25 * TX], color: pal('ink.void') },
  { size: [4 * TX, 4 * TX, TX / 2], pos: [6 * TX, 17 * TX, 7.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-6 * TX, 17.5 * TX, 7.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [6 * TX, 17.5 * TX, 7.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [8 * TX, 8 * TX, 8 * TX], pos: [-8 * TX, 4 * TX, 0], color: pal('husk.panic.dark'), name: 'legL' },
  { size: [8 * TX, 8 * TX, 8 * TX], pos: [8 * TX, 4 * TX, 0], color: pal('husk.panic.dark'), name: 'legR' },
];

const hot = new Color(pal('cold.white'));

type View = ReturnType<typeof buildModel>;
const dust = new WeakMap<View, Points<BufferGeometry, PointsMaterial>>();

// Two cold flecks lift along the jambs. Keep both in one draw and attach
// them only to the 01L view so the original eight-box comparison stays intact.
function motes(view: View, t: number) {
  let pair = dust.get(view);
  if (!pair) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(6), 3));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(8), 4));
    pair = new Points(geometry, new PointsMaterial({
      color: pal('cold.body'), size: TX * 1.5, transparent: true, vertexColors: true,
      depthWrite: false, blending: AdditiveBlending,
    }));
    pair.frustumCulled = false;
    view.group.add(pair);
    dust.set(view, pair);
  }
  pair.visible = !view.allied;
  const { position, color } = pair.geometry.attributes;
  for (let i = 0; i < 2; i++) {
    const u = (i * 0.618 + t * 0.23) % 1;
    const x = (i ? -1 : 1) * (15 + 2 * u);
    position.setXYZ(i, x * TX, (3 + 24 * u) * TX, (3 + 3 * i) * TX);
    color.setXYZW(i, 1, 1, 1, 0.72 * Math.sin(Math.PI * u));
  }
  position.needsUpdate = color.needsUpdate = true;
}

// Phase-one single ram. A short illustrative run between the actual
// 0.65 s windup and 0.9 s recovery. The viewer controls heading and time.
function pose(view: View, t: number, action: boolean) {
  if (view.parts.has('core')) motes(view, t);
  const beat = t % 3;
  const walking = action && (beat < 0.9 || (beat >= 1.55 && beat < 2.1));
  const swing = walking ? Math.sin(t * 9) * 0.5 : 0;
  const pulse = !action ? 0 : beat < 0.9 ? 0.1 : beat < 1.55 ? (beat - 0.9) / 0.65 : beat < 2.1 ? 0.6 : 0;
  const width = 1 + pulse * 0.35;
  view.group.scale.set(width, 1 + pulse * 0.2, width);
  for (const leg of view.parts.get('legL') ?? []) leg.rotation.x = swing;
  for (const leg of view.parts.get('legR') ?? []) leg.rotation.x = -swing;
  view.tells.forEach((m, i) => {
    m.color.copy(view.tellBase[i]).lerp(hot, pulse);
    if (view.allied) m.color.setHex(allyColor(m.color.getHex()));
  });
  return !action ? 'idle' : beat < 0.9 ? 'move' : beat < 1.55 ? 'windup' : beat < 2.1 ? 'act' : 'recover';
}

export default { id: 'resistance', status: 'proposal', before, span: 3.55, center: 0.89, pose };
