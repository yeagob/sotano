import { afterEach, describe, expect, it } from 'vitest';
import { ENEMY_BUDGET } from '../src/content/enemies';
import { AIR, MAT, mat } from '../src/content/materials';
import { ROOM_TEMPLATES } from '../src/content/rooms';
import { authorizedLesson, DAILY_READING_LANGUAGE, DAILY_READING_RELEASE_ENABLED, dailyLesson, paginateReading, readingDay, type AuthorizedReadingEdition } from '../src/content/daily-reading';
import { tileFor } from '../src/content/tiles';
import { RunRandom } from '../src/core/rng';
import { arrivalYaw } from '../src/game/checkpoint';
import { locale, setLocale, t } from '../src/i18n';
import { dailyReadingMounts, readingPanelDate, readingPanelLabel } from '../src/render/daily-reading-wall';
import { captureWorld, restoreWorld } from '../src/save/run-world';
import { carveFloor, createDungeonWorld, floorFingerprint, planDungeon } from '../src/world/floor';
import { readingEntranceMark } from '../src/world/daily-reading-room';

function carve(seed: number, easyRoots: boolean, enabled: boolean) {
  const rr = new RunRandom(seed), plan = planDungeon(rr), w = createDungeonWorld(rr, plan);
  w.enableLog();
  const options = { templates: ROOM_TEMPLATES, pedestalItem: () => null, enemies: ENEMY_BUDGET,
    clearRootsDressing: true, rootsExitAltarBehind: true, easyRoots, mastery: easyRoots ? 100 : 0, dailyReadingRoom: enabled };
  const f = carveFloor(w, rr, 0, plan.plans[0], options);
  const lower = carveFloor(w, rr, 1, plan.plans[1], options);
  return { w, f, lower };
}

