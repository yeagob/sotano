// The Roots' book: which page the walls show, when the page advances, and when a panel may turn.
// The rules are in docs/design/built/levels/roots/PAGES.md. Pure: no DOM, no Three.js. The game
// feeds it room-enter events, run-end events and a camera test, and reads back the page each room
// should show now and the number of the page stone.

import { TUTORIAL_CELLS } from '../content/rooms';
import { TUTORIAL_LAYOUT, tutorialPlan, type PlanRoom, type Side } from '../world/floorplan';

/** The first page of the hidden book. Pages before it are tutorial pages (PAGES §4). */
export const FIRST_BOOK_PAGE = 8;

/** Net steps around the ring that make one lap (PAGES §2). */
export const LAP_STEPS = 10;

/** The Roots' rooms by template id, derived from the plan (floorplan.ts) and the cell templates. */
export interface RootsLayout {
  /** The ten ring rooms in forward order, starting at the start room. */
  readonly ring: readonly string[];
  /** The way down: a spur off the start room, not on the ring. */
  readonly door: string;
  /** The room every run starts in. */
  readonly start: string;
  /** Every room of the Roots: the ring, then the way down. */
  readonly rooms: readonly string[];
  /** Per room, the room itself and every room joined to it by a straight line of open doors (PAGES §3). */
  readonly sight: Readonly<Record<string, readonly string[]>>;
}

export interface RootsBookOptions {
  /** How many pages the book files hold; the last page number. */
  pages: number;
  /** The saved current page, kept as saved. The walls show at most `pages`. */
  current: number;
  /** The first page of the hidden book. Default `FIRST_BOOK_PAGE`. */
  firstBookPage?: number;
  /** Optional virtual guide pages inserted ahead of the book, leaving book IDs unchanged. */
  guidePages?: number;
  /** Visible pages inserted by cursor v1 (achievements only), before catalogue v2. */
  priorGuidePages?: number;
  /** Present practices first while retaining the original achievement-first save coordinates. */
  practiceGuideFirst?: boolean;
  /** Stable authored intervals represented by a single displayed round. */
  authoredRounds?: readonly { first: number; last: number }[];
  onForwardTurn?: (from: number, to: number) => void;
  /** Camera test: true when the room lies inside the view frustum. Its panels never turn then. Default: never. */
  inView?: (room: string) => boolean;
  /** The Roots' layout. Default: `rootsLayout()`. */
  layout?: RootsLayout;
}

const SIDES: Side[] = ['N', 'E', 'S', 'W'];

function buildLayout(): RootsLayout {
  const plan = tutorialPlan();
  const rooms = plan.rooms;
  const nameOf = (r: PlanRoom): string => {
    const cell = TUTORIAL_CELLS[TUTORIAL_LAYOUT[r.gz][r.gx]];
    if (!cell) throw new Error(`roots-book: no cell template for grid (${r.gx}, ${r.gz})`);
    return cell.template;
  };

  const bosses = rooms.filter(r => r.type === 'boss');
  if (bosses.length !== 1) throw new Error(`roots-book: expected one way-down room, found ${bosses.length}`);
  const door = bosses[0];
  const start = rooms[plan.start];
  const ringRooms = rooms.filter(r => r !== door);
  const ringNeighbours = (r: PlanRoom): PlanRoom[] => {
    const out: PlanRoom[] = [];
    for (const side of SIDES) {
      const id = r.links[side];
      if (id !== undefined && rooms[id] !== door) out.push(rooms[id]);
    }
    return out;
  };
  for (const r of ringRooms) {
    if (ringNeighbours(r).length !== 2) throw new Error(`roots-book: ring room ${nameOf(r)} must join two ring rooms`);
  }

  // Forward is the way the start room's west neighbour leads (PAGES §2: toward the Sanctuary, from the start room west into the gift room).
  const west = start.links.W;
  if (west === undefined) throw new Error('roots-book: the start room has no west neighbour to walk forward into');
  const order: PlanRoom[] = [start];
  let prev = start;
  let cur = rooms[west];
  while (cur !== start) {
    order.push(cur);
    const next = ringNeighbours(cur).find(n => n !== prev);
    if (!next) throw new Error('roots-book: the ring is broken');
    prev = cur;
    cur = next;
    if (order.length > ringRooms.length) throw new Error('roots-book: the ring does not close at the start room');
  }
  if (order.length !== ringRooms.length) throw new Error('roots-book: the ring misses rooms');

  const sight: Record<string, readonly string[]> = {};
  for (const r of rooms) {
    const seen = [nameOf(r)];
    for (const side of SIDES) {
      let id = r.links[side];
      while (id !== undefined) {
        seen.push(nameOf(rooms[id]));
        id = rooms[id].links[side];
      }
    }
    sight[nameOf(r)] = seen;
  }

  const ring = order.map(nameOf);
  const doorName = nameOf(door);
  return {
    ring,
    door: doorName,
    start: nameOf(start),
    rooms: [...ring, doorName],
    sight,
  };
}

