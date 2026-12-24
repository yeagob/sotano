// Vertex-coloured Lambert geometry for rigid projection detail. Named attachments and animated
// parts are still emitted by buildModel; the cave's instanced renderer consumes the original boxes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { allyColor } from '../enemies/tiers';
import type { ModelPart } from '../enemies/types';
import { frostColour } from './frost-tint';

export function batchRigidProjectionParts(parts: readonly ModelPart[], light = false) {
  const transforms = parts.map(p => new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(...(p.rot ?? [p.tilt ?? 0, 0, 0])))
    .setPosition(...p.pos));
  const inverses = transforms.map(matrix => matrix.clone().invert());
  const point = new THREE.Vector3();
  const sources = parts.map((p, i) => {
    const geometry = new THREE.BoxGeometry(...p.size).applyMatrix4(transforms[i]!);
    const position = geometry.getAttribute('position');
    const indices = geometry.getIndex()!;
    const keep: number[] = [];
    // A flat face wholly inside a single opaque box can never be seen. Use a strict margin:
    // keep any faces meeting its surface, so joints and the original coloured silhouette remain.
    for (const { start, count } of geometry.groups) {
      const covered = inverses.some((matrix, j) => {
        if (j === i) return false;
        const [w, h, d] = parts[j]!.size.map(n => n * 0.5 - 1e-5);
        for (let k = start; k < start + count; k++) {
          point.fromBufferAttribute(position, indices.getX(k)).applyMatrix4(matrix);
          if (Math.abs(point.x) >= w! || Math.abs(point.y) >= h! || Math.abs(point.z) >= d!) return false;
        }
        return true;
      });
      if (!covered) for (let k = start; k < start + count; k++) keep.push(indices.getX(k));
    }
    geometry.setIndex(keep);
    return geometry;
  });
  const geometry = mergeGeometries(sources)!;
  let start = 0;
  const ranges = sources.map((source, i) => {
    const end = start + source.attributes.position!.count;
    const range = { start, end, hostile: parts[i]!.color };
    start = end;
    source.dispose();
    return range;
  });
  const colors = new THREE.BufferAttribute(new Float32Array(start * 3), 3);
  geometry.setAttribute('color', colors);
  const color = new THREE.Color();
  // 01L uses the laboratory's fixed upper-left key and a vertical ramp.
  // Bake once per view. Leave room lighting, fog and the existing frost pass in charge.
  const shade = light ? new Float32Array(start) : undefined;
  if (shade) {
    const normal = geometry.getAttribute('normal'), uv = geometry.getAttribute('uv');
    for (let i = 0; i < start; i++) {
      const facing = -.44 * normal.getX(i) + .78 * normal.getY(i) + .43 * normal.getZ(i);
      shade[i] = (1.10 + .36 * facing) * (.77 + .58 * uv.getY(i));
    }
  }
  const paint = (allied: boolean, frost: boolean) => {
    for (const range of ranges) {
      color.setHex(allied ? allyColor(range.hostile) : range.hostile);
      if (frost) frostColour(color, color);
      for (let i = range.start; i < range.end; i++) {
        const k = shade && !allied && !frost ? shade[i] : 1;
        colors.setXYZ(i, k * color.r, k * color.g, k * color.b);
      }
    }
    colors.needsUpdate = true;
  };
  paint(false, false);
  return { mesh: new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true })), paint };
}
