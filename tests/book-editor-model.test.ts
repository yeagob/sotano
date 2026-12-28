// The book editor's changes (tools/book-editor/src/model.ts) keep the two files valid and of the same shape: every
// change is made in both languages, ids follow positions, and the result still passes the game's validator.

import { describe, expect, it } from 'vitest';
import bookEn from '../src/content/book/book.en.json';
import bookEs from '../src/content/book/book.es.json';
import { bookRefs, validateBook } from '../src/content/book';
import {
  PENDING_TEXT, addBookPage, addTutorialPage, clone, deletePage, duplicatePage, movePage, panelOf, problemTarget, setField, setLayout, swapSlots,
  untranslated, type Pair,
} from '../tools/book-editor/src/model';
import { formatBook } from '../tools/book-editor/src/format';

const fresh = (): Pair => clone({ en: bookEn, es: bookEs }) as unknown as Pair;
const valid = (pair: Pair) => validateBook(pair.en, pair.es, bookRefs());

describe('book editor changes', () => {
  it('starts from a book that validates', () => {
    expect(() => valid(fresh())).not.toThrow();
  });

  it('edits words in one language and facts in both', () => {
    const pair = fresh();
    const ref = { page: 2, room: 'roots-hall', side: 'north' } as const;
    const originalEnglishTitle = panelOf(pair.en, ref)?.title;
    setField(pair, ref, 'title', 'Las raíces de todo', 'es');
    expect(panelOf(pair.es, ref)?.title).toBe('Las raíces de todo');
    expect(panelOf(pair.en, ref)?.title).toBe(originalEnglishTitle);
    setField(pair, ref, 'image', 'lesson/dig');
    expect(panelOf(pair.en, ref)?.image).toBe('lesson/dig');
    expect(panelOf(pair.es, ref)?.image).toBe('lesson/dig');
    expect(() => valid(pair)).not.toThrow();
  });

  it('drops an emptied optional field and keeps the files’ field order', () => {
    const pair = fresh();
    const ref = { page: 2, room: 'roots-hall', side: 'north' } as const;
    setField(pair, ref, 'key', undefined);
    expect(Object.keys(panelOf(pair.en, ref)!)).toEqual(['id', 'layout', 'title', 'text', 'image']);
    setField(pair, ref, 'key', 'jump');
    expect(Object.keys(panelOf(pair.es, ref)!)).toEqual(['id', 'layout', 'title', 'text', 'image', 'key']);
  });

  it('changes a layout in both files, keeping the words that fit', () => {
    const pair = fresh();
    const ref = { page: 2, room: 'roots-hall', side: 'north' } as const;
    setLayout(pair, ref, 'prose');
    expect(panelOf(pair.en, ref)).toEqual({ id: '2-hall-n', layout: 'prose', text: panelOf(fresh().en, ref)!.text });
    expect(panelOf(pair.es, ref)?.layout).toBe('prose');
    expect(() => valid(pair)).not.toThrow();
  });

  it('swaps two slots and gives each panel the id of its new place', () => {
    const pair = fresh();
    const a = { page: 4, room: 'roots-hall', side: 'north' } as const;
    const b = { page: 4, room: 'roots-pit', side: 'south' } as const;
    const before = panelOf(pair.en, a)!.text;
    swapSlots(pair, a, b);
    expect(panelOf(pair.en, b)?.text).toBe(before);
    expect(panelOf(pair.en, b)?.id).toBe('4-pit-s');
    expect(() => valid(pair)).not.toThrow();
  });

  it('adds, duplicates, moves and deletes pages, renumbering every id', () => {
    const pair = fresh();
    const count = pair.en.pages.length;
    addBookPage(pair, count, 'book-new', true);
    duplicatePage(pair, 7);
    expect(pair.en.pages[8].id).toBe(`${pair.en.pages[7].id}-copy`);
    movePage(pair, 8, 10);
    deletePage(pair, 10);
    expect(pair.en.pages.length).toBe(count + 1);
    expect(pair.en.pages.map(p => p.id)).toEqual(pair.es.pages.map(p => p.id));
    expect(() => valid(pair)).not.toThrow();
  });

  it('inserts a tutorial page inside the prologue, every slot pending, every later id moved on', () => {
    const pair = fresh();
    const count = pair.en.pages.length;
    addTutorialPage(pair, 4, 'tutorial-new');
    expect(pair.en.pages.length).toBe(count + 1);
    expect(pair.es.pages[4].kind).toBe('tutorial');
    expect(panelOf(pair.en, { page: 5, room: 'roots-door', side: 'south' })).toEqual({ id: '5-door-s', layout: 'prose', text: PENDING_TEXT });
    expect(panelOf(pair.en, { page: 6, room: 'roots-door', side: 'north' })?.text).toBe(panelOf(fresh().en, { page: 5, room: 'roots-door', side: 'north' })?.text);
    expect(panelOf(pair.en, { page: 6, room: 'roots-door', side: 'north' })?.id).toBe('6-door-n');
    expect(() => valid(pair)).not.toThrow();
  });

  it('writes an edited book that parses back to the same data', () => {
    const pair = fresh();
    setField(pair, { page: 2, room: 'roots-hall', side: 'north' }, 'text', 'A “quoted” word, and an \\ escape.', 'en');
    for (const lang of ['en', 'es'] as const) expect(JSON.parse(formatBook(pair[lang]))).toEqual(pair[lang]);
  });

  it('finds the slot a validator problem names', () => {
    expect(problemTarget('en: page 3 "tutorial-3" roots-pit south: "text" is empty')).toEqual({ page: 3, room: 'roots-pit', side: 'south' });
    expect(problemTarget('easy roots-seal south: id is "x" in en and "y" in es')).toEqual({ page: 'easy', room: 'roots-seal', side: 'south' });
  });

  it('names the fields not translated yet', () => {
    const pair = fresh();
    const ref = { page: 2, room: 'roots-hall', side: 'north' } as const;
    expect(untranslated(pair, ref, 'es')).toEqual([]);
    setField(pair, ref, 'title', panelOf(pair.en, ref)?.title ?? '', 'es');
    expect(untranslated(pair, ref, 'es')).toEqual(['title']);
  });
});
