import { describe, expect, it } from 'vitest';
import friendship from '../src/content/items/friendship';
import wallJump from '../src/content/items/wall-jump';
import tao from '../src/content/items/taoteching';
import { itemText, practiceTeaching } from '../src/i18n/content';
import { locale, setLocale } from '../src/i18n';

describe('the reviewed Friendship sprite and Wall Jump wording', () => {
  it('keeps the approved smile, two slightly larger stars and clean limb pixels', () => {
    const rows = friendship.icon.rows;
    expect(rows).toHaveLength(48);
    expect(rows.every(row => row.length === 48)).toBe(true);
    expect(rows[26].slice(22, 28)).toBe('accaac');
    expect([rows[7][9], rows[7][39], rows[12][4], rows[12][44]]).toEqual(['e', 'e', 'e', 'e']);
    expect([rows[21][12], rows[21][36], rows[37][18], rows[39][28]]).toEqual(['c', 'c', 'd', 'a']);
  });
  it('keeps the approved clean Tao Te King outline', () => {
    expect(tao.icon.rows).toHaveLength(48);
    expect(tao.icon.rows[6]).toBe('.................aaaccccccccaaa.................');
    expect(tao.icon.rows[9]).toBe('............aacccaaeeeeeeebbbaacccaa............');
    expect(tao.icon.rows[41]).toBe('.................aaadddddcccaaa.................');
  });
  it('uses the same short phrase at pickup and in the teaching, and ends the effect at normal air jumps', () => {
    const original = locale();
    try {
      setLocale('es');
      const quote = 'Lo que creías que te detenía puede ser un lugar desde el que apoyarte para impulsarte y llegar más alto';
      expect(itemText(wallJump).description).toBe(quote);
      expect(practiceTeaching(wallJump).quote).toBe(quote);
      expect(itemText(wallJump).effect).toBe('Tocar una pared sólida con el costado restaura todos tus saltos, igual que aterrizar. Te permite dar un salto extra desde la pared después de tus saltos aéreos normales.');
      setLocale('en');
      expect(practiceTeaching(wallJump).quote).toBe(itemText(wallJump).description);
      expect(itemText(wallJump).effect).toBe('Touch a solid wall with your side to restore all your jumps, just as when you land. Lets you use an extra jump from a wall after your regular air jumps.');
    } finally { setLocale(original); }
  });
});
