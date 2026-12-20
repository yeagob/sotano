import { describe, expect, it } from 'vitest';
import { BOOK_END_PAGE, BOOK_SLOT_MAP, bookRefs, elderBookPages, elderPageMessages, literaryRoundNumber, literaryRounds, loadBook, panelAt, readingBook, validateBook, type RoomKey } from '../src/content/book';
import { GUIDE_PAGES } from '../src/content/book/achievement-guide';
import { TOTAL_GUIDE_PAGES } from '../src/content/book/practice-guide';
import { RootsBook, rootsLayout } from '../src/game/roots-book';
import { type Pair, panelOf, setField } from '../tools/book-editor/src/model';
import { formatBook } from '../tools/book-editor/src/format';

const layout = rootsLayout();
const rooms = layout.ring as RoomKey[];
const slots = [...rooms.map(room => BOOK_SLOT_MAP[room]), 'roots-door'] as RoomKey[];
const sides = ['north', 'south'] as const;
const omitId = <T extends { id: string }>({ id: _id, ...rest }: T) => rest;

describe('the compact reading edition', () => {
  it.each(['en', 'es'] as const)('presents the entire manuscript once, in physical reading order (%s)', lang => {
    const source = loadBook(lang), rounds = literaryRounds(source), reading = readingBook(source);
    expect(rounds).toHaveLength(23);
    expect(reading.pages).toHaveLength(23 + TOTAL_GUIDE_PAGES);
    const original = source.pages.slice(8, -2).flatMap(page => slots.flatMap(room => sides.flatMap(side => {
      const tablet = page.panels[room]?.[side];
      return !tablet || (tablet.layout === 'title' && page.id !== 'book-author') ? [] : [omitId(tablet)];
    })));
    const actual = rounds.slice(8, -2).flatMap((round, i) => {
      expect(round.page.blank).toBe(true);
      for (const room of rooms) {
        expect(sides.some(side => panelAt(reading, i + 9 + TOTAL_GUIDE_PAGES, room, side, 'easy').layout !== 'blank')).toBe(true);
      }
      return rooms.flatMap(room => sides.flatMap(side => {
        const panel = panelAt(reading, i + 9 + TOTAL_GUIDE_PAGES, room, side, 'easy');
        if (panel.layout === 'blank') return [];
        const ref = round.sources[BOOK_SLOT_MAP[room]]![side]!;
        expect(omitId(panel)).toEqual(omitId(source.pages[ref.page - 1].panels[ref.room]![ref.side]!));
        return [omitId(panel)];
      }));
    });
    expect(actual).toEqual(original);
    expect(rounds.slice(0, 8).map(r => r.page)).toEqual(source.pages.slice(0, 8));
    const finale = rounds.at(-2)!;
    expect(finale.page.id).toBe('kamino-om-mani-9');
    expect(finale.page.blank).toBe(true);
    expect(Object.keys(finale.page.panels)).toEqual(['roots-hall', 'roots-step']);
    for (const room of ['roots-hall', 'roots-step'] as const) {
      expect(omitId(finale.page.panels[room]!.north!)).toEqual(omitId(source.pages.at(-2)!.panels[room]!.north!));
      expect(finale.page.panels[room]!.south).toBeUndefined();
    }
    const prose = finale.page.panels['roots-hall']?.north;
    expect(prose?.layout === 'prose' && prose.text).toContain(lang === 'es' ? 'Era... \nSentí' : 'I felt I Was... I felt');
    expect(rounds.at(-1)?.page.id).toBe(BOOK_END_PAGE);
    expect(elderPageMessages(BOOK_END_PAGE)).toBeUndefined();
    expect(elderBookPages()).not.toContain(BOOK_END_PAGE);
    const end = reading.pages.length;
    for (const room of [...rooms, layout.door as RoomKey]) {
      for (const side of sides) {
        expect(panelAt(reading, end, room, side, 'easy')).toMatchObject({ layout: 'title', text: lang === 'es' ? 'FIN' : 'THE END' });
      }
    }
  });

  it('can edit and save a shown tablet through its unchanged authored slot', () => {
    const pair = structuredClone({ en: loadBook('en'), es: loadBook('es') }) as unknown as Pair;
    const before = validateBook(pair.en, pair.es, bookRefs());
    const round = literaryRounds(before.es)[8];
    const ref = round.sources['roots-hall']!.north!;
    const originalEnglish = panelOf(pair.en, ref);
    setField(pair, ref, 'text', 'Texto de prueba para la edición.', 'es');
    const saved = validateBook(JSON.parse(formatBook(pair.en)), JSON.parse(formatBook(pair.es)), bookRefs());
    expect(literaryRounds(saved.es)[8].page.panels['roots-hall']?.north).toMatchObject({ text: 'Texto de prueba para la edición.' });
    expect(panelOf(pair.en, ref)).toEqual(originalEnglish);
  });

  it('maps every existing save forward to its covering round, restores its cursor, and preserves completion', () => {
    const authored = loadBook('es'), ranges = literaryRounds(authored), bookEnd = authored.pages.length;
    expect(ranges.map(r => r.first)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 14, 18, 26, 34, 40, 46, 53, 59, 65, 71, 76, 82, 83]);
    const options = { pages: bookEnd, guidePages: TOTAL_GUIDE_PAGES, priorGuidePages: GUIDE_PAGES, authoredRounds: ranges };
    for (let legacy = 9; legacy <= bookEnd; legacy++) {
      const keeper = new RootsBook({ ...options, current: legacy });
      const position = literaryRoundNumber(ranges, legacy);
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
      expect(keeper.atBookEnd).toBe(legacy >= 82);
    }
  });
  it('lets older readers land on the finale and browse from a sticky end back and forward', () => {
    const authored = loadBook('en'), ranges = literaryRounds(authored), bookEnd = authored.pages.length;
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
