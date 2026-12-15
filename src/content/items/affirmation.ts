import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

/** Set on an intention once it has placed its copy: at most one copy per intention. */
export const COPIED = 'affirmed';

export default defineItem({
  id: 'affirmation',
  name: 'Affirmation',
  description: 'What you affirm you make a little more real, one copy at a time.',
  effect: 'A positive intention that hits a block places a copy of that block beside it, of the same material (only into empty space inside the room). A positive breath can place one copy per cast.',
  inspiredBy: 'Autosuggestion and self-talk (Émile Coué, early 1900s)',
  pools: { treasure: 1 },
  tags: ['throat', 'emotion', 'blocks'],
  color: pal('path.emotion.glow'),
  quality: 3,
  icon: {
    rows: [
      '............',
      '...h........',
      '..phh...p...',
      '...h...php..',
      '........p...',
      '..hhh..hhh..',
      '.hbbbphbbbp.',
      '.hbbbphbbbp.',
      '.hbbbphbbbp.',
      '.ppppippppi.',
      '............',
      '............',
    ],
    palette: { i: pal('ink.bevel'), b: pal('path.emotion.base'), p: pal('chakra.throat.base'), h: pal('bone.paper') },
  },
  hooks: [
    // the copy goes into the cell the hit face looks onto; placeBlock refuses anything it must (body, door, wall)
    hook('intentHit', (e, api) => {
      if (e.kind !== 'block' || e.intent.polarity !== 'positive' || e.intent.tags.has(COPIED)) return;
      // A hit point exactly on a voxel edge belongs to multiple cells: use the raycast's actual source cell.
      // Older/scripted event emitters can omit it, so retain the legacy face-centre reconstruction as a fallback.
      const cx = e.block?.x ?? Math.floor(e.x - e.nx * 0.5);
      const cy = e.block?.y ?? Math.floor(e.y - e.ny * 0.5);
      const cz = e.block?.z ?? Math.floor(e.z - e.nz * 0.5);
      const m = api.materialAt(cx, cy, cz);
      if (m && api.placeBlock(cx + e.nx, cy + e.ny, cz + e.nz, m, 'affirmation')) e.intent.tags.add(COPIED);
    }, { id: 'copy', priority: 200 }),
  ],
});
