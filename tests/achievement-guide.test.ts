import { describe, expect, it } from 'vitest';
import texts from './fixtures/achievement-guide-text.json';
import { guideText } from '../src/content/book/achievement-guide';
import { GUIDE_IMAGE_IDS } from '../src/content/book/achievement-guide-image-ids';
import { encodeRunSnapshot } from '../src/save/run-snapshot';
import { decodeRunSnapshot } from '../src/save/run-snapshot-parse';
import { sampleSnapshot } from './helpers/run-snapshot';
import { ACHIEVEMENTS } from '../src/content/achievements';
import { ACHIEVEMENT_GUIDE_START, TOTAL_GUIDE_PAGES } from '../src/content/book/practice-guide';
import { GUIDE_PAGES } from '../src/content/book/achievement-guide';
import { loadBook, readingBook, panelAt, panelById } from '../src/content/book';
import { resolveImage } from '../src/content/book/images';
import { RootsBook, rootsLayout } from '../src/game/roots-book';

const layout = rootsLayout();
function lap(book: RootsBook) {
  for (const room of [...layout.ring.slice(1), layout.ring[0]]) book.enterRoom(room);
}
describe('100 wall panels between the tutorial and book', () => {
  it('creates exactly one bilingual panel per stable active achievement', () => {
    const found: string[] = [];
    const authored = loadBook('en');
    const english = readingBook(authored), spanish = readingBook(loadBook('es'));
    const rooms = [...layout.ring, 'roots-door'] as const;
    for (let page = ACHIEVEMENT_GUIDE_START; page < ACHIEVEMENT_GUIDE_START + GUIDE_PAGES; page++) for (const room of rooms) for (const side of ['north','south'] as const) {
      const en=panelAt(english,page,room as import('../src/content/book').RoomKey,side,'easy');
      const es=panelAt(spanish,page,room as import('../src/content/book').RoomKey,side,'easy');
      expect(en.id).toBe(es.id); expect(en.layout).toBe(es.layout);
      if (en.layout !== 'image' || es.layout !== 'image') continue;
      found.push(en.id.slice(6));
      expect(resolveImage(en.image)?.kind).toBe('achievement');
      expect(resolveImage(es.image)?.kind).toBe('achievement');
      expect(panelById(spanish,en.id)).toEqual(es);
    }
    expect(found).toEqual(ACHIEVEMENTS.map(a=>a.id));
    expect([...GUIDE_IMAGE_IDS]).toEqual(found);
    expect(new Set(found).size).toBe(100);
    // Images are real UI captures: text changes require recapturing, never stale captions.
    for (const id of found) for (const lang of ['en','es'] as const) {
      expect(guideText(id,lang)).toEqual((texts[lang] as Record<string, {name:string; description:string}>)[id]);
    }
    expect(GUIDE_PAGES).toBe(5);
    expect(english.pages.slice(ACHIEVEMENT_GUIDE_START - 1, ACHIEVEMENT_GUIDE_START - 1 + GUIDE_PAGES).map(p=>p.id)).toEqual(['achievements-1','achievements-2','achievements-3','achievements-4','achievements-5']);
    expect(english.pages[7 + TOTAL_GUIDE_PAGES]).toBe(authored.pages[7]);
    expect(english.pages.at(-1)?.id).toBe(authored.pages.at(-1)?.id);
    expect(panelAt(english,ACHIEVEMENT_GUIDE_START + GUIDE_PAGES - 1,'roots-door','south','easy').layout).toBe('blank');
  });
  it('inserts guide between page 7 and 8 but leaves saved page numbers and last-page completion unchanged', () => {
    const b=new RootsBook({pages:82,current:7,guidePages:GUIDE_PAGES});
    expect(b.current).toBe(7); expect(b.shown).toBe(7);
    lap(b); expect(b.shown).toBe(8);
    for(let i=0;i<5;i++) lap(b);
    expect(b.shown).toBe(13); expect(b.current).toBe(7);
    for(const room of layout.rooms) b.enterRoom(room);
    expect(b.endRun()).toBe(true); expect(b.current).toBe(8);
    const last=new RootsBook({pages:82,current:82,guidePages:GUIDE_PAGES});
    expect(last.atBookEnd).toBe(true); expect(last.shown).toBe(87);
  });
  it('does not silently skip the book title when a run ends in the guide', () => {
    const b=new RootsBook({pages:82,current:8,guidePages:GUIDE_PAGES});
    for(const room of layout.rooms) b.enterRoom(room);
    expect(b.endRun()).toBe(false); expect(b.current).toBe(8);
  });
  it('restores legacy physical book pages into the visual stream and retains new virtual snapshots', () => {
    const b=new RootsBook({pages:82,current:8,guidePages:GUIDE_PAGES});
    const old = {visited:[],shown:8,last:null,steps:0,painted: layout.rooms.map(r=>[r,8] as [string,number]),here:null,ended:false};
    b.importState(old); expect(b.shown).toBe(13); expect(b.wallPage(layout.start)).toBe(13);
    const current=b.exportState(); expect(current.guideVersion).toBe(1);
    const r=new RootsBook({pages:82,current:8,guidePages:GUIDE_PAGES});
    r.importState(current); expect(r.shown).toBe(13); expect(r.wallPage(layout.start)).toBe(13);
    const guide = new RootsBook({pages:82,current:8,guidePages:GUIDE_PAGES});
    lap(guide); lap(guide);
    const snapshot=sampleSnapshot();
    snapshot.extra.book=guide.exportState();
    const saved=decodeRunSnapshot(encodeRunSnapshot(snapshot));
    expect(saved?.extra.book?.guideVersion).toBe(1);
    const resumed=new RootsBook({pages:82,current:8,guidePages:GUIDE_PAGES});
    resumed.importState(saved!.extra.book!);
    expect(resumed.shown).toBe(10); expect(resumed.current).toBe(8);
  });
});
