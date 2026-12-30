import * as T from 'three';
import { TX, type EnemyDef } from '../../../../enemies/types';
import type { View } from '../../../../entities/enemies';
import { Face, type EyeSeat } from '../../../../render/face';
import { Rig } from '../../../../render/rig';

export interface Binding {
  name: string;
  index: number;
  box: number;
  light: number;
  endBox: number;
  endLight: number;
  eye?: { frame: T.Matrix4; size: [number, number, number] };
}

// The approved form is two merged draws in texel space. Keep their indices, colours,
// bevel seeds and materials. Only write the moving spans, always from their rest pose.
export function bindPose(body: T.Mesh, lights: T.Mesh, bindings: Binding[], source: View, def: EnemyDef) {
  const pivots = new Map<string, T.Object3D>();
  const seats: EyeSeat[] = [];
  const point = new T.Vector3(), normal = new T.Matrix3(), transform = new T.Matrix4();
  const spans: (() => void)[] = [];
  const restore: (() => void)[] = [];

  function span(mesh: T.Mesh, field: 'position' | 'normal', first: number, count: number) {
    const target = mesh.geometry.getAttribute(field) as T.BufferAttribute;
    const rest = new T.BufferAttribute(target.array.slice(first * 3, (first + count) * 3), 3);
    target.setUsage(T.DynamicDrawUsage);
    restore.push(() => {
      target.array.set(rest.array, first * 3);
      target.needsUpdate = true;
    });
    return (matrix: T.Matrix4 | T.Matrix3, input = rest) => {
      for (let i = 0; i < count; i++) {
        point.fromBufferAttribute(input, i);
        if (matrix instanceof T.Matrix4) point.applyMatrix4(matrix);
        else point.applyNormalMatrix(matrix);
        target.setXYZ(first + i, point.x, point.y, point.z);
      }
      target.needsUpdate = true;
    };
  }

  for (const b of bindings) {
    const start = b.box * 24, count = (b.endBox - b.box) * 24;
    const positions = count ? span(body, 'position', start, count) : null;
    if (b.eye && positions) {
      // Face works in local blocks. Include the pearl in the same eyelid deformation.
      const { frame, size } = b.eye;
      const pos = new T.Vector3().setFromMatrixPosition(frame).multiplyScalar(TX).toArray();
      const world = frame.clone().scale(new T.Vector3().setScalar(1 / TX));
      const vertices = body.geometry.getAttribute('position').array.slice(start * 3, (start + count) * 3);
      const spot = new T.BufferAttribute(vertices, 3).applyMatrix4(world.clone().invert());
      seats.push({ part: { pos, size, color: 0 }, spot, from: 0, count, at: [0, 0, 0], fitted: true });
      spans.push(() => positions(world, spot));
      continue;
    }
    const joint = def.joints?.[b.name];
    const node = joint ? pivots.get(b.name) ?? new T.Object3D() : source.parts.get(b.name)?.[b.index];
    if (!node) continue;
    if (joint) pivots.set(b.name, node);
    const pivot = joint ? new T.Vector3(...joint) : node.position;
    const origin = new T.Matrix4().makeTranslation(-pivot.x / TX, -pivot.y / TX, -pivot.z / TX);
    const normals = count ? span(body, 'normal', start, count) : null;
    const glints = b.endLight > b.light ? span(lights, 'position', b.light * 4, (b.endLight - b.light) * 4) : null;
    spans.push(() => {
      if (joint) transform.compose(node.position, node.quaternion, node.scale);
      else transform.makeRotationX(node.rotation.x); // Authored Y/Z tilt is already baked into the limb.
      transform.setPosition(point.copy(node.position).multiplyScalar(1 / TX)).multiply(origin);
      positions?.(transform);
      normals?.(normal.getNormalMatrix(transform));
      glints?.(transform);
    });
  }
  const mirror = new Rig(body, pivots, 0, false, new Face(seats, []));
  // The source clock also stops when frozen or beyond MOTION_REACH.
  let lastTime = -1;
  return {
    update() {
      if (!source.rig || source.rig.t === lastTime) return;
      lastTime = source.rig.t;
      mirror.mirrorPose(source.rig, 0);
      for (const apply of spans) apply();
    },
    reset() { for (const reset of restore) reset(); },
  };
}
