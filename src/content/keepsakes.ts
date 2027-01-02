import { CHAKRA_THRESHOLD, CHAKRAS, chakrasOf, KUNDALINI_ITEM, type ChakraId } from './chakras';
import type { PalToken } from './palette';

export type KeepsakePlace = 'hang' | 'float' | 'worn';

export const KEEPSAKE_ROOM = 3;
export const BEADS_PER_CORD = 12;
export const CORDS = 3;

export const KEEPSAKE_INK: Readonly<Record<string, PalToken>> = {
  W: 'bone.paper', P: 'bone.dim', K: 'ink.ash',
  O: 'mat.crate.hi', o: 'mat.crate.base',
  S: 'iron.hi', s: 'iron.base',
  L: 'mat.leaf.hi', l: 'mat.leaf.base',
  C: 'copper.hi', c: 'copper.base',
  B: 'brass.hi', b: 'brass.base',
  Y: 'light.gold', H: 'light.hot',
};
export const KEEPSAKE_LIT: ReadonlySet<string> = new Set(['Y', 'H', '*']);

export const HANGING = {
  feather: ['...W.', '..WW.', '.gWW.', '.ggW.', '.agg.', '.aag.', '.dag.', '.da..', '.d...', '.d...'],
  bell: ['..b..', '.BBb.', '.BBb.', '.BBb.', 'BBBbb', '..K..', '..Y..'],
  bundle: ['..a.a..', '...a...', '..ada..', '.aagad.', 'aaggaad', 'aagaaad', '.aaadd.'],
  cup: ['.P...P.', '..P.P..', 'WWWWW..', 'aaaaaWW', 'WWWWW.W', 'WWWWWW.', '.PPP...'],
  bowl: ['..L.C..', 'OoOoOoO', 'OOOOOOo', '.OOOOo.', '..ooo..'],
  drop: ['..g..', '..g..', '.aga.', '.aaa.', 'agaaa', 'agaad', '.aad.'],
  fruit: ['..oLL.', '..oL..', '.aaaa.', 'aggaaa', 'agaaad', 'aaaadd', '.addd.'],
  moon: ['..HH..', '.HH...', 'HH....', 'HH....', 'HHH..H', '.HHHH.', '..HH..'],
  shell: ['..WWW..', '.WPPPW.', 'WPWWPPW', 'WPWPWPW', 'WPPPWPW', '.WWWWPW', 'PPPPPPP'],
  compass: ['..bBb..', '.bWWWb.', 'bWWaWWb', 'BWWaWWB', 'bWWKWWb', '.bWKWb.', '..bBb..'],
  chain: ['.S.', 'S.S', 'S.s', '.s.', '.a.', 'a.a', 'a.d', '.d.', '.S.', 'S.S', 'S.s', '.s.'],
  hourglass: ['OOOOO', '.PHP.', '.HHH.', '..H..', '..H..', '.PHP.', '.HHH.', 'OOOOO'],
  sprout: ['LL..LL', '.LLLL.', '..ll..', '..l...', '.oOo..', 'ooOoo.', '.ooo..'],
  flask: ['..O..', '..P..', '..P..', '.PWP.', 'PgggP', 'PaagP', '.PPP.'],
  lantern: ['.KKK.', 'K.K.K', 'KKKKK', 'KHHHK', 'KHYHK', 'KHHHK', 'KKKKK'],
  bread: ['.CCCC.', 'CCOCOC', 'COCOCC', 'cCCCCc', '.cccc.'],
  knot: ['a...g', '.a.g.', '..g..', '.g.a.', 'g...a', 'g...a', '.ggaa', '..g..', '.a.g.', 'a...g'],
  wheat: ['..H..', '.BHB.', 'B.H.B', '.BHB.', 'B.H.B', '.BbB.', '..b..', '..b..', '..b..'],
  blade: ['..B..', '..B..', '.BBB.', '..S..', '..Ss.', '..Ss.', '..Ss.', '..Ss.', '...s.'],
  frame: ['OOOOOOO', 'O.....o', 'O..g..o', 'O.gag.o', 'O..g..o', 'O.....o', 'ooooooo'],
  fork: ['S...S', 'S...S', 'S...S', 'S...S', '.SSS.', '..s..', '..s..', '..a..'],
  key: ['.BBB.', '.B.B.', '.BBB.', '..B..', '..B..', '..BB.', '..B..', '..BB.'],
  mushroom: ['..WWW..', '.WPWPW.', 'WPWPWPW', 'PWPWPWP', '.P.W.P.', '...W...', '...W...'],
  triad: ['...*...', '..aaa..', '...a...', '..a.a..', '*a...a*', 'aaa.aaa', '.a...a.'],
  clover: ['.LL.LL.', 'LLLLLLL', '.LLlLL.', '..lLl..', '.LLLLL.', '..LLL..', '...l...', '...l...'],
  lotus: ['...g...', '..gag..', 'g.aaa.g', 'agaaaga', '.aaaaa.', '..ddd..'],
  pendulum: ['..K..', '..K..', '.aga.', '.aga.', '.aaa.', '..a..', '..d..'],
} as const satisfies Record<string, readonly string[]>;

