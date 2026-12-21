// Projection parts (docs/design/built/projections/PARTS.md). The silhouette identifies the kind.
import type { ItemIcon } from '../items/types';
import { pal } from './palette';
import type { PartKind } from './parts';
import type { PartFamily } from './patterns';

type Family = Exclude<PartKind, 'essence'>;
const FAMILY_ROWS: Record<Family, string[]> = {
  flesh: [
    '............',
    '............',
    '...mmmmmm...',
    '..mbwwbbbm..',
    '..mbbbbbdm..',
    '..mbbbdddm..',
    '.mbwwbbbbbm.',
    '.mbbbbbbbdm.',
    '.mbbbbbdddm.',
    '.mddddddddm.',
    '..mmmmmmmm..',
    '............',
  ],
  mind: [
    '............',
    '.mm......mm.',
    '.bwm....mbb.',
    '.mbwm..mbbm.',
    '..mbwmmbbm..',
    '...mbbbbm...',
    '....mbbm....',
    '....mbdm....',
    '.....mbdm...',
    '.....mbdm...',
    '......mm....',
    '............',
  ],
  heart: [
    '............',
    '............',
    '..mmm..mmm..',
    '.mbwbmmbbbm.',
    '.mbwbbbbbdm.',
    '.mbbbbbbbdm.',
    '..mbbbbbdm..',
    '...mbbbdm...',
    '....mbdm....',
    '.....mm.....',
    '............',
    '............',
  ],
};

const cold = { m: pal('cold.deep'), d: pal('cold.dim'), b: pal('cold.body'), w: pal('cold.white') };
const paper = { m: pal('ink.ash'), d: pal('paper.dark'), b: pal('paper.base'), w: pal('paper.hi') };
const muted = { ...cold, b: pal('cold.rim'), w: pal('cold.body') };

function familyIcon(kind: Family, palette: ItemIcon['palette']): ItemIcon {
  return { rows: FAMILY_ROWS[kind], palette };
}

// Peaceful gifts used the original Doubt sprites. Keep them independent of projection art.
export const IMAGINATION_ICONS: Record<PartKind, ItemIcon> = {
  flesh: {
    rows: [
      '............',
      '.....rr.....',
      '.....mm.....',
      '....rwwr....',
      '...rwwwwr...',
      '..rwwwmwwr..',
      '.rwwwwdwwwm.',
      '.rwwmwwwwwm.',
      '.wwwdwwwmwm.',
      '.wwwwwmwwmm.',
      '..wwmmdwmmm.',
      '...mm..mmm..',
    ],
    palette: { d: pal('husk.doubt.hi'), m: pal('path.mind.shadow'), w: pal('cold.dim'), r: pal('cold.rim') },
  },
  heart: {
    rows: [
      '............',
      '............',
      '....bb.bb...',
      '...bwb.bbb..',
      '..bwwb.bbbm.',
      '..bwbb.bbbm.',
      '..bbbb.bbbm.',
      '..bbbb.bbmm.',
      '...bbm.bmm..',
      '....mm.mm...',
      '............',
      '............',
    ],
    palette: { w: pal('cold.white'), b: pal('cold.body'), m: pal('cold.dim') },
  },
  mind: {
    rows: [
      '............',
      '.rm.........',
      '.rm......rr.',
      '..rm....rrm.',
      '...rm..rrm..',
      '....rwwrm...',
      '.....ww.....',
      '.....rm.....',
      '.....rm.....',
      '......rm....',
      '......rm....',
      '......rm....',
    ],
    palette: { r: pal('cold.rim'), m: pal('path.mind.shadow'), w: pal('cold.white') },
  },
  essence: {
    rows: [
      '............',
      '.....ww.....',
      '.....ww..m..',
      '..m.bwwb....',
      '....bwwb.m..',
      '.m..bwwb....',
      '....bwwb..m.',
      '..m.bwwb....',
      '....bwwb.m..',
      '.m..bwwb....',
      '....bwwb....',
      '.....bb.....',
    ],
    palette: { w: pal('cold.white'), b: pal('cold.body'), m: pal('cold.dim') },
  },
};

