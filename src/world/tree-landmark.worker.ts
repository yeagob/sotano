import { meshExteriorLandscape, type ExteriorLandscapeMesh } from './exterior-landscape';
import { landmarkTree, meshTreeLandmark, TREE_LANDMARK_STEPS, type TreeLandmarkMesh, type TreeLandmarkSource } from './tree-landmark';

export type TreeLandmarkReply = { tree: TreeLandmarkMesh } | { land: ExteriorLandscapeMesh };

self.onmessage = ({ data }: MessageEvent<TreeLandmarkSource>) => {
  const worker = self as unknown as Worker;
  const land = meshExteriorLandscape(data);
  worker.postMessage({ land }, [land.positions.buffer, land.materials.buffer, land.indices.buffer]);
  const voxels = landmarkTree(data);
  for (const step of [...TREE_LANDMARK_STEPS].reverse()) {
    const m = meshTreeLandmark(voxels, data, step);
    worker.postMessage({ tree: m }, [m.positions.buffer, m.uvs.buffer, m.colors.buffer, m.indices.buffer, m.sample.buffer]);
  }
};
