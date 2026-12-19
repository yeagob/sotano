// HUD glyphs as pixel strings (docs/art/DECISIONS.md §10.2): hearts, the bomb seed and the
// key with an eye. Drawn by `hudIconUrl` from palette tokens; no SVG, no hex.

import type { PalToken } from './palette';
import type { Polarity } from '../combat/polarity';

export interface HudIcon { rows: string[]; palette: Record<string, PalToken> }

/**
 * The loaded intention's glyph for a polarity: the gold bead for the good one, the charred bead for the bad one.
 * The one mapping both the PC mark (#polarity, hud.ts) and the phone's fire button (touch.ts) draw from, so the
 * two always show the same pixels (owner, 2026-11-28; DECISIONS §14.1).
 */
export function intentGlyph(polarity: Polarity): 'intentPositive' | 'intentNegative' {
  return polarity === 'positive' ? 'intentPositive' : 'intentNegative';
}

const HEART_ROWS = [
  '.ooo...ooo.',
  'offfo.offfo',
  'ofhffoffffo',
  'offfffffffo',
  'offfffffffo',
  '.offfffffo.',
  '..offffdo..',
  '...offdo...',
  '....odo....',
  '.....o.....',
];

// A short bent fuse above a round, split shell. The same silhouette survives a polarity change.
const BOMB_ROWS = [
  '........ce..',
  '.......ed...',
  '.....oooo...',
  '....obbo....',
  '...ohhbbo...',
  '..ohhbscbo..',
  '.ohbbscbbdo.',
  '.ohbbbsccdo.',
  '.obbbbscbdo.',
  '..obbbscdo..',
  '...oddddo...',
  '....oooo....',
];

