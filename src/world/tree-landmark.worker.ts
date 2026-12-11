import { landmarkTree, meshTreeLandmark, TREE_LANDMARK_STEPS, type TreeLandmarkSource } from './tree-landmark';

self.onmessage = ({ data }: MessageEvent<TreeLandmarkSource>) => {
  const voxels = landmarkTree(data);
  for (const step of [...TREE_LANDMARK_STEPS].reverse()) {
    const m = meshTreeLandmark(voxels, data, step);
    (self as unknown as Worker).postMessage(m, [m.positions.buffer, m.uvs.buffer, m.colors.buffer, m.indices.buffer, m.sample.buffer]);
  }
};