export const PART_ICONS: Record<string, ItemIcon> = {
  'doubt.flesh': familyIcon('flesh', cold),
  'doubt.heart': familyIcon('heart', cold),
  'doubt.mind': familyIcon('mind', cold),
  'doubt.essence': IMAGINATION_ICONS.essence,
  'critic.flesh': familyIcon('flesh', paper),
  'critic.heart': familyIcon('heart', paper),
  'critic.mind': {
    rows: [
      '............',
      '.........hh.',
      '........hbh.',
      '.......hbhh.',
      '......hbhh..',
      '.....hbhh...',
      '....dbhh....',
      '...dd.......',
      '..dd........',
      '.ww..d...d..',
      '.w..d.d.d.d.',
      '...d...d....',
    ],
    palette: { h: pal('paper.hi'), b: pal('paper.base'), d: pal('paper.dark'), w: pal('cold.white') },
  },
  'critic.essence': {
    rows: [
      '............',
      '..hhhhhhd...',
      '..hb....dd..',
      '..hb....ddd.',
      '..hb.....hh.',
      '..hb.....bh.',
      '..hb.....bh.',
      '..hb.....bh.',
      '..hb.....bh.',
      '..hb.....bh.',
      '..hbbbbbbbh.',
      '..hhhhhhhhh.',
    ],
    palette: { h: pal('paper.hi'), b: pal('paper.base'), d: pal('paper.dark') },
  },
  'panic.flesh': {
    rows: [
      '............',
      '............',
      '..rrrr......',
      '.rkkkkerrrr.',
      '.rkkkkerkkk.',
      '.rkkkeerkkk.',
      '.rkkkerkkkk.',
      '.rkkkerkkkk.',
      '.rkkkeerkkk.',
      '.rkkkkerkkk.',
      '..kkkkerkkk.',
      '......rkkk..',
    ],
    palette: { k: pal('husk.panic.hi'), r: pal('cold.rim'), e: pal('captive.ember') },
  },
  'panic.heart': familyIcon('heart', muted),
  'panic.mind': familyIcon('mind', muted),
  'panic.essence': {
    rows: [
      '............',
      '.fff....fff.',
      '.f........f.',
      '.f........f.',
      '............',
      '.b..b..b..b.',
      '..ww....ww..',
      '............',
      '.....ff.....',
      '.f........f.',
      '.f........f.',
      '.fff....fff.',
    ],
    palette: { f: pal('cold.dim'), b: pal('cold.body'), w: pal('cold.white') },
  },
};

const BASE_ROWS: Record<string, string[]> = {
    flesh: [
      '............',
      '....mmmm....',
      '...mbbbbm...',
      '..mbbwwbbm..',
      '.mbbwwbbbbm.',
      '.mbbbbbbbbm.',
      '.mbbbdbbbbm.',
      '.mbbbbbbdbm.',
      '.mbbdbbbbbm.',
      '..mbbbbbbm..',
      '...mmmmmm...',
      '............'
    ],
    heart: [
      '............',
      '...mm..mm...',
      '..mbbmmbbm..',
      '..mbwbbbbm..',
      '..mbbbbbbm..',
      '...mbbbbm...',
      '....mbbm....',
      '.....mm.....',
      '............',
      '............',
      '............',
      '............'
    ],
    mind: [
      '............',
      '...mmmmmm...',
      '..mbbbbbbm..',
      '.mbbbwwbbbm.',
      '.mbbwwwwbbm.',
      '.mbbwwwwbbm.',
      '.mbbbwwbbbm.',
      '..mbbbbbbm..',
      '...mmmmmm...',
      '............',
      '............',
      '............'
    ],
    essence: [
      '.....w......',
      '....wbw.....',
      '....bwb.....',
      '...bbwbb....',
      '...bbwbb....',
      '..bbbwbbb...',
      '..bbbwbbb...',
      '.bbbbwbbbb..',
      '.dbbbwbbbd..',
      '..dddddd....',
      '............',
      '............'
    ],
};

const TONES = [
  cold, paper,
  { w: pal('husk.doubt.hi'), b: pal('husk.doubt.base'), d: pal('husk.doubt.dark'), m: pal('ink.void') },
  { w: pal('husk.panic.hi'), b: pal('husk.panic.base'), d: pal('husk.panic.dark'), m: pal('ink.void') },
];

// These named shells and threads still use their original generated art.
const namedParts = new Set([
  'avoidance.flesh', 'alarm.flesh', 'perfectionism.flesh', 'dread.flesh',
  'resentment.flesh', 'paralysis.heart',
]);
/** Named objects and hand-drawn special silhouettes keep their exact identity and art. */
export function hasSpecialPartArt(id: string): boolean {
  return namedParts.has(id) || id === 'critic.mind' || id === 'panic.flesh' ||
    id === 'critic.essence' || id === 'panic.essence' || id === 'avoidance.essence';
}

/** Reuse the game's kind silhouettes and its existing family palette. */
export function familyPartIcon(family: PartFamily, kind: PartKind): ItemIcon {
  return {
    rows: kind === 'essence' ? BASE_ROWS.essence : FAMILY_ROWS[kind],
    palette: {
      m: pal(`path.${family}.shadow`), d: pal(`path.${family}.dark`),
      b: pal(`path.${family}.base`), w: pal(`path.${family}.glow`),
    },
  };
}

const exterior = new Set(['ice-giant', 'mountain-goat', 'golden-eagle', 'harbour-ray', 'harbour-shark']);

export function bestiaryPartIcon(source: string, kind: PartKind): ItemIcon {
  let h = 0;
  for (const c of source) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const index = h % TONES.length;
  if (kind !== 'essence' && !exterior.has(source) && !namedParts.has(`${source}.${kind}`)) {
    // Both dark husk ramps disappear on the hand panel. Preserve their quieter tone with a cold rim.
    return familyIcon(kind, index < 2 ? TONES[index] : muted);
  }
  return { rows: BASE_ROWS[kind], palette: TONES[index] };
}
