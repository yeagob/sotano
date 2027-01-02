import { afterEach, describe, expect, it, vi } from 'vitest';
import { MeditationApp } from '../src/game/meditation-app';
import { MeditationView } from '../src/game/meditation-view';
import { GESTURES, SECRET_SEQUENCE_IDS, SEQUENCE_IDS, gestureKey, gestureNumber } from '../src/content/presences/meditations';
import { EN } from '../src/i18n/locales/en';
import { setLocale, t } from '../src/i18n';

const ALL = [...SEQUENCE_IDS, ...SECRET_SEQUENCE_IDS];

afterEach(() => {
  vi.unstubAllGlobals();
  setLocale('en');
});

function endTexts(app: MeditationApp, gesture: number): string[] {
  const texts: string[] = [];
  const createElement = () => ({
    dataset: {}, style: { setProperty() {} }, setAttribute() {}, append() {}, appendChild() {}, replaceChildren() {},
    set textContent(v: string) { texts.push(v); },
  });
  vi.stubGlobal('document', { createElement });
  const view = Object.assign(Object.create(MeditationView.prototype), { root: createElement(), ui: createElement(), gesture });
  app.screen = 'end';
  view.render(app);
  return texts;
}

describe('a gesture for the day', () => {
  it.each(ALL)('%s has its own gestures in both languages, and no others', id => {
    const keys = Object.keys(EN.messages).filter(k => k.startsWith(`gesture.${id}.`));
    expect(keys).toEqual(Array.from({ length: GESTURES[id] }, (_, i) => gestureKey(id, i + 1)));
    for (const key of keys) {
      setLocale('en');
      const english = t(key as never);
      setLocale('es');
      expect(t(key as never)).not.toBe(english);
    }
  });

  it('keeps one gesture through the day and brings another the next', () => {
    for (const id of ALL) {
      const at = (d: number, h: number) => gestureNumber(id, new Date(2027, 0, d, h), 0);
      expect(at(2, 0)).toBe(at(2, 23));
      const run = Array.from({ length: GESTURES[id] }, (_, i) => at(2 + i, 12));
      expect(new Set(run).size).toBe(GESTURES[id]);
      expect(Math.min(...run)).toBe(1);
      expect(Math.max(...run)).toBe(GESTURES[id]);
    }
  });

  it('brings another when the player sits again in the same visit', () => {
    const app = new MeditationApp();
    const day = new Date(2027, 0, 2);
    app.act('meditate', 0);
    app.act('seq:box', 0);
    app.tick(60_000);
    expect(app.finished).toBe(1);
    const first = gestureNumber('box', day, app.finished - 1);
    app.act('repeat', 60_000);
    app.act('leave', 61_000);
    expect(app.finished).toBe(1);
    app.act('stay', 61_000);
    app.tick(120_000);
    expect(app.finished).toBe(2);
    expect(gestureNumber('box', day, app.finished - 1)).not.toBe(first);
  });

  it('shows the gesture of the finished meditation on the end screen, in the language of the game', () => {
    const app = new MeditationApp();
    app.seq = 'box';
    expect(endTexts(app, 1)).toEqual(expect.arrayContaining(['A gesture for your day', 'Today, before you answer someone, take one breath.']));
    setLocale('es');
    expect(endTexts(app, 1)).toEqual(expect.arrayContaining(['Un gesto para tu día', 'Hoy, antes de responder a alguien, respira una vez.']));
  });
});
