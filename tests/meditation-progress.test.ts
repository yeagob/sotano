import { afterEach, describe, expect, it, vi } from 'vitest';
import { AchievementKeeper } from '../src/game/achievement-keeper';
import { MeditationApp } from '../src/game/meditation-app';
import { MeditationView } from '../src/game/meditation-view';
import { loadMeta, type MetaStore } from '../src/game/meta';
import { SECRET_SEQUENCE_IDS, SEQUENCE_IDS, type SequenceId } from '../src/content/presences/meditations';
import { setLocale } from '../src/i18n';

afterEach(() => {
  vi.unstubAllGlobals();
  setLocale('en');
});

function keeper() {
  let kept: string | null = null;
  const store: MetaStore = { read: () => kept, write: text => { kept = text; return true; } };
  return new AchievementKeeper(loadMeta(store), store);
}

function library(app: MeditationApp, sittings: (id: SequenceId) => number) {
  const elements: any[] = [];
  const createElement = () => {
    const node: any = {
      children: [], dataset: {}, style: { setProperty: vi.fn() }, attributes: new Map<string, string>(),
      setAttribute(key: string, value: string) { this.attributes.set(key, value); },
      append(...items: unknown[]) { this.children.push(...items); },
      appendChild(item: unknown) { this.children.push(item); },
      replaceChildren() { this.children.length = 0; },
    };
    elements.push(node);
    return node;
  };
  vi.stubGlobal('document', { createElement });
  const view = Object.assign(Object.create(MeditationView.prototype), { root: createElement(), ui: createElement(), sittings });
  app.screen = 'library';
  app.selected = `seq:${SEQUENCE_IDS[0]}`;
  view.render(app);
  return Object.fromEntries(elements.filter(e => e.className?.split(' ').includes('card')).map(card => {
    const swatch = card.children.find((c: any) => c.className?.startsWith('swatch'));
    return [card.dataset.id.slice(4), [swatch.className, swatch.attributes.get('aria-label')]];
  }));
}

describe('the progress of each meditation', () => {
  it.each([...SEQUENCE_IDS, ...SECRET_SEQUENCE_IDS])('counts %s from none to three and stays there', id => {
    const k = keeper();
    const seen = [k.sittings(id)];
    for (let i = 0; i < 4; i++) {
      k.track('meditationComplete', { meditation: id, source: 'vault', seconds: 30 }, 1);
      seen.push(k.sittings(id));
    }
    expect(seen).toEqual([0, 1, 2, 3, 3]);
    for (const other of [...SEQUENCE_IDS, ...SECRET_SEQUENCE_IDS]) if (other !== id) expect(k.sittings(other)).toBe(0);
  });

  it('keeps the secret sittings at three once their shared achievement is unlocked', () => {
    const k = keeper();
    for (const id of SECRET_SEQUENCE_IDS) for (let i = 0; i < 3; i++) k.track('meditationComplete', { meditation: id, source: 'vault', seconds: 30 }, 1);
    expect(k.unlocked('meditation.kundalini')).toBe(true);
    expect(SECRET_SEQUENCE_IDS.map(id => k.sittings(id))).toEqual([3, 3, 3]);
  });

  it('draws the count on each card, in both languages', () => {
    const count: Partial<Record<SequenceId, number>> = { dusk: 1, night: 2, box: 3 };
    const sittings = (id: SequenceId) => count[id] ?? 0;
    const cards = library(new MeditationApp(), sittings);
    expect(cards.ground).toEqual(['swatch sat-0', 'Completed 0 of 3 times']);
    expect(cards.dusk).toEqual(['swatch sat-1', 'Completed 1 of 3 times']);
    expect(cards.night).toEqual(['swatch sat-2', 'Completed 2 of 3 times']);
    expect(cards.box).toEqual(['swatch sat-3', 'Completed 3 of 3 times']);
    setLocale('es');
    expect(library(new MeditationApp(), sittings).night[1]).toBe('Completada 2 de 3 veces');
  });

  it('adds the sitting the visit will record, without passing three', () => {
    const app = new MeditationApp();
    app.earned = 'dusk';
    expect(library(app, () => 1).dusk[0]).toBe('swatch sat-2');
    expect(library(app, () => 1).ground[0]).toBe('swatch sat-1');
    expect(library(app, () => 3).dusk[0]).toBe('swatch sat-3');
  });
});