let cachedLayout: RootsLayout | undefined;

/** The Roots' layout, derived once from `tutorialPlan()` and `TUTORIAL_CELLS`. */
export function rootsLayout(): RootsLayout {
  if (!cachedLayout) cachedLayout = buildLayout();
  return cachedLayout;
}

/**
 * The state of the book in one game. Create it with the saved current page, call `enterRoom` for
 * every room the player enters, `endRun` when a run ends (death) and `startRun` for a new run (R,
 * "New run", a new seed). `wallPage` answers the page a room should show now; `pageStone` the number
 * the page stone shows. A new instance begins its first run in the start room.
 */
function roundForSource(rounds: readonly { last: number }[], page: number): number {
  const at = rounds.findIndex(round => page <= round.last);
  return at < 0 ? rounds.length : at + 1;
}

/** A run's walk through the Roots, as a run save keeps it (RootsBook.exportState). */
export interface RootsBookState { visited: string[]; shown: number; last: string | null; steps: number; painted: [string, number][]; here: string | null; ended: boolean; guideVersion?: 1 | 2; guidePages?: number }

export class RootsBook {
  readonly layout: RootsLayout;
  private readonly pages: number;
  private readonly sourcePages: number;
  private readonly guidePages: number;
  private readonly priorGuidePages: number;
  private readonly practicePagesBeforeAchievements: number;
  private readonly authoredRounds?: RootsBookOptions['authoredRounds'];
  private readonly onForwardTurn?: RootsBookOptions['onForwardTurn'];
  private readonly firstBook: number;
  private readonly inView: (room: string) => boolean;
  private readonly index: Map<string, number>;
  private savedCurrent: number;
  private shownPage = 1;
  /** Set by the last `enterRoom` when the shown page turned back one page (cleared by every entry). */
  private turnedBack: { from: number; page: number } | undefined;
  /** The page the last room entry turned back from and to, or undefined when the shown page did not go back. */
  get turn(): { from: number; page: number } | undefined { return this.turnedBack; }
  private painted = new Map<string, number>();
  private visited = new Set<string>();
  /** A watched terminal-page visit in this play session, not a browsing/imported restore flag. */
  private lastPageVisits = new Set<string>();
  private last: string | undefined;
  private steps = 0;
  private ended = false;
  private here: string | undefined;

  constructor(options: RootsBookOptions) {
    if (!Number.isInteger(options.pages) || options.pages < 1) throw new Error(`roots-book: pages must be at least 1, got ${options.pages}`);
    if (!Number.isInteger(options.current) || options.current < 1) throw new Error(`roots-book: current page must be at least 1, got ${options.current}`);
    this.layout = options.layout ?? rootsLayout();
    this.sourcePages = options.pages;
    this.guidePages = options.guidePages ?? 0;
    this.priorGuidePages = options.priorGuidePages ?? this.guidePages;
    this.practicePagesBeforeAchievements = options.practiceGuideFirst ? this.guidePages - this.priorGuidePages : 0;
    this.onForwardTurn = options.onForwardTurn;
    this.authoredRounds = options.authoredRounds;
    this.pages = (this.authoredRounds?.length ?? options.pages) + this.guidePages;
    this.savedCurrent = options.current;
    this.firstBook = options.firstBookPage ?? FIRST_BOOK_PAGE;
    this.inView = options.inView ?? (() => false);
    this.index = new Map(this.layout.ring.map((room, i) => [room, i]));
    this.beginRun();
  }

  /** The current page: the one the player has reached, as saved. Advances only in `endRun`. */
  get current(): number { return this.savedCurrent; }

  /** A saved page advance has reached this edition's real last book page, not a browsing position. */
  get atBookEnd(): boolean { return this.pages >= this.firstBook && this.savedCurrent === this.sourcePages; }

