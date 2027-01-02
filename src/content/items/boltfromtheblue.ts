import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

// Insight strikes all at once and lights everything around it: when your bomb goes off, lightning
// finds the nearest projections around the blast and arcs to them, with the blast's own polarity.
export default defineItem({
  id: 'boltfromtheblue',
  name: 'Receiving Insight',
  description: "Sometimes a certainty arrives all at once. You don’t know where it comes from, but it feels true",
  effect: 'Bombs reach up to 4 projections within the blast radius + 3 blocks. Red rays deal 6 damage; white rays build trust or heal allies. With no targets, four harmless rays light the room.',
  copyEffects: ['2 more rays per bomb, and every ray gains 2 force.'],
  pools: { treasure: 1 },
  tags: ['crown', 'mind', 'explosive', 'bomb', 'lightning'],
  color: pal('path.mind.glow'),
  quality: 3,
  maxCopies: 2,
  icon: {
    rows: [
      '................................................',
      '....................bbbbbb......................',
      '....................bkkkkb......................',
      '....................bkmmkb......................',
      '....................bkmmkb......................',
      '....................bkmmkbb.....................',
      '....................bkmmkkbb....................',
      '....................bkkmmkkbbb..................',
      '....................bbkkkmkkkbb.................',
      '.....................bbbkkmmkkbb................',
      '.......................bbkmmmkkb................',
      '......................bbkkmmkkbb................',
      '....................bcccccckkbb.................',
      '..................cccffffffccc..................',
      '.................ccffffffffffcc.................',
      '................cfffhhhhhhhhfffc................',
      '.........bbb...cfffhhhhhhhhhhfffc...............',
      '........bbkbb.cffhhhhiiiiiihhhhffc..............',
      '.......bbkkkbccffhhiiiiiiiiiihhffcc.............',
      '.......bkkmkkcffhhiiilllllliiihhffa.............',
      '......bbkmmmkcfhhhiilllllllliihhedab...bbbbbbbb.',
      '.....bbkkmmmcffhhiillllllllljiieedda..bbkkkkkkb.',
      '.bbbbbkkmkkkcffhhiillllllljjjggeeddab.bkkmmmmkb.',
      '.bkkkkkmkkbkcffhhiilllllljjjjggeeddabbbkmmmmmkb.',
      '.bkmmmmmkbbbcffhhiilllljjjjjjggeeddakbkkmkkkkkb.',
      '.bkmmmmkkb.bcffhhiillljjjjjjjggeeddakkkmkkbbbbb.',
      '.bkkkkkkbb..cffhhiiljjjjjjjjjggeeddammmkkbb.....',
      '.bbbbbbbb...bcfhhhiijjjjjjjjggeeedakmmmkbb......',
      '.............cffhhiigjjjjjjgggeeddakkmkkb.......',
      '.............ccffhhggggggggggeeddaabkkkbb.......',
      '..............cffeeeeggggggeeeedda.bbkbb........',
      '...............adddeeeeeeeeeeddda...bbb.........',
      '................adddeeeeeeeeddda................',
      '.................aaddddddddddaa.................',
      '..................aaaddddddaaa..................',
      '.................bbkkaaaaaab....................',
      '................bbkkmmkkbb......................',
      '................bkkmmmkbb.......................',
      '................bbkkmmkkbbb.....................',
      '.................bbkkkmkkkbb....................',
      '..................bbbkkmmkkb....................',
      '....................bbkkmmkb....................',
      '.....................bbkmmkb....................',
      '......................bkmmkb....................',
      '......................bkmmkb....................',
      '......................bkkkkb....................',
      '......................bbbbbb....................',
      '................................................',
    ],
    palette: { 'a': 0x994421, 'b': 0xaf865b, 'c': 0xdc6c24, 'd': 0xe76b25, 'e': 0xf98429, 'f': 0xff9b30, 'g': 0xffaf36, 'h': 0xffb440, 'i': 0xffd365, 'j': 0xffe58f, 'k': 0xffebb8, 'l': 0xfff0ae, 'm': 0xffffff },
  },
  hooks: [
    hook('bombBlast', (e, api) => {
      if (e.acted.has('boltfromtheblue')) return;
      e.acted.add('boltfromtheblue');
      const { x, y, z, radius, polarity } = e;
      const bonus = 2 * (api.copies() - 1), branched = bonus > 0;
      // the arcs run at the end of the frame, outside the blast that set them off
      api.defer(() => {
        const hit: number[] = [];
        for (let n = 0; n < 4 + bonus; n++) {
          const t = api.nearestProjection(x, y, z, radius + 3, hit, polarity === 'positive');
          if (!t) break;
          hit.push(t.id);
          api.arc(x, y, z, t.id, 6 + bonus, 'boltfromtheblue', polarity, branched);
        }
        if (!hit.length) api.insightFan?.(x, y, z, radius, polarity, branched);
      });
    }, { id: 'arc', priority: 200 }),
  ],
});
