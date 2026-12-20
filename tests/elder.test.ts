import { describe, expect, it } from 'vitest';
import { RunRandom } from '../src/core/rng';
import { ELDER_FIRST_FLOOR, elderFloorOf } from '../src/content/presences';
import {
  ELDER_CONTINUE_MS, ELDER_LETTER_MS, ELDER_MAX_MESSAGES, ELDER_MIN_MESSAGES, ElderReading, elderCanContinue, elderMessageCount,
  elderPageOf, elderResume, elderRevealed, type ElderPlace,
} from '../src/content/presences/elder-story';
import { LAST_FLOOR } from '../src/content/levels';
import legacy from '../src/content/book/legacy-reading.json';
import { bookMessage, bookPageMessages, bookPageSentences, elderBookPages, elderPageMessages, loadBook } from '../src/content/book';
import { controlLabelKey, fillControls } from '../src/render/panel-layout';
import { ELDER_GIFT_TABLE, ELDER_TIER_TABLE, GIFT_HEART_KINDS, rollElderGift } from '../src/content/tables/heart-gifts';

// The Elder (docs/design/built/presences/ELDER.md, issue #470): its floor, the one page it reads (drawn from the pages the book has
// written in both languages), the page's messages (3 to 7, cut from its sentences), the 5-second gate of "Continue listening", the
// stop choice, and the reward once the last message is heard.

const pool = elderBookPages();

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

describe('the Elder: the pages it may read (the book, in both languages, issue #470)', () => {
  it('the pool holds only pages written in both languages (no PENDING) that give their messages', () => {
    expect(pool.length).toBeGreaterThan(0);
    const all = [...loadBook('en').pages.map(p => p.id), ...Object.keys(legacy.elder)];
    for (const id of pool) {
      expect(all).toContain(id);
      expect(bookPageSentences('en', id).some(s => s.includes('PENDING'))).toBe(false);
      expect(bookPageSentences('es', id).some(s => s.includes('PENDING'))).toBe(false);
      expect(elderPageMessages(id)).toBeGreaterThanOrEqual(ELDER_MIN_MESSAGES);
      expect(elderPageMessages(id)).toBeLessThanOrEqual(ELDER_MAX_MESSAGES);
    }
  });

  it('a page left out of the pool is either not written in both languages, or too short to give three messages', () => {
    for (const { id } of loadBook('en').pages) {
      if (pool.includes(id)) continue;
      const written = !bookPageSentences('en', id).some(s => s.includes('PENDING')) && !bookPageSentences('es', id).some(s => s.includes('PENDING'));
      expect(written === false || elderPageMessages(id) === undefined, id).toBe(true);
    }
  });

  it('the pool holds the tutorial pages and the hidden book\'s pages once written in both languages, and never the title page', () => {
    expect(pool).toContain('tutorial-1');
    expect(pool).toContain('book-3');
    expect(pool).not.toContain('book-title');
  });

  it('one random page per encounter from the pool: the same seed and encounter give the same page, and the draw covers the pool', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const at = elderPageOf(new RunRandom(seed), 0, pool);
      expect(at).toBe(elderPageOf(new RunRandom(seed), 0, pool));
      expect(at).toBeGreaterThanOrEqual(0);
      expect(at).toBeLessThan(pool.length);
    }
    const drawn = new Set<number>();
    for (let seed = 1; seed <= 300; seed++) drawn.add(elderPageOf(new RunRandom(seed), 0, pool));
    expect(drawn.size).toBeGreaterThan(pool.length / 2);
    const pages = new Set([0, 1, 2, 3, 4, 5].map(n => elderPageOf(new RunRandom(7), n, pool)));
    expect(pages.size).toBeGreaterThan(1);
  });

  it('a visit resumes at the kept place of the run, or starts a new page at message 0 when there is none', () => {
    const kept: ElderPlace = { page: pool[2], block: 3 };
    let picks = 0;
    const pick = () => { picks++; return pool[0]; };
    expect(elderResume(kept, pick)).toEqual(kept);
    expect(picks).toBe(0);
    expect(elderResume(null, pick)).toEqual({ page: pool[0], block: 0 });
    expect(picks).toBe(1);
  });
});