  /** A reader already at the real end has returned to every last-page room in this session. */
  get reviewedLastPage(): boolean {
    return !this.ended && this.atBookEnd && this.shownPage === this.pages
      && this.lastPageVisits.size === this.layout.rooms.length;
  }

  /** The page the walls show in this run. Starts at the current page; changes only by browsing. */
  get shown(): number { return this.shownPage; }

  /** The Roots' room the player is in, or undefined outside the Roots. */
  get location(): string | undefined { return this.here; }

  /** The last page the book files hold that a run may reach. */
  private top(): number {
    const page = Math.min(this.savedCurrent, this.sourcePages);
    return this.guidePages && page === this.firstBook ? page : this.displayPage(page);
  }

  /** Maps old stored book numbers to presentation pages without modifying saved progression. */
  displayPage(bookPage: number): number {
    const round = this.authoredRounds ? roundForSource(this.authoredRounds, bookPage) : bookPage;
    return round >= this.firstBook ? round + this.guidePages : round;
  }

  /** Encode the cursor in the old authored numbering, not the current visual layout. */
  private cursorAnchor(displayed: number): number {
    const offset = displayed - this.firstBook;
    if (offset >= 0 && offset < this.guidePages && this.practicePagesBeforeAchievements) {
      // Save anchors keep achievements then practices; new potion anchors are appended after both.
      return offset < this.practicePagesBeforeAchievements
        ? displayed + this.priorGuidePages
        : displayed - this.practicePagesBeforeAchievements;
    }
    if (!this.authoredRounds || offset < this.guidePages) return displayed;
    return (this.authoredRounds[displayed - this.guidePages - 1]?.first ?? this.sourcePages) + this.guidePages;
  }
  authoredPage(displayed: number): number { return displayed >= this.firstBook + this.guidePages ? displayed - this.guidePages : displayed; }


  /** A room was entered (the game's room-enter moment). Rooms outside the Roots only move the player out. */
  enterRoom(room: string): void {
    this.turnedBack = undefined;
    const ringAt = this.index.get(room);
    if (ringAt === undefined && room !== this.layout.door) {
      this.here = undefined;
      return;
    }
    this.here = room;
    this.visited.add(room);
    if (this.atBookEnd && this.shownPage === this.pages) this.lastPageVisits.add(room);
    if (room === this.layout.door) return;
    if (this.last === undefined) {
      this.last = room;
      return;
    }
    if (room === this.last) return;

    const n = this.layout.ring.length;
    const from = this.index.get(this.last)!;
    const to = ringAt!;
    if (to === (from + 1) % n) this.steps += 1;
    else if (to === (from - 1 + n) % n) this.steps -= 1;
    else this.steps = 0;
    this.last = room;

    if (this.steps >= LAP_STEPS) {
      this.steps = 0;
      if (this.shownPage < this.pages) {
        this.shownPage += 1;
        // Paint the current room with the new page immediately, so the player
        // sees the new page as they walk in (issue #212).
        this.painted.set(room, this.shownPage);
        this.flushOutOfSight();
        this.onForwardTurn?.(this.shownPage - 1, this.shownPage);
      }
    } else if (this.steps <= -LAP_STEPS) {
      this.steps = 0;
      if (this.shownPage > 1) {
        this.turnedBack = { from: this.shownPage, page: this.shownPage - 1 };
        this.shownPage -= 1;
      }
    }
  }

  /**
   * The run ends (the death screen opens, or a new run replaces it). The decision is taken once per
   * run: the current page advances by one if every room of the Roots was entered in this run and the
   * current page is below the last page. When it advances, the shown page follows so the player can
   * browse the new page immediately. Returns true when the current page advanced.
   */
  endRun(): boolean {
    if (this.ended) return false;
    this.ended = true;
    if (this.visited.size < this.layout.rooms.length) return false;
    // At the tutorial/book boundary the guide is new; do not skip the book title if the player leaves it mid-guide.
    if (this.guidePages && this.savedCurrent === this.firstBook && this.shownPage < this.displayPage(this.firstBook)) return false;
    if (this.savedCurrent >= this.sourcePages) return false;
    const round = this.authoredRounds && this.authoredRounds[roundForSource(this.authoredRounds, this.savedCurrent) - 1];
    this.savedCurrent = (round?.last ?? this.savedCurrent) + 1;
    this.shownPage = this.top();
    return true;
  }