export const HUD_ICONS = {
  /** A full heart: life is the only red. */
  heart: { rows: HEART_ROWS, palette: { o: 'ink.void', f: 'life.heart', h: 'bone.paper', d: 'life.dark' } },
  /** An empty container. */
  heartEmpty: { rows: HEART_ROWS, palette: { o: 'ink.void', f: 'life.empty', h: 'life.rim', d: 'life.rim' } },
  /** A blue heart: the red heart's shape in ultramarine; once spent it does not come back. */
  heartBlue: { rows: HEART_ROWS, palette: { o: 'ink.void', f: 'heart.blue.base', h: 'bone.paper', d: 'heart.blue.dark' } },
  /** A black heart: the red heart's shape in soot-black; once spent it does not come back (issue #154). */
  heartBlack: { rows: HEART_ROWS, palette: { o: 'ink.void', f: 'heart.black.base', h: 'bone.paper', d: 'heart.black.dark' } },
  /** A stone heart: warm grey with a gold crack of kintsugi, light coming through the stone. */
  heartStone: {
    rows: [
      '.ooo...ooo.',
      'ohhfo.offfo',
      'ohfffoffffo',
      'ofgffcffffo',
      'offggffgfdo',
      '.offfggfdo.',
      '..offgfdo..',
      '...ofgdo...',
      '....odo....',
      '.....o.....',
    ],
    palette: { o: 'ink.void', f: 'heart.stone.base', h: 'heart.stone.hi', d: 'heart.stone.dark', g: 'light.gold', c: 'light.core' },
  },
  /** A blood heart: a crimson heart with a red heart inside it, the one that keeps beating. */
  heartBlood: {
    rows: [
      '.ooo...ooo.',
      'offfo.offfo',
      'ofhffoffffo',
      'offrrfrrffo',
      'offrrrrrfdo',
      '.offrrrfdo.',
      '..offrfdo..',
      '...offdo...',
      '....odo....',
      '.....o.....',
    ],
    palette: { o: 'ink.void', f: 'heart.blood.base', h: 'life.heart', r: 'life.heart', d: 'life.dark' },
  },
  /** A star heart: gold, with a five-pointed star of white light at its centre (a filled star, never a pentagram). */
  heartStar: {
    rows: [
      '.ooo...ooo.',
      'ohhfo.offfo',
      'ohfffoffffo',
      'offffsffffo',
      'offsssssfdo',
      '.offsssfdo.',
      '..ofsfsdo..',
      '...offdo...',
      '....odo....',
      '.....o.....',
    ],
    palette: { o: 'ink.void', f: 'light.ember', h: 'light.gold', s: 'light.core', d: 'light.dusk' },
  },
  /** A berserker heart: obsidian with a white-hot core, its rim and veins already burning. */
  heartBerserker: {
    rows: [
      '.eee...eee.',
      'ebgbe.ebbbe',
      'egbebebebbe',
      'ebbbyyybbbe',
      'eeeyycyyeee',
      '.ebbyyybbe.',
      '..ebebebe..',
      '...ebbbe...',
      '....ebe....',
      '.....e.....',
    ],
    palette: { e: 'heart.berserker.ember', b: 'mat.obsidian.dark', g: 'mat.obsidian.hi', y: 'light.hot', c: 'light.core' },
  },
  seed: {
    rows: BOMB_ROWS,
    palette: { o: 'bone.faded', b: 'mat.seed.base', h: 'mat.seed.hi', d: 'mat.seed.dark', e: 'light.ember', s: 'light.dusk', c: 'light.core' },
  },
  /** The white seed: the bomb of a positive intention (a bomb placed at positive polarity is white, DECISIONS §7.8). */
  seedLove: {
    rows: BOMB_ROWS,
    palette: { o: 'ink.void', b: 'bone.paper', h: 'light.core', d: 'bone.dim', e: 'light.hot', s: 'light.hot', c: 'light.core' },
  },
  /** The loaded intention, positive: a bead of light, a gold shell round a white core in an ember halo (the intention's own look, §14.1). */
  intentPositive: {
    rows: [
      '...oooo...',
      '..oeeeeo..',
      '.oeeggeeo.',
      'oeeggggeeo',
      'oeggccggeo',
      'oeggccggeo',
      'oeeggggeeo',
      '.oeeggeeo.',
      '..oeeeeo..',
      '...oooo...',
    ],
    palette: { o: 'ink.void', e: 'light.ember', g: 'light.gold', c: 'light.core' },
  },
  /** The loaded intention, negative: the same bead, its light charred to ash with a banked ember core and a dusk halo. */
  intentNegative: {
    rows: [
      '...oooo...',
      '..oddddo..',
      '.oddaaddo.',
      'oddaaaaddo',
      'oddaeeaddo',
      'oddaeeaddo',
      'oddaaaaddo',
      '.oddaaddo.',
      '..oddddo..',
      '...oooo...',
    ],
    palette: { o: 'ink.void', d: 'light.dusk', a: 'ink.ash', e: 'light.ember' },
  },
  /** A key with an eye in its bow: an insight. */
  key: {
    rows: [
      '...oooooo...',
      '..ohhggggo..',
      '.ohggooggso.',
      '.ohgohhogso.',
      '.oggsoogsso.',
      '..ogggggso..',
      '...oggsso...',
      '....ogsooo..',
      '....ogggggo.',
      '....ogsooo..',
      '....ogsggo..',
      '....oooooo..',
    ],
    palette: { o: 'ink.void', g: 'light.gold', h: 'light.core', s: 'brass.base' },
  },
  /** A breath: a bubble of air, the foam of the water with a glint (never red: it is not life). */
  bubble: {
    rows: [
      '..oooo..',
      '.offffo.',
      'ofhhfffo',
      'ofhffffo',
      'offffsfo',
      'offfssfo',
      '.offffo.',
      '..oooo..',
    ],
    palette: { o: 'el.water.body', f: 'el.water.surface', h: 'el.water.foam', s: 'el.water.body' },
  },
  /** A breath used up: an empty ring. */
  bubbleEmpty: {
    rows: [
      '..oooo..',
      '.o....o.',
      'o......o',
      'o......o',
      'o......o',
      'o......o',
      '.o....o.',
      '..oooo..',
    ],
    palette: { o: 'el.water.body' },
  },
  touchJump: {
    rows: [
      '.....oo.....',
      '....opdo....',
      '...oppddo...',
      '..opppdddo..',
      '.oppppddddo.',
      'opppppdddddo',
      'ooooppddoooo',
      '...oppddo...',
      '...oppddo...',
      '...oppddo...',
      '...offffo...',
      '...oooooo...',
    ],
    palette: { o: 'ink.void', p: 'bone.paper', d: 'bone.dim', f: 'bone.faded' },
  },
  touchDrink: {
    rows: [
      '............',
      '....oooo....',
      '.....oo.....',
      '.....oo.....',
      '....oggo....',
      '...ogllgo...',
      '..ogllllgo..',
      '..ogllllgo..',
      '..ogllllgo..',
      '...oggggo...',
      '....oooo....',
      '............',
    ],
    palette: { o: 'ink.void', g: 'bone.paper', l: 'living.glow' },
  },
  touchThrow: {
    rows: [
      '............',
      '............',
      '.....ooooooo',
      '.ooooohhhhho',
      '.offoobbbbdo',
      'oooooobbbbdo',
      'offfoobbbbdo',
      'oooooobbbbdo',
      '.offoobbbbdo',
      '.ooooooooooo',
      '............',
      '............',
    ],
    palette: { o: 'ink.void', f: 'bone.dim', h: 'mat.crate.hi', b: 'mat.crate.base', d: 'mat.crate.dark' },
  },
  // Tender la mano (#1076): the use button while the hook can bite (a hook on its rope), and while a rope is out (the
  // rope cut, with the cut's cross). PROVISIONAL art until the gallery gate (sotano-art).
  touchHook: {
    rows: [
      '.....ooo....',
      '....offfo...',
      '....ofoofo..',
      '.....o.ofo..',
      '.......ofo..',
      '......ofo...',
      '.....oro....',
      '....oro.....',
      '...oro......',
      '..oro.......',
      '.oro........',
      '.oo.........',
    ],
    palette: { o: 'ink.void', f: 'bone.dim', r: 'copper.base' },
  },
  touchHookCut: {
    rows: [
      '.....ooo....',
      '....offfo...',
      '....ofoofo..',
      '.....o.ofo..',
      '.......ofo..',
      '......ofo...',
      '.....oro....',
      '............',
      '.ff...ff....',
      '..ff.ff.....',
      '...fff......',
      '..ff.ff.....',
    ],
    palette: { o: 'ink.void', f: 'bone.paper', r: 'copper.base' },
  },
  touchInventory: {
    rows: [
      'oooooooooooo',
      'oppppooppppo',
      'opkkdoopkkdo',
      'opkkdoopkkdo',
      'oddddooddddo',
      'oooooooooooo',
      'oooooooooooo',
      'oppppooppppo',
      'opkkdoopkkdo',
      'opkkdoopkkdo',
      'oddddooddddo',
      'oooooooooooo',
    ],
    palette: { o: 'ink.void', p: 'bone.paper', d: 'bone.dim', k: 'ink.ash' },
  },
  /** The achievement medal: a gold disc with a light.core glint (the achievement notice's mark, issue #191). Gold is the light and the repair. */
  // Kairos: a clock face with its hands held still (a placeholder until the art gate, sotano-art)
  touchMiracle: {
    rows: [
      '....oooo....',
      '..oggggggo..',
      '.oggggggggo.',
      '.ogggghhggo.',
      '.ogggghhggo.',
      '.ogggggggggo',
      'ooggggggggoo',
      'ogggggggggo.',
      '.oggggggggo.',
      '.ogggggggggo',
      '..oggggggo..',
      '....oooo....',
    ],
    palette: { o: 'ink.void', g: 'light.gold', h: 'bone.paper' },
  },
  achievement: {
    rows: [
      '..oooooo..',
      '.ogggggggo',
      'oggggggggo',
      'oghgggggdo',
      'oghggggggo',
      'ogggggggdo',
      'ogggggggdo',
      'oggggggddo',
      '.ogggddo..',
      '..oooooo..',
    ],
    palette: { o: 'ink.void', g: 'light.gold', h: 'light.core', d: 'light.dusk' },
  },
} satisfies Record<string, HudIcon>;
