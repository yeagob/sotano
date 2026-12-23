import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

/** Set on an intention once it has placed its copy: at most one copy per intention. */
export const COPIED = 'affirmed';

export default defineItem({
  id: 'affirmation',
  name: 'Affirmation',
  description: 'What you repeat isn’t always true, but given time, it will become true.',
  effect: 'A positive intention copies the block it hits and places another of the same material beside it, if there’s free space inside the room. You can also copy blocks you’ve already created.',
  pools: { treasure: 1 },
  stackable: false,
  tags: ['throat', 'emotion', 'blocks'],
  color: pal('path.emotion.glow'),
  quality: 3,
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '.............l..................................',
      '.............l..................................',
      '.............l.....................j............',
      '............lll....................j............',
      '............lll....................j............',
      '........lllllllllll...............jjj...........',
      '............lll...................jjj...........',
      '............lll...............jjjjjjjjjjj.......',
      '.............l....................jjj...........',
      '.............l....................jjj...........',
      '.............l.....................j............',
      '...................................j............',
      '...................................j............',
      '................................................',
      '................................................',
      '............aaa..................aaa............',
      '..........aaaaaaa..............aaaaaaa..........',
      '.........aaacgcaaa............aaafifaaa.........',
      '.......aaaagggggaaaa........aaaaiiiiiaaaa.......',
      '......aaagggggggggaaa......aaaiiiiiiiiiaaa......',
      '....aaagggggggggggggaaa..aaaiiiiiiiiiiiiiaaa....',
      '....aadlcgggggggggccbaa..aahjfiiiiiiiiiffeaa....',
      '....aaddllcgggggccllbkkkkkkhhjjfiiiiiffjjeaa....',
      '....aaddddlccgccllbbbkkkkkkhhhhjffiffjjeeeaa....',
      '....aadddddllcllbbbbbaa..aahhhhhjjfjjeeeeeaa....',
      '....aaddgddddlbbbbbbbaa..aahhihhhhjeeeeeeeaa....',
      '....aaddgdddddbbbbbbbaa..aahhihhhhheeeeeeeaa....',
      '....aaddgdddddbbbbbbbaa..aahhihhhhheeeeeeeaa....',
      '....aaddgdddddbbbbbbbaa..aahhihhhhheeeeeeeaa....',
      '....aaddgdddddbbbbbbbaa..aahhihhhhheeeeeeeaa....',
      '....aaddgdddddbbbbbbbaa..aahhihhhhheeeeeeeaa....',
      '....aadddggdddbbbbbbbaa..aahhhiihhheeeeeeeaa....',
      '....aaaadddgddbbbbbcaaa..aaaahhhihheeeeefaaa....',
      '.......aaaddddbbbbaaaa......aaahhhheeeeaaaa.....',
      '.........aadddbbcaaa..........aahhheefaaa.......',
      '..........aaadbaaaa............aaaheaaaa........',
      '............aaaaa................aaaaa..........',
      '..............aa...................aa...........',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x291f3f, 'b': 0x355278, 'c': 0x48769e, 'd': 0x6595e0, 'e': 0x663f84, 'f': 0x6b4496, 'g': 0x8cdbed, 'h': 0xa86cf2, 'i': 0xd2a3ff, 'j': 0xf4ddff, 'k': 0xffcf70, 'l': 0xfff0c8 },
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
      // Another intention in the same volley may have just placed a block around this projectile.
      // In that case the DDA starts inside it (zero normal). Recover the entry face by tracing
      // backwards along this projectile's velocity to the first boundary of the hit cell.
      let { nx, ny, nz } = e;
      if (e.block && nx === 0 && ny === 0 && nz === 0) {
        const axes = [
          { d: e.vx, p: e.x, cell: cx, axis: 0 },
          { d: e.vy, p: e.y, cell: cy, axis: 1 },
          { d: e.vz, p: e.z, cell: cz, axis: 2 },
        ].filter(a => a.d !== 0).map(a => ({
          ...a, t: Math.max(0, (a.p - (a.d > 0 ? a.cell : a.cell + 1)) / a.d),
        })).sort((a, b) => a.t - b.t);
        if (!axes.length) return;
        const face = -Math.sign(axes[0].d);
        if (axes[0].axis === 0) nx = face;
        else if (axes[0].axis === 1) ny = face;
        else nz = face;
      }
      const m = api.materialAt(cx, cy, cz);
      if (m && api.placeBlock(cx + nx, cy + ny, cz + nz, m, 'affirmation')) e.intent.tags.add(COPIED);
    }, { id: 'copy', priority: 200 }),
  ],
});
