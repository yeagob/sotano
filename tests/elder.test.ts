import { describe, expect, it } from 'vitest';
import { RunRandom } from '../src/core/rng';
import { ELDER_FIRST_FLOOR, elderFloorOf } from '../src/content/presences';
import { ElderReading, elderPageOf, elderResume, type ElderPlace } from '../src/content/presences/elder-story';
import { LAST_FLOOR } from '../src/content/levels';
import { bookMessage, bookPageBlocks, elderBookPages, loadBook } from '../src/content/book';
import { controlLabelKey, fillControls } from '../src/render/panel-layout';
import { ELDER_GIFT_TABLE, ELDER_TIER_TABLE, GIFT_HEART_KINDS, rollElderGift } from '../src/content/tables/heart-gifts';

// The Elder (docs/design/built/presences/ELDER.md): its floor, the one page it reads, block by block, the reward at the last
// block, and the place kept when the player leaves in the middle of a page.

const pool = elderBookPages();
const blocksOf = (page: string) => bookPageBlocks('en', page).length;

describe('the Elder: its floor (owner ruling: floor 5 and every floor below it, to the last)', () => {
  it('for every seed, the floor is between ELDER_FIRST_FLOOR (5) and the last floor, and both ends are drawn', () => {
    expect(ELDER_FIRST_FLOOR).toBe(5);
    const floors = new Set<number>();
    for (let seed = 1; seed <= 200; seed++) {
      const k = elderFloorOf(new RunRandom(seed));
      expect(k).toBeGreaterThanOrEqual(5);
      expect(k).toBeLessThanOrEqual(LAST_FLOOR);
      floors.add(k);
    }
    expect(floors.has(5)).toBe(true);
    expect(floors.has(LAST_FLOOR)).toBe(true);
  });

  it('the floor is the same for the same seed (a fork of the run root)', () => {
    for (let seed = 1; seed <= 20; seed++) expect(elderFloorOf(new RunRandom(seed))).toBe(elderFloorOf(new RunRandom(seed)));
  });
});

describe('the Elder: the pages it may read (ELDER.md)', () => {
  it('the pool is every page of the book\'s two files with text (tutorial and hidden book), with the same blocks in both languages', () => {
    expect(pool.length).toBeGreaterThan(0);
    const all = loadBook('en').pages.map(p => p.id);
    expect(pool).toContain('tutorial-1');
    expect(pool).toContain('book-3');
    for (const id of pool) {
      expect(all).toContain(id);
      expect(blocksOf(id)).toBeGreaterThan(0);
      expect(bookPageBlocks('es', id)).toHaveLength(blocksOf(id));
      expect(bookPageBlocks('en', id).flat().some(line => line.includes('PENDING'))).toBe(false);
      expect(bookPageBlocks('es', id).flat().some(line => line.includes('PENDING'))).toBe(false);
    }
  });

  it('every placeholder of every block names a control with a label, on every device, in both languages', () => {
    for (const lang of ['en', 'es'] as const) {
      for (const id of pool) {
        for (const block of bookPageBlocks(lang, id)) {
          for (const raw of block) {
            for (const device of ['keyboard', 'gamepad', 'touch'] as const) {
              const filled = fillControls(raw, action => bookMessage(lang, controlLabelKey(action, device)) ?? '');
              expect(filled, `${id} (${lang}, ${device})`).not.toMatch(/[{}]/);
            }
          }
        }
      }
    }
  });

  it('one random page per encounter: the same seed and encounter give the same page, and encounters differ', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const at = elderPageOf(new RunRandom(seed), 0, pool);
      expect(at).toBe(elderPageOf(new RunRandom(seed), 0, pool));
      expect(at).toBeGreaterThanOrEqual(0);
      expect(at).toBeLessThan(pool.length);
    }
    const pages = new Set([0, 1, 2, 3, 4, 5].map(n => elderPageOf(new RunRandom(7), n, pool)));
    expect(pages.size).toBeGreaterThan(1);
  });

  it('a visit resumes at the kept place of the run, or starts a new page at block 0 when there is none', () => {
    const kept: ElderPlace = { page: pool[2], block: 3 };
    let picks = 0;
    const pick = () => { picks++; return pool[0]; };
    expect(elderResume(kept, pick)).toEqual(kept);
    expect(picks).toBe(0);
    expect(elderResume(null, pick)).toEqual({ page: pool[0], block: 0 });
    expect(picks).toBe(1);
  });
});

