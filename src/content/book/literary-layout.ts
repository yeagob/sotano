import type { Book, BookPage, Panel, RoomKey, Side } from './index';

export interface AuthoredPanel { page: number; room: RoomKey; side: Side }
export interface LiteraryRound {
  /** Inclusive authored page numbers. Kept stable for older runs and the Elder's page IDs. */
  first: number;
  last: number;
  page: BookPage;
  sources: Partial<Record<RoomKey, Partial<Record<Side, AuthoredPanel>>>>;
}

const ROUND_STARTS: ReadonlySet<string> = new Set([
  'book-author', 'kamino-de-santiago', 'kamino-finde', 'book-1',
  'kamino-atrevete', 'kamino-amor-verdadero', 'kamino-aceptar', 'kamino-luna-llena',
  'kamino-ayudame', 'kamino-camino-solitario', 'kamino-sucede', 'kamino-playa', 'kamino-om-mani-3',
]);
const COVER = 'book-title', EPIGRAPH = 'book-epigraph';
export const FINALE_PAGE = 'kamino-om-mani-9';
const DIRECTIONS = ['north', 'south'] as const;
// Wall and paired-tablet accents are picked per round, not as a repeating meter.
const RHYTHM: ReadonlyArray<{ walls: string; accents: readonly number[] }> = [
  { walls: 'nnssnsnsnn', accents: [] },
  { walls: 'ssnnssnnsn', accents: [0, 2, 4, 5, 7, 9] },
  { walls: 'nsnnssnsss', accents: [4] },
  { walls: 'snsnsnnssn', accents: [] },
  { walls: 'nssnsnnsns', accents: [] },
  { walls: 'nsnsnssnns', accents: [] },
  { walls: 'snnsnsnnss', accents: [7] },
  { walls: 'nssnnssnsn', accents: [1] },
  { walls: 'nsnnssnsnn', accents: [] },
  { walls: 'ssnnsnssnn', accents: [] },
  { walls: 'snnnsnssns', accents: [] },
  { walls: 'nssnnsnsns', accents: [] },
  { walls: 'nsnssnnssn', accents: [3, 8] },
];

export function roundForSource(rounds: readonly { first: number; last: number }[], page: number): number {
  const match = rounds.findIndex(r => r.last >= page);
  return match >= 0 ? match + 1 : rounds.length;
}

/** Compose whole, contiguous authored entries in real ring order. Titles remain in the canonical
 * text for existing Elder/save/editor references; the reading edition omits the entry headers.
 * No normal round in the shipped edition leaves a ring room without a text. */
export function compactLiteraryPages(
  book: Book,
  slotsInRingOrder: readonly RoomKey[],
  panelId: (page: number, room: RoomKey, side: Side) => string,
): readonly LiteraryRound[] {
  const rounds: LiteraryRound[] = [];
  const cover = book.pages.findIndex(p => p.id === COVER);
  const epigraph = book.pages.findIndex(p => p.id === EPIGRAPH);
  const finale = book.pages.findIndex(p => p.id === FINALE_PAGE);
  const preserve = (page: BookPage, ordinal: number) => {
    const n = rounds.length + 1;
    const sources: LiteraryRound['sources'] = {};
    const panels: LiteraryRound['page']['panels'] = {};
    for (const [room, slot] of Object.entries(page.panels) as [RoomKey, Partial<Record<Side, Panel>>][]) {
      panels[room] = {};
      sources[room] = {};
      for (const side of DIRECTIONS) {
        const p = slot[side];
        if (!p) continue;
        panels[room]![side] = n === ordinal ? p : { ...p, id: panelId(n, room, side) };
        sources[room]![side] = { page: ordinal, room, side };
      }
    }
    rounds.push({ first: ordinal, last: ordinal, page: n === ordinal ? page : { ...page, panels }, sources });
  };
  if (cover < 0 || epigraph !== cover + 1 || finale <= epigraph || slotsInRingOrder.length !== 10) {
    book.pages.forEach((p, i) => preserve(p, i + 1));
    return rounds;
  }
  book.pages.slice(0, epigraph + 1).forEach((p, i) => preserve(p, i + 1));
  let manuscriptRound = 0;
  let entryStart = epigraph + 1;
  let text: { panel: Panel; source: AuthoredPanel }[] = [];
  const emit = (first: number, last: number, entries: typeof text) => {
    const n = rounds.length + 1, pace = manuscriptRound++;
    const used = Math.min(entries.length, slotsInRingOrder.length);
    const { walls, accents } = RHYTHM[pace] ?? { walls: 'nsnsnsnsns', accents: [] };
    const byPreference = [...new Set([...accents, ...slotsInRingOrder.map((_, i) => i)])];
    const double = new Set(byPreference.slice(0, Math.max(0, entries.length - used)));
    const panels: LiteraryRound['page']['panels'] = {};
    const sources: LiteraryRound['sources'] = {};
    let at = 0;
    for (let i = 0; i < used; i++) {
      const room = slotsInRingOrder[i];
      panels[room] = {};
      sources[room] = {};
      const sides: readonly Side[] = double.has(i) ? DIRECTIONS : [walls[i] === 'n' ? 'north' : 'south'];
      for (const side of sides) {
        const e = entries[at++];
        panels[room]![side] = { ...e.panel, id: panelId(n, room, side) };
        sources[room]![side] = e.source;
      }
    }
    const original = book.pages[first - 1];
    rounds.push({ first, last, page: { ...original, blank: true, panels }, sources });
  };
  const maybeEmit = (i: number) => {
    if (i <= entryStart) return;
    emit(entryStart + 1, i, text);
    text = [];
    entryStart = i;
  };
  for (let i = epigraph + 1; i < finale; i++) {
    const page = book.pages[i];
    const fresh = [...slotsInRingOrder, 'roots-door' as const].flatMap(room => DIRECTIONS.flatMap(side => {
      const panel = page.panels[room]?.[side];
      if (!panel || (panel.layout === 'title' && page.id !== 'book-author')) return [];
      return [{ panel, source: { page: i + 1, room, side } }];
    }));
    // A structural editor change must never drop words. Keep a too-long newly authored
    // entry intact as a single round (the known edition has 10–16 panels per round).
    if (fresh.length > 20) {
      maybeEmit(i);
      preserve(page, i + 1);
      entryStart = i + 1;
      continue;
    }
    if (text.length + fresh.length > 20 || (ROUND_STARTS.has(page.id) && text.length >= 10)) maybeEmit(i);
    text.push(...fresh);
  }
  maybeEmit(finale);
  book.pages.slice(finale).forEach((p, i) => preserve(p, finale + i + 1));
  return rounds;
}