describe('optional chamber geometry and compatibility (#1261)', () => {
  for (const [seed, easy] of [[42, false], [0xbeef, true]] as const) {
    it('carves only the blank cells and plugs, preserving all plans, rewards, lower floor and legacy baseline', { timeout: 120000 }, () => {
      const old = carve(seed, easy, false), next = carve(seed, easy, true);
      expect(old.f.dailyReading).toBeUndefined();
      const { dailyReading, ...newFloor } = next.f;
      const r = dailyReading!;
      expect(r).toBeDefined();
      expect(newFloor).toEqual(old.f);
      expect(next.lower).toEqual(old.lower);
      expect(floorFingerprint(next.w, 1)).toEqual(floorFingerprint(old.w, 1));
      expect(Math.abs(arrivalYaw(next.f))).toBeCloseTo(Math.PI);
      expect(Math.abs(next.f.spawn[0] - (r.entranceX + .5))).toBe(1);
      expect(r.entranceZ).toBeLessThan(next.f.spawn[2]); 
      const w = next.w;
      let marked = 0;
      for (let dx = -1; dx <= 1; dx++) for (let dy = 0; dy < 3; dy++) {
        const front = w.get(r.entranceX + dx, r.y0 + dy, r.entranceZ);
        expect(front).toBe(readingEntranceMark(dx, dy) ? MAT.dirt : MAT.softloam);
        if (front === MAT.dirt) marked++;
        expect(w.get(r.entranceX + dx, r.y0 + dy, r.entranceZ - 1)).toBe(MAT.dirt);
        expect(mat(front).hp).toBe(mat(MAT.dirt).hp);
        expect(mat(front).tier).toBe(0);
      }
      expect(marked).toBe(5);
      expect(tileFor(MAT.softloam, 4)).toBe(MAT.loam);
      for (let z = r.z0; z < r.z0 + r.d; z++) for (let x = r.x0; x < r.x0 + r.w; x++) {
        expect(w.get(x, r.y0, z)).toBe(AIR);
        expect(w.get(x, r.y0 + 1, z)).toBe(AIR);
        expect(w.get(x, r.y0 - 1, z)).not.toBe(AIR);
        expect(w.get(x, r.y0 + r.height, z)).not.toBe(AIR);
      }
      for (let i = 0; i < old.w.data.length; i++) {
        if (old.w.generatedAt(i) === w.generatedAt(i)) continue;
        const [x,y,z] = w.coords(i);
        const chamber = x >= r.x0 - 1 && x <= r.x0 + r.w && z >= r.z0 - 1 && z <= r.z0 + r.d &&
          y >= r.y0 - 1 && y <= r.y0 + r.height;
        const plug = Math.abs(x - r.entranceX) <= 1 && y >= r.y0 && y <= r.y0 + 2 && z === r.entranceZ;
        if (!chamber && !plug) throw new Error('Unrelated voxel changed at ' + [x,y,z]);
      }
      expect(w.loggedCells()).toEqual([]);
      // The room is isolated: neither floor plan nor room index can accidentally start an encounter inside it.
      for (const room of old.f.rooms) {
        expect(r.x0 + r.w <= room.x0 || r.x0 >= room.x0 + room.w || r.z0 + r.d <= room.z0 || r.z0 >= room.z0 + room.d).toBe(true);
      }
      // A simple tunnel can be dug normally one head/feet cell at a time; the wall behind it is the second layer.
      for (let z = r.entranceZ; z >= r.entranceZ - 1; z--) for (let dy = 0; dy < 2; dy++) {
        w.writeBlock(w.idx(r.entranceX, r.y0 + dy, z), AIR);
      }
      for (let z = r.entranceZ + 1; z >= r.z0; z--) {
        expect(w.get(r.entranceX,r.y0,z)).toBe(AIR);
        expect(w.get(r.entranceX,r.y0 + 1,z)).toBe(AIR);
        expect(w.get(r.entranceX,r.y0 - 1,z)).not.toBe(AIR);
      }
      const saved = captureWorld({ w, floors: [0,1], stories: [], terrain: null });
      expect(restoreWorld(old.w, saved)).toMatchObject({ ok: false, reason: 'fingerprint' });
      expect(restoreWorld(w, saved)).toMatchObject({ ok: true });
      const mounts = dailyReadingMounts(r);
      expect(mounts.length).toBe(19);
      expect(mounts[0]!.x).toBe(r.entranceX+.5);
      for (const m of mounts) {
        expect(m.y - m.h / 2).toBeGreaterThan(r.y0);
        expect(m.y + m.h / 2).toBeLessThan(r.y0 + r.height);
      }
    });
  }
});
describe('daily calendar, exact pagination and rights gate', () => {
  afterEach(() => setLocale('en'));
  it('uses local dates, never skips one of the 365 lessons in leap years', () => {
    expect(readingDay(new Date(2027,0,1))).toMatchObject({ date: '2027-01-01', day:1, lesson:1 });
    expect(readingDay(new Date(2027,11,31))).toMatchObject({ day:365, lesson:365 });
    expect(readingDay(new Date(2028,1,29))).toMatchObject({ day:60, lesson:59 });
    expect(readingDay(new Date(2028,2,1))).toMatchObject({ day:61, lesson:60 });
    expect(readingDay(new Date(2028,11,31))).toMatchObject({ day:366, lesson:365 });
  });
  it('preserves every character including punctuation and whitespace, and reports any excerpt explicitly', () => {
    const source = 'One, two.\n\nThree and four!  Five. Six. Seven.';
    const all = paginateReading(source, 19, s => s.length <= 18);
    expect(all.pages.join('') + all.remaining).toBe(source);
    expect(all.remaining).toBe('');
    expect(all.pages.every(s => s.length <= 18)).toBe(true);
    const short = paginateReading(source, 2, s => s.length <= 18);
    expect(short.remaining.length).toBeGreaterThan(0);
    expect(short.pages.join('') + short.remaining).toBe(source);
    expect(paginateReading('indivisible', 3, s=>s.length<3)).toEqual({ pages:[], remaining:'indivisible' });
  });
  it('requires an explicitly verified complete English edition; no real pack is bundled', () => {
    const day = readingDay(new Date(2027,0,1));
    expect(DAILY_READING_RELEASE_ENABLED).toBe(false);
    expect(DAILY_READING_LANGUAGE).toBe('en');
    expect(dailyLesson(day)).toBeNull();
    const pack: AuthorizedReadingEdition = { edition:'Synthetic QA edition', permissionRef:'synthetic metadata', territory:'worldwide',
      gamesAndDistribution:true, exactText:true, language:'en',
      lessons:Array.from({length:365},(_,i)=>({number:i+1,text:'Neutral QA fixture ' + (i+1)})) };
    for (const language of ['en', 'es']) {
      setLocale(language);
      expect(authorizedLesson(pack, day)).toEqual(pack.lessons[0]);
      expect(dailyLesson(day)).toBeNull();
    }
    const wrongLanguage = { ...pack, language: 'es' } as unknown as AuthorizedReadingEdition;
    expect(authorizedLesson(wrongLanguage, day)).toBeNull();
    expect(authorizedLesson({...pack,permissionRef:''},day)).toBeNull();
    expect(authorizedLesson({...pack,lessons:pack.lessons.slice(1)},day)).toBeNull();
  });
  it('uses the same English signboard, preview, navigation and date under either active UI language', () => {
    const date = new Date(2027, 0, 1);
    const copy = () => [
      readingPanelLabel('reading.title'),
      readingPanelLabel('reading.dayLesson', { day: 1, lesson: 1 }),
      readingPanelDate(date),
      readingPanelLabel('reading.preview'),
      readingPanelLabel('reading.unavailable'),
      readingPanelLabel('reading.pageOrder', { n: 8 }),
      readingPanelLabel('reading.excerpt'),
      readingPanelLabel('reading.fixture'),
      readingPanelLabel('reading.fixture2'),
      readingPanelLabel('reading.fixture3'),
    ];
    setLocale('en');
    const english = copy();
    expect(english.slice(0, 7)).toEqual([
      'A Course in Miracles', 'Day 1 · Lesson 1', 'Friday, January 1, 2027',
      'Layout preview only · No course text', 'Reading not available',
      'Read the numbered panels in order · 8 pages', 'Excerpt · Text continues beyond this room',
    ]);
    expect(english[7]).toMatch(/^Layout test only\./);
    expect(english[8]).toMatch(/^The date and panel numbers/);
    expect(english[9]).toMatch(/^No course content/);
    setLocale('es');
    expect(copy()).toEqual(english);
    expect(locale()).toBe('es');
    expect(t('menu.play')).toBe('Partida nueva');
  });
});
