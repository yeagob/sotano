import { pal } from '../palette';
import { mat } from '../materials';
import { defineItem, hook } from '../../items/types';

// Every held copy installs a hook, but a single impact must produce only one explosion.
const handledImpacts = new WeakSet<object>();

/** Cube tag: explodes on its next hard impact. */
export const VOLATILE = 'volatile';
/** Polarity is captured when the block is thrown (or kicked by Somatic Release). */
export const VOLATILE_POSITIVE = 'volatile-positive';

export default defineItem({
  id: 'catharsis',
  name: 'Symbolic Act',
  description: 'A symbolic act reaches where words cannot.',
  effect: 'Blocks you throw explode on impact with the same effects as your bombs. Each copy lets you throw blocks farther and adds 10% to the blast\'s force and radius.',
  pools: { treasure: 1 },
  tags: ['heart', 'emotion', 'blocks', 'explosive'],
  color: pal('path.emotion.glow'),
  quality: 3,
  icon: {
    rows: [
      '................................................',
      '................................................',
      '......................gmg.......................',
      '......................gmg.......................',
      '......................gmg.......................',
      '......................gmg.................g.....',
      '......g...............gmg................ggm....',
      '.....mgg..............gmg...............ggmgg...',
      '....ggmgg..............................ggmgg....',
      '.....ggmmgg..........................ggmmgg.....',
      '......gggmgg..........aaa...........ggmgg.......',
      '........ggmgg.......aalllaa........ggmgg........',
      '.........ggm......aalllllllaa.......mgg.........',
      '..........g.....aannaalllaanna.......g..........',
      '..............aannnnnnaaannnnnaa................',
      '............aaaannnnnaamaannnnnaaa..............',
      '..........aaammmaannammmmaannaammmaa............',
      '.........aammmmmmmaammmmmmmaammmmmmmaa..........',
      '.........aiaammmaajjaammmaajjaammmaafa.......g..',
      '..g......aiiiaaajjjjjaamajjjjjjaaafffa.....gmm..',
      '..mmmggg.aiiiiaaajjjjjaaajjjjjaaaffffa..ggmmgg..',
      '..gggmmm.aiiiiakaajjaalllaajjabbaffffa..mmg.....',
      '.......g.aaiiiakkkaalllllllaabbbafffaa..g.......',
      '.........ahaaiakkkahaalllaaeabbbafaaea..........',
      '.........ahhhaakkkahhhaaaeeeabbbaaeeea..........',
      '.........ahhhhaaakahhhhaeeeeabaaaeeeea..........',
      '.........aahhhalaaahhhhaeeeeaaffaeeeaa..........',
      '.........akaahalllaahhhaeeeaafffaeaada..........',
      '.........akkkaalllaiaahaeaacafffaaddda..........',
      '.........akkkkaaalaiiiaaacccafaaadddda..........',
      '.........akkkkahaaaiiiiaccccaaccadddda..........',
      '.........aakkkahhhaaiiiacccaacccadddaa..........',
      '...........aakahhhaiaaiacaabacccadaaa...........',
      '.........g...aahhhaiiiaaabbbacccaaa...g.........',
      '........ggm....aahaiiiiabbbbaccaa....mgg........',
      '.......ggmgg.....aaiiiiabbbbaaa.....ggmgg.......',
      '.......gmgg.......aaiiiabbbaa........ggmgg......',
      '......gmgg..........aaiabaa...........ggmgg.....',
      '.....ggmg.............aaa..............ggmgg....',
      '....ggmgg...............................ggm.....',
      '.....mgg...............gmg...............g......',
      '......g................gmg......................',
      '.......................gmg......................',
      '.......................gmg......................',
      '.......................gmg......................',
      '.......................gmg......................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x211d32, 'b': 0x40baab, 'c': 0x458b88, 'd': 0x52759c, 'e': 0x84d9b0, 'f': 0x8fcbee, 'g': 0xa35f38, 'h': 0xbc4860, 'i': 0xe16d3e, 'j': 0xecaa43, 'k': 0xff7979, 'l': 0xff9652, 'm': 0xffdb70, 'n': 0xffefc7 },
  },
  causes: ['volatile'],
  stats: [{ stat: 'throw', layer: 'mul', value: 1.3 }],
  hooks: [
    // mark the cube; the explosion is a separate hook so synergies can reuse the tag
    hook('throw', e => { e.tags.add(VOLATILE); if (e.polarity === 'positive') e.tags.add(VOLATILE_POSITIVE); else e.tags.delete(VOLATILE_POSITIVE); }, { id: 'arm' }),
    // a kicked block (or one that falls on you and is kicked) keeps no throw charge. It runs before
    // the synergies' kick hooks, so Somatic Release can still arm kicks at the default priority.
    hook('kick', e => { e.tags.delete(VOLATILE); e.tags.delete(VOLATILE_POSITIVE); }, { id: 'disarm-kicks', priority: 10 }),
    hook('debrisImpact', (e, api) => {
      if (e.tags.has(VOLATILE) && !handledImpacts.has(e)) {
        handledImpacts.add(e);
        // Dirt keeps the familiar baseline. Harder cubes carry more force, with a bounded radius.
        const hp = mat(e.material).hp;
        const scale = Math.sqrt(Math.max(3, Math.min(Number.isFinite(hp) ? hp : 160, 160)) / 3);
        const actorMultiplier = Math.min(2, Math.sqrt(scale));
        const bonus = 1 + 0.1 * api.copies();
        const radius = Math.min(3, 1.8 * Math.sqrt(scale)) * bonus;
        const damage = 14 * scale * bonus;
        if (api.symbolicBomb) api.symbolicBomb(e.x, e.y, e.z, radius, damage, actorMultiplier * bonus, e.tags.has(VOLATILE_POSITIVE) ? 'positive' : 'negative');
        else api.explode(e.x, e.y, e.z, radius, damage, 'volatile', actorMultiplier * bonus);
        // the block that burst is spent: it does not survive the blast as a loose block to throw again (#407)
        e.destroy = true;
      }
    }, { id: 'explode' }),
  ],
});