export const FLOATING = {
  cube: ['.aaaa.', 'agggga', 'ag**ga', 'ag**ga', 'agggga', '.aaaa.'],
  bolt: ['...**', '..**.', '.**..', '****.', '..**.', '.**..', '**...'],
  brush: ['.....W', '....WO', '...Oo.', '..Oo..', '.sS...', 'aas...', 'ga....'],
  bubble: ['.ggg.', 'g..*g', 'g...g', 'g...g', '.ggg.'],
  star: ['...*...', '...*...', '..*Y*..', '**YYY**', '..*Y*..', '...*...', '...*...'],
  flame: ['..H..', '..HH.', '.HHH.', '.HYH.', 'HYYYH', 'HYWYH', '.HYH.'],
  heart: ['.gg.gg.', 'g**gaaa', 'g*aaaaa', '.aaaad.', '..aad..', '...d...'],
  petal: ['...gg.', '..gga.', '.ggaa.', '.gaad.', 'gaad..', '.d....'],
  constel: ['*....K*', 'K...K.K', '.K*K..K', '.K....*', 'K......', '*......'],
  butterfly: ['gg...gg', 'gaa.aag', 'gaaKaag', '.aaKaa.', '.daKad.', 'dd.K.dd'],
  page: ['WWWWW.', 'WKKKWW', 'WWWWWW', 'WKKKKW', 'WWWWWW', 'WKKWWW', 'WWWWWW'],
  letter: ['WWWWWWWW', 'WPWWWWPW', 'WWPWWPWW', 'WWWaaWWW', 'WWWaaWWW', 'PPPPPPPP'],
  bird: ['W.......', 'PWW...W.', '.PWWWWWg', '..PWWWP.', '...PWP..', '....P...'],
  book: ['aaaaaaa', 'aggggad', 'aaaaaad', 'aagaaad', 'aaaaaad', 'WWWWWWd', 'ddddddd'],
  orbs: ['.WWW...', 'WWWWW..', 'WWWWWKK', '.WWWKKK', '...KKKK', '....KK.'],
  eye: ['..aaaaa..', '.aWWWWWa.', 'aWWg*gWWa', '.aWWWWWa.', '..aaaaa..'],
  breath: ['.ggggg..', 'g.....g.', '..ggg.g.', '.g..g.g.', '.g....g.', '..gggg..'],
  crystal: ['..g..', '.gga.', '.g*a.', 'gg*aa', 'gg*ad', '.gad.', '.gad.', '..d..'],
  photo: ['WWWWWWW', 'WaaaaaW', 'WaHaaaW', 'WaaLLaW', 'WLLLLLW', 'WWWWWWW', 'WWWWWWW'],
  ripple: ['..ggg..', '.g...g.', 'g.***.g', 'g.*.*.g', 'g.***.g', '.g...g.', '..ggg..'],
  leaf: ['....LL.', '..LLLl.', '.LLlLl.', '.LlLl..', 'LlLl...', 'ol.....'],
} as const satisfies Record<string, readonly string[]>;

export const WORN = ['band', 'braid', 'wrap', 'ring', 'thread', 'vine', 'seam', 'ember', 'plate', 'serpent'] as const;
export type WornForm = typeof WORN[number];
export const WORN_SPOT: Readonly<Record<WornForm, string>> = {
  band: 'wrist', braid: 'wrist', wrap: 'wrist', ring: 'finger', thread: 'finger',
  vine: 'back', seam: 'back', ember: 'knuckles', plate: 'cuff', serpent: 'cuff',
};
export type HangingForm = keyof typeof HANGING;
export type FloatingForm = keyof typeof FLOATING;

export type Keepsake =
  | { readonly place: 'hang'; readonly form: HangingForm }
  | { readonly place: 'float'; readonly form: FloatingForm }
  | { readonly place: 'worn'; readonly form: WornForm };

const hang = (form: HangingForm): Keepsake => ({ place: 'hang', form });
const float = (form: FloatingForm): Keepsake => ({ place: 'float', form });
const worn = (form: WornForm): Keepsake => ({ place: 'worn', form });

