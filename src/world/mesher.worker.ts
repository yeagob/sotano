import { meshLayer } from './elem-mesher';
import type { TrialLook } from '../content/trial-look';

/** One request per chunk and layer: blocks (with the element layer for the warm glow) or elements. */
export interface MeshRequest { key: string; version: number; layer: 'blocks' | 'elem'; padded: Uint8Array; elem: Uint8Array; size: number; look?: TrialLook }

self.onmessage = (e: MessageEvent<MeshRequest>) => {
  const m = meshLayer(e.data);
  (self as unknown as Worker).postMessage(m, [m.positions.buffer, m.uvs.buffer, m.colors.buffer, m.indices.buffer]);
};