describe('the Elder: its page, block by block (owner ruling)', () => {
  it('reads one block per confirm, in order; the page is over after its last block', () => {
    const reading = new ElderReading(3);
    expect(reading.now).toBe(0);
    expect(reading.confirm()).toBe(false);
    expect(reading.now).toBe(1);
    expect(reading.confirm()).toBe(false);
    expect(reading.now).toBe(2);
    expect(reading.confirm()).toBe(true);
    expect(reading.now).toBeUndefined();
    expect(reading.confirm()).toBe(false);
  });

  it('the last block is reached on the card that shows it: the reward is due there', () => {
    const reading = new ElderReading(3);
    expect(reading.reached).toBe(false);
    reading.confirm();
    expect(reading.reached).toBe(false);
    reading.confirm();
    expect(reading.reached).toBe(true);
    expect(reading.now).toBe(2);
  });

  it('leave at block 3, return, continue at block 3: the kept place is the block the player left at', () => {
    const reading = new ElderReading(6);
    for (let i = 0; i < 3; i++) reading.confirm();
    expect(reading.now).toBe(3);
    reading.leave();
    expect(reading.reached).toBe(false);
    expect(reading.position).toBe(3);
    const back = new ElderReading(6, reading.position);
    expect(back.now).toBe(3);
    back.confirm();
    expect(back.now).toBe(4);
  });

  it('a leave in the middle of a page gives nothing: the last block was not reached', () => {
    const reading = new ElderReading(4);
    reading.confirm();
    reading.leave();
    expect(reading.reached).toBe(false);
    expect(reading.now).toBeUndefined();
  });

  it('reach the end, then the encounter is over and gives nothing more', () => {
    const reading = new ElderReading(3);
    reading.confirm();
    reading.confirm();
    expect(reading.reached).toBe(true);
    expect(reading.confirm()).toBe(true);
    expect(reading.now).toBeUndefined();
    expect(reading.confirm()).toBe(false);
    reading.leave();
    expect(reading.reached).toBe(true);
    expect(reading.now).toBeUndefined();
  });

  it('a page of one block is reached on its first card', () => {
    const reading = new ElderReading(1);
    expect(reading.now).toBe(0);
    expect(reading.reached).toBe(true);
  });

  it('a real page reads every block in order, and the last one is reached', () => {
    const page = pool[pool.length - 1];
    const reading = new ElderReading(blocksOf(page));
    for (let i = 0; i < blocksOf(page) - 1; i++) {
      expect(reading.now).toBe(i);
      reading.confirm();
    }
    expect(reading.reached).toBe(true);
    expect(reading.now).toBe(blocksOf(page) - 1);
  });
});

describe('the Elder: the reward at the last block (owner ruling)', () => {
  it('the tables: a practice or two special hearts, equal chance; a practice of tier 3 or tier 4, equal chance', () => {
    expect(ELDER_GIFT_TABLE.entries.map(e => [e.value, e.weight])).toEqual([['practice', 1], ['hearts', 1]]);
    expect(ELDER_TIER_TABLE.entries.map(e => [e.value, e.weight])).toEqual([[3, 1], [4, 1]]);
  });

  it('over many draws: about half practices, half of them tier 4; the hearts are special kinds, two each', () => {
    const rng = new RunRandom(41).stream('drops');
    const N = 4000;
    let practices = 0, tierFour = 0;
    for (let i = 0; i < N; i++) {
      const gift = rollElderGift(rng);
      if (gift.kind === 'item') {
        practices++;
        expect([3, 4]).toContain(gift.item.quality);
        if (gift.item.quality === 4) tierFour++;
      } else {
        expect(gift.hearts).toHaveLength(2);
        for (const heart of gift.hearts) expect(GIFT_HEART_KINDS).toContain(heart);
      }
    }
    expect(practices / N).toBeGreaterThan(0.45);
    expect(practices / N).toBeLessThan(0.55);
    expect(tierFour / practices).toBeGreaterThan(0.4);
    expect(tierFour / practices).toBeLessThan(0.6);
  });
});
