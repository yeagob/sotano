import type { Pickup } from '../entities/pickups';
import type { GameEvents } from './events';

type Award = GameEvents['outerPracticeCollected'];
const authored = new WeakMap<Pickup, Award>();

/** Runtime provenance: snapshot fields or an ordinary pickup cannot mint an authored source. */
export function stampOuterPractice(p: Pickup, source: string): void {
  if (p.type === 'item' && p.item) {
    authored.set(p, { source, item: p.item.id });
  }
}

/** A regenerated pickup matched on restore keeps its authored identity, even after normal block displacement. */
export function authoredOuterPractice(p: Pickup): Award | undefined {
  const a = authored.get(p);
  if (!a || p.taken || p.outerRewardId !== a.source || p.item?.id !== a.item) return;
  return { source: a.source, item: a.item };
}