export const KEEPSAKES: Readonly<Record<string, Keepsake>> = {
  balasana: worn('wrap'), boxbreathing: float('cube'), discharge: float('bolt'), 'double-jump': hang('feather'),
  'triple-jump': hang('feather'), 'wall-jump': worn('wrap'), 'wall-slide': float('leaf'), 'ledge-grab': worn('wrap'),
  fartlek: hang('bell'), furoshiki: hang('bundle'), grounding: worn('vine'), harahachibu: hang('bowl'),
  herbalism: hang('drop'), irimi: worn('band'), 'lend-a-hand': worn('braid'), mindfuleating: hang('fruit'),
  nourishment: hang('fruit'), sleephygiene: hang('moon'), stretch: worn('band'), 'walk-slow': hang('shell'),
  freediving: float('ripple'), journey: hang('compass'), kundalini: worn('serpent'),
  arttherapy: float('brush'), bilateral: hang('bell'), bounceback: float('bubble'), habitstack: hang('chain'),
  kaizen: hang('hourglass'), mindset: hang('sprout'), selfefficacy: float('star'), selfreliance: worn('ring'),
  stoic: worn('band'),
  controlledburn: float('flame'), distillation: hang('flask'), firewalking: worn('ember'), kindling: float('flame'),
  spagyric: hang('flask'), tummo: worn('ember'), waymark: hang('lantern'),
  acceptance: float('heart'), breakingbread: hang('bread'), catharsis: float('petal'), constellation: float('constel'),
  exposure: float('butterfly'), forgiveness: worn('seam'), friendship: hang('knot'), grace: hang('wheat'),
  gratitude: float('page'), kinship: worn('braid'), 'menders-thread': worn('thread'), nothingpersonal: hang('feather'),
  omens: float('bird'), posttraumatic: worn('seam'), pressurevalve: float('bubble'), rapport: float('bolt'),
  selfcompassion: float('heart'), thinkwaitfast: hang('knot'),
  affirmation: float('star'), apprenticeship: float('book'), 'art-of-nourishment': float('book'),
  bookofsecrets: float('book'), dialectic: float('orbs'), eyecontact: float('eye'), kiai: float('breath'),
  occamsrazor: hang('blade'), reframing: hang('frame'), resonance: hang('fork'), 'self-distancing': hang('frame'),
  senecaletters: float('letter'), socratic: hang('key'), thoughtstopping: hang('hourglass'),
  ahamoment: float('crystal'), chunking: float('constel'), deepfocus: worn('ring'), dualprocess: float('orbs'),
  flow: float('ripple'), 'instant-camera': float('photo'), lionsmane: hang('mushroom'), manthinketh: float('crystal'),
  prescience: float('eye'), ruleofthree: hang('triad'), secondbrain: float('page'), triangulation: hang('triad'),
  visualization: float('crystal'), dowsing: hang('pendulum'),
  boltfromtheblue: float('bolt'), drlauncher: float('book'), 'guarding-the-centre': worn('ring'),
  kairos: hang('hourglass'), 'like-water': float('ripple'), luciddream: hang('moon'), meditations: hang('lotus'),
  prometheus: float('flame'), satori: hang('lotus'), serendipity: hang('clover'), shield: worn('plate'),
  solvecoagula: float('orbs'), spiralgrowth: worn('vine'), taoteching: float('leaf'), teaceremony: hang('cup'),
  teachers: hang('lantern'),
};

export interface HeldPractice {
  readonly uid: number;
  readonly def: { readonly id: string; readonly tags?: readonly string[]; readonly harmful?: true };
}

export interface Bead { readonly chakra: ChakraId | null; readonly dull: boolean }
export interface KeepsakeView { readonly id: string; readonly keepsake: Keepsake; readonly chakra: ChakraId | null }

export interface ProgressLook {
  readonly path: ChakraId | 'all' | null;
  readonly depth: number;
  readonly grown: Readonly<Record<ChakraId, number>>;
  readonly beads: readonly Bead[];
  readonly keepsakes: readonly KeepsakeView[];
}

const primary = (tags: readonly string[] | undefined) => chakrasOf({ tags })[0] ?? null;

export function progressLook(held: readonly HeldPractice[]): ProgressLook {
  const grown = Object.fromEntries(CHAKRAS.map(c => [c, 0])) as Record<ChakraId, number>;
  let path: ChakraId | 'all' | null = null, depth = 0;
  const grow = (c: ChakraId) => {
    grown[c]++;
    if (grown[c] > depth) { depth = grown[c]; path = c; }
  };
  const beads: Bead[] = [];
  let serpent = false;
  for (const { def } of held) {
    beads.push({ chakra: primary(def.tags), dull: !!def.harmful });
    if (def.harmful) continue;
    if (def.id !== KUNDALINI_ITEM) chakrasOf(def).forEach(grow);
    else if (!serpent) { serpent = true; CHAKRAS.forEach(grow); }
  }
  if (CHAKRAS.every(c => grown[c] >= CHAKRA_THRESHOLD)) path = 'all';

  const room: Record<KeepsakePlace, number> = { hang: KEEPSAKE_ROOM, float: KEEPSAKE_ROOM, worn: KEEPSAKE_ROOM };
  const seen = new Set<string>();
  const keepsakes: KeepsakeView[] = [];
  for (let i = held.length - 1; i >= 0; i--) {
    const { def } = held[i]!, keepsake = def.harmful ? undefined : KEEPSAKES[def.id];
    if (!keepsake || room[keepsake.place] === 0) continue;
    const spot = keepsake.place === 'worn' ? WORN_SPOT[keepsake.form] : keepsake.form;
    if (seen.has(spot)) continue;
    seen.add(spot);
    room[keepsake.place]--;
    keepsakes.unshift({ id: def.id, keepsake, chakra: primary(def.tags) });
  }
  return { path, depth: Math.min(CHAKRA_THRESHOLD, depth), grown, beads: beads.slice(-BEADS_PER_CORD * CORDS), keepsakes };
}

export function progressKey(held: readonly HeldPractice[]): string {
  let key = '';
  for (const it of held) key += it.uid + ':' + it.def.id + ' ';
  return key;
}