  /** What this run's walk through the Roots decided so far (RUN-SAVE §6.2): the rooms entered (they decide whether the
   *  page advances at the end), the shown page, the lap in progress and the page each room shows. */
  exportState(): RootsBookState {
    return {
      visited: [...this.visited], shown: this.cursorAnchor(this.shownPage), last: this.last ?? null, steps: this.steps,
      painted: [...this.painted].map(([room, page]) => [room, this.cursorAnchor(page)]), here: this.here ?? null, ended: this.ended, ...(this.guidePages ? { guideVersion: this.guidePages === this.priorGuidePages ? 1 as const : 2 as const } : {}),
      ...(this.guidePages !== this.priorGuidePages ? { guidePages: this.guidePages } : {}),
    };
  }

  /** The walk back from a run save. Pages are kept inside the book's range. */
  importState(s: RootsBookState): void {
    this.lastPageVisits.clear();
    this.visited = new Set(s.visited.filter(r => this.layout.rooms.includes(r) || r === this.layout.door));
    const restore = (n: number) => {
      if (!s.guideVersion) return this.displayPage(n);
      // A v1 cursor stores only achievements. A v2 cursor still stores achievements before practices,
      // regardless of their displayed order; an authored cursor retains its stable source round.
      const oldGuidePages = s.guideVersion === 1 ? this.priorGuidePages : s.guidePages ?? this.guidePages;
      if (n >= this.firstBook + oldGuidePages) return this.displayPage(n - oldGuidePages);
      if (n < this.firstBook || !this.practicePagesBeforeAchievements) return n;
      return n < this.firstBook + this.priorGuidePages
        ? n + this.practicePagesBeforeAchievements
        : Math.min(n - this.priorGuidePages, this.firstBook + this.practicePagesBeforeAchievements - 1);
    };
    this.shownPage = Math.min(Math.max(1, Math.floor(restore(s.shown))), this.pages);
    this.last = s.last ?? undefined;
    this.steps = s.steps;
    this.painted = new Map(s.painted.filter(([r]) => this.layout.rooms.includes(r)).map(([r, p]) => [r, Math.min(Math.max(1, restore(p)), this.pages)] as const));
    this.here = s.here ?? undefined;
    this.ended = s.ended;
  }

  /** A new run: a run still open ends first (once), then the walls show the current page again. */
  startRun(): void {
    this.endRun();
    this.beginRun();
  }

  private beginRun(): void {
    this.shownPage = this.top();
    this.painted = new Map(this.layout.rooms.map(room => [room, this.shownPage] as const));
    this.visited = new Set();
    this.lastPageVisits.clear();
    this.last = undefined;
    this.steps = 0;
    this.ended = false;
    this.here = undefined;
    this.enterRoom(this.layout.start);
  }

  /**
   * Update painted pages for all rooms that are out of sight from the current location.
   * This ensures panels are ready when the player walks into those rooms after a page turn.
   */
  private flushOutOfSight(): void {
    const shown = this.shownPage;
    const sight = this.here !== undefined ? this.layout.sight[this.here] : [];
    for (const room of this.layout.rooms) {
      if (this.painted.get(room) !== shown && !sight.includes(room) && !this.inView(room)) {
        this.painted.set(room, shown);
      }
    }
  }

  /**
   * The page a room of the Roots should show now. A room keeps the page it shows while the player is
   * in its sight set or the camera sees it, and takes the shown page otherwise.
   */
  wallPage(room: string): number {
    const painted = this.painted.get(room);
    if (painted === undefined) throw new Error(`roots-book: ${room} is not a room of the Roots`);
    const shown = this.shownPage;
    if (painted === shown) return shown;
    const inSight = this.here !== undefined && this.layout.sight[this.here].includes(room);
    if (inSight || this.inView(room)) return painted;
    this.painted.set(room, shown);
    return shown;
  }

  unseen(room: string): boolean {
    if (this.here === undefined) return !this.inView(room);
    return room !== this.here && (!this.layout.sight[this.here]!.includes(room) || !this.inView(room));
  }

  lessonDone(room: string): boolean {
    const ring = this.layout.ring;
    return this.shownPage > 1 || (ring.filter(r => this.visited.has(r)).length >= ring.length - 1 && (room === this.layout.door || this.visited.has(room)));
  }

  /** The number the page stone shows (PAGES §4): the start room's page, or null on a tutorial page. */
  pageStone(): number | null {
    const page = this.wallPage(this.layout.start);
    return page >= this.firstBook + this.guidePages ? page - this.guidePages : null;
  }
}
