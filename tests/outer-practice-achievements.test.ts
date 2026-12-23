import { describe, it, expect } from 'vitest';
import type { Pickup } from '../src/entities/pickups';
import { ITEM_BY_ID } from '../src/content/items';
import { authoredOuterPractice, stampOuterPractice } from '../src/game/outer-practice-achievements';
import { contentIds } from '../src/game/completion';

describe('authored landmark achievements', () => {
  function pickup(): Pickup {
    return { type: 'item', outerRewardId: 'port:freediving', item: ITEM_BY_ID.get('freediving'), taken: false, x: 101.5, y: 66.25, z: 303.5 } as Pickup;
  }
  it('trusts runtime identity rather than coordinates or snapshot/item fields; a moved original counts', () => {
    const p = pickup();
    expect(authoredOuterPractice(p)).toBeUndefined();
    stampOuterPractice(p,p.outerRewardId!);
    expect(authoredOuterPractice(p)).toEqual({source:'port:freediving',item:'freediving'});
    expect(authoredOuterPractice({...p})).toBeUndefined();
    p.x+=1;
    expect(authoredOuterPractice(p)).toEqual({source:'port:freediving',item:'freediving'});
    p.taken=true;
    expect(authoredOuterPractice(p)).toBeUndefined();
  });
  it('excludes retired rows, but requires book completion and the landmark practices for current 100%', () => {
    const active = contentIds().achievements;
    for(const id of ['book.page.54','book.page.100','book.page.7','book.page.69','projections.converted','projections.destroyed','completion.full']) expect(active).not.toContain(id);
    for(const id of ['book.section.tutorial','book.section.achievements','book.section.practices','book.back','book.complete','meditation.kundalini','landmark.port','landmark.ice','landmark.mountain','landmark.desert.journey']) expect(active).toContain(id);
  });
});
