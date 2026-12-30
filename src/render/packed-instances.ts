import type { BufferAttribute, InstancedMesh } from 'three';
import { qualityUploads } from '../render/quality-flags';

const prefixes = new WeakMap<BufferAttribute, { start: number; count: number }>();

function publishAttribute(attribute: BufferAttribute, count: number) {
  if (qualityUploads) {
    attribute.clearUpdateRanges();
    if (count < attribute.count) {
      let range = prefixes.get(attribute);
      if (!range) {
        range = { start: 0, count: 0 };
        prefixes.set(attribute, range);
      }
      range.count = count * attribute.itemSize;
      attribute.updateRanges.push(range);
    }
  }
  attribute.needsUpdate = true;
}

export function publishInstances(mesh: InstancedMesh, count: number, extra?: BufferAttribute) {
  mesh.count = count;
  if (qualityUploads) {
    mesh.visible = count > 0;
    if (!count) return;
  }
  publishAttribute(mesh.instanceMatrix, count);
  if (mesh.instanceColor) publishAttribute(mesh.instanceColor, count);
  if (extra) publishAttribute(extra, count);
}