describe('the Elder: the messages of a page (issue #470)', () => {
  it('the count is the fewer sentences of the two languages, clamped to 3 to 7; a page under 3 sentences gives none', () => {
    expect(elderMessageCount([2, 9])).toBeUndefined();
    expect(elderMessageCount([3, 9])).toBe(3);
    expect(elderMessageCount([5, 5])).toBe(5);
    expect(elderMessageCount([7, 7])).toBe(7);
    expect(elderMessageCount([22, 30])).toBe(7);
    expect(ELDER_MIN_MESSAGES).toBe(3);
    expect(ELDER_MAX_MESSAGES).toBe(7);
  });

  it('every pool page gives 3 to 7 messages in both languages, and none of them is empty', () => {
    for (const id of pool) {
      const count = elderPageMessages(id)!;
      for (const lang of ['en', 'es'] as const) {
        const messages = bookPageMessages(lang, id, count);
        expect(messages, `${id} ${lang}`).toHaveLength(count);
        for (const message of messages) expect(message.trim(), `${id} ${lang}`).not.toBe('');
      }
    }
  });

  it('the messages keep every sentence of the page, in order: no text is lost or added', () => {
    for (const id of pool) {
      for (const lang of ['en', 'es'] as const) {
        const sentences = bookPageSentences(lang, id);
        const count = elderPageMessages(id)!;
        expect(bookPageMessages(lang, id, count).join(' ')).toBe(sentences.join(' '));
      }
    }
  });

  it('every message is the book\'s own text: each of its sentences appears in the page as it is written', () => {
    for (const id of pool) {
      for (const lang of ['en', 'es'] as const) {
        const source = legacy.elder[id as keyof typeof legacy.elder]?.[0] ?? id;
        const page = JSON.stringify(loadBook(lang).pages.find(p => p.id === source));
        for (const sentence of bookPageSentences(lang, id)) {
          expect(page, `${id} ${lang}: ${sentence}`).toContain(JSON.stringify(sentence).slice(1, -1));
        }
      }
    }
  });

  it('every placeholder of every message names a control with a label, on every device, in both languages', () => {
    for (const lang of ['en', 'es'] as const) {
      for (const id of pool) {
        for (const raw of bookPageMessages(lang, id, elderPageMessages(id)!)) {
          for (const device of ['keyboard', 'gamepad', 'touch'] as const) {
            const filled = fillControls(raw, action => bookMessage(lang, controlLabelKey(action, device)) ?? '');
            expect(filled, `${id} (${lang}, ${device})`).not.toMatch(/[{}]/);
          }
        }
      }
    }
  });

});

describe('the Elder: the 5-second gate and the reveal (issue #470)', () => {
  it('"Continue listening" is enabled 5 seconds after the message starts, and not before', () => {
    expect(ELDER_CONTINUE_MS).toBe(5000);
    expect(elderCanContinue(0)).toBe(false);
    expect(elderCanContinue(4999)).toBe(false);
    expect(elderCanContinue(5000)).toBe(true);
    expect(elderCanContinue(9000)).toBe(true);
  });

  it('the reveal shows one letter per ELDER_LETTER_MS, from nothing to the whole message, and never more', () => {
    expect(elderRevealed(0, 10)).toBe(0);
    expect(elderRevealed(ELDER_LETTER_MS - 1, 10)).toBe(0);
    expect(elderRevealed(ELDER_LETTER_MS, 10)).toBe(1);
    expect(elderRevealed(ELDER_LETTER_MS * 3, 10)).toBe(3);
    expect(elderRevealed(1e9, 10)).toBe(10);
    expect(ELDER_LETTER_MS).toBeGreaterThan(0);
  });
});

describe('the Elder: its reading, message by message', () => {
  it('reads one message per confirm, in order; the reading is over after the last one', () => {
    const reading = new ElderReading(3);
    expect(reading.now).toBe(0);
    expect(reading.confirm()).toBe(false);
    expect(reading.now).toBe(1);
    expect(reading.confirm()).toBe(false);
    expect(reading.now).toBe(2);
    expect(reading.confirm()).toBe(true);
    expect(reading.now).toBeUndefined();
    expect(reading.done).toBe(true);
    expect(reading.confirm()).toBe(false);
  });

  it('the reward is due only when the last message is heard: before that, the reading is not done', () => {
    const reading = new ElderReading(3);
    expect(reading.done).toBe(false);
    reading.confirm();
    expect(reading.done).toBe(false);
    reading.confirm();
    expect(reading.done).toBe(false);
    expect(reading.now).toBe(2);
    expect(reading.confirm()).toBe(true);
    expect(reading.done).toBe(true);
  });

  it('the stop choice: leaving in the middle ends the reading, is not done, and keeps the message the player left on', () => {
    const reading = new ElderReading(6);
    for (let i = 0; i < 3; i++) reading.confirm();
    expect(reading.now).toBe(3);
    reading.leave();
    expect(reading.hasLeft).toBe(true);
    expect(reading.now).toBeUndefined();
    expect(reading.done).toBe(false);
    expect(reading.position).toBe(3);
    const back = new ElderReading(6, reading.position);
    expect(back.now).toBe(3);
    back.confirm();
    expect(back.now).toBe(4);
  });

  it('the stop choice on the last message gives nothing: that message was not heard', () => {
    const reading = new ElderReading(3);
    reading.confirm();
    reading.confirm();
    expect(reading.now).toBe(2);
    reading.leave();
    expect(reading.done).toBe(false);
    expect(reading.confirm()).toBe(false);
  });

  it('a page of three messages gives its reward on the third confirm, and the page is over after it', () => {
    const reading = new ElderReading(3);
    expect([reading.confirm(), reading.confirm(), reading.confirm()]).toEqual([false, false, true]);
    reading.leave();
    expect(reading.done).toBe(true);
    expect(reading.now).toBeUndefined();
  });

  it('a real page is read message by message to its last one, and the last message is the threshold', () => {
    const page = pool[pool.length - 1];
    const count = elderPageMessages(page)!;
    const reading = new ElderReading(count);
    for (let i = 0; i < count - 1; i++) {
      expect(reading.now).toBe(i);
      expect(reading.confirm()).toBe(false);
    }
    expect(reading.now).toBe(count - 1);
    expect(reading.confirm()).toBe(true);
  });
});

describe('the Elder: the reward after the last message (owner ruling)', () => {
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
