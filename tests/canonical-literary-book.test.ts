import { describe, expect, it } from 'vitest';
import { BOOK_END_PAGE, HOME_PAGE, bookPageBlocks, bookProgressRanges, bookRefs, elderBookPages, elderPageMessages, loadBook, panelAt, readingBook, validateBook, type RoomKey } from '../src/content/book';
import { GUIDE_PAGES } from '../src/content/book/achievement-guide';
import { TOTAL_GUIDE_PAGES } from '../src/content/book/practice-guide';
import { RootsBook, rootsLayout } from '../src/game/roots-book';
import { type Pair, panelOf, setField } from '../tools/book-editor/src/model';
import legacy from '../src/content/book/legacy-reading.json';
import { formatBook } from '../tools/book-editor/src/format';

const layout = rootsLayout();
const rooms = layout.ring as RoomKey[];
const sides = ['north', 'south'] as const;

describe('the compact reading edition', () => {
  it.each(['en', 'es'] as const)('uses the single authored contents in the game (%s)', lang => {
    const source = loadBook(lang), reading = readingBook(source);
    expect(source.pages).toHaveLength(23);
    expect(reading.pages).toHaveLength(23 + TOTAL_GUIDE_PAGES);
    expect(reading.pages.slice(7 + TOTAL_GUIDE_PAGES)).toEqual(source.pages.slice(7));
    let panels = 0;
    for (let i = 9; i < source.pages.length - 1; i++) {
      const authored = source.pages[i];
      expect(authored.blank).toBe(true);
      for (const room of rooms) {
        const entries = sides.map(side => panelAt(reading, i + 1 + TOTAL_GUIDE_PAGES, room, side, 'easy'));
        if (i < 20) expect(entries.some(panel => panel.layout !== 'blank')).toBe(true);
        for (const panel of entries) {
          if (panel.layout !== 'blank') panels++;
          if (authored.id !== 'book-author' && panel.id !== '22-hall-n') expect(panel.layout).not.toBe('title');
        }
      }
    }
    expect(panels).toBe(143 + Number(source.pages[21].panels['roots-hall']?.north !== undefined));
    const penultimate = 22 + TOTAL_GUIDE_PAGES;
    expect(source.pages[20].id).toBe('kamino-playa');
    expect(panelAt(reading, 21 + TOTAL_GUIDE_PAGES, 'roots-pit', 'north', 'easy').layout).toBe('blank');
    expect(source.pages.at(-2)?.id).toBe('kamino-om-mani-3');
    const slots = [...rooms, layout.door as RoomKey].flatMap(room =>
      sides.map(side => panelAt(reading, penultimate, room, side, 'easy')));
    expect(['blank', 'prose', 'title']).toContain(slots[0].layout);
    expect(slots.slice(1, 19).every(panel => panel.layout === 'prose')).toBe(true);
    expect(slots.slice(19).every(panel => panel.layout === 'blank')).toBe(true);
    expect(bookPageBlocks(lang, 'kamino-om-mani')[0]).toEqual([slots[1].layout === 'prose' ? slots[1].text : '']);
    const closing = slots[17];
    expect(closing.layout === 'prose' && closing.text).toContain(lang === 'es' ? 'Era... \nSentí' : 'I felt I Was... I felt');
    expect(bookPageBlocks(lang, 'kamino-om-mani-9')).toEqual(slots.slice(17, 19).map(panel => [panel.layout === 'prose' ? panel.text : '']));
    expect(source.pages.at(-1)?.id).toBe(BOOK_END_PAGE);
    expect(elderPageMessages(BOOK_END_PAGE)).toBeUndefined();
    expect(elderBookPages()).not.toContain(BOOK_END_PAGE);
    expect(elderBookPages()).not.toContain(HOME_PAGE);
    const end = reading.pages.length;
    for (const room of [...rooms, layout.door as RoomKey]) {
      for (const side of sides) {
        expect(panelAt(reading, end, room, side, 'easy')).toMatchObject({ layout: 'title', text: lang === 'es' ? 'FIN' : 'THE END' });
      }
    }
  });

  it('edits and saves the interactive source without redirecting the wall', () => {
    const pair = structuredClone({ en: loadBook('en'), es: loadBook('es') }) as unknown as Pair;
    const ref = { page: 10, room: 'roots-gift', side: 'north' } as const;
    const originalEnglish = panelOf(pair.en, ref);
    setField(pair, ref, 'text', 'Texto de prueba para la edición.', 'es');
    const saved = validateBook(JSON.parse(formatBook(pair.en)), JSON.parse(formatBook(pair.es)), bookRefs());
    expect(saved.es.pages[9].panels['roots-gift']?.north).toMatchObject({ text: 'Texto de prueba para la edición.' });
    expect(panelAt(readingBook(saved.es), 10 + TOTAL_GUIDE_PAGES, 'roots-step', 'north')).toMatchObject({ text: 'Texto de prueba para la edición.' });
    expect(panelOf(pair.en, ref)).toEqual(originalEnglish);
  });

  it('resolves old Elder excerpt IDs to canonical text without storing former title entries', () => {
    const book = loadBook('es');
    expect(book.pages.some(p => p.id === 'kamino-portico')).toBe(false);
    const [page, ...slots] = legacy.elder['kamino-portico'];
    const authored = book.pages.find(p => p.id === page)!;
    const words = (slots as [RoomKey, (typeof sides)[number]][]).map(([room, side]) => {
      const panel = authored.panels[room]?.[side];
      return panel && 'text' in panel ? [panel.text] : [];
    });
    expect(bookPageBlocks('es', 'kamino-portico')).toEqual(words);
  });

  it('maps every existing save forward to its covering round, restores its cursor, and preserves completion', () => {
    const authored = loadBook('es'), ranges = bookProgressRanges(authored)!, bookEnd = ranges.at(-1)!.last;
    expect(ranges.map(r => r.first)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 15, 19, 27, 35, 41, 47, 54, 60, 66, 72, 77, 84]);
    const options = { pages: bookEnd, guidePages: TOTAL_GUIDE_PAGES, priorGuidePages: GUIDE_PAGES, authoredRounds: ranges };
    for (let legacy = 10; legacy <= bookEnd; legacy++) {
      const keeper = new RootsBook({ ...options, current: legacy });
      const position = ranges.findIndex(r => legacy <= r.last) + 1;
      const round = ranges[position - 1];
      expect(keeper.shown).toBe(position + TOTAL_GUIDE_PAGES);
      expect(keeper.current).toBe(legacy);
      for (const [guideVersion, guides] of [[undefined, 0], [1, GUIDE_PAGES], [2, TOTAL_GUIDE_PAGES]] as const) {
        keeper.importState({ ...keeper.exportState(), shown: legacy + guides, painted: [[layout.start, legacy + guides]], guideVersion });
        expect(keeper.shown).toBe(position + TOTAL_GUIDE_PAGES);
        expect(keeper.wallPage(layout.start)).toBe(position + TOTAL_GUIDE_PAGES);
        expect(keeper.exportState().shown).toBe(round.first + TOTAL_GUIDE_PAGES);
      }
      expect(keeper.atBookEnd).toBe(legacy === bookEnd);
      for (const room of layout.rooms) keeper.enterRoom(room);
      expect(keeper.endRun()).toBe(legacy < bookEnd);
      expect(keeper.current).toBe(Math.min(bookEnd, round.last + 1));
      expect(keeper.atBookEnd).toBe(legacy >= 77);
    }
  });
  it('lets older readers land on the finale and browse from a sticky end back and forward', () => {
    const authored = loadBook('en'), ranges = bookProgressRanges(authored)!, bookEnd = ranges.at(-1)!.last;
    const final = readingBook(authored).pages.length;
    const shownTurns: [number, number][] = [];
    const options = { pages: bookEnd, guidePages: TOTAL_GUIDE_PAGES, priorGuidePages: GUIDE_PAGES, authoredRounds: ranges,
      onForwardTurn: (from: number, to: number) => shownTurns.push([from, to]) };
    const fromOld = new RootsBook({ ...options, current: bookEnd - 1 });
    const lap = (book: RootsBook, reverse = false) => {
      const afterStart = layout.ring.slice(1);
      book.enterRoom(layout.ring[0]);
      for (const room of [...(reverse ? [...afterStart].reverse() : afterStart), layout.ring[0]]) book.enterRoom(room);
    };
    expect(fromOld.shown).toBe(final - 1);
    expect(fromOld.atBookEnd).toBe(false);
    lap(fromOld);
    expect(fromOld.shown).toBe(final);
    expect(fromOld.atBookEnd).toBe(false);
    lap(fromOld);
    expect(shownTurns).toEqual([[final - 1, final]]);
    expect(fromOld.shown).toBe(final);
    lap(fromOld, true);
    expect(fromOld.shown).toBe(final - 1);
    lap(fromOld);
    expect(fromOld.shown).toBe(final);
    const restored = new RootsBook({ ...options, current: bookEnd - 1 });
    restored.importState(fromOld.exportState());
    expect(restored.shown).toBe(final);
    expect(restored.atBookEnd).toBe(false);
    restored.enterRoom(layout.door);
    expect(restored.endRun()).toBe(true);
    expect(restored.current).toBe(bookEnd);
    expect(restored.atBookEnd).toBe(true);
    const restart = new RootsBook({ ...options, current: restored.current });
    expect(restart.shown).toBe(final);
    expect(restart.atBookEnd).toBe(true);
  });

});
