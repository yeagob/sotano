import { afterEach, describe, expect, it, vi } from 'vitest';
import { MeditationApp } from '../src/game/meditation-app';
import { MeditationView } from '../src/game/meditation-view';
import { setLocale } from '../src/i18n';
import { SEQUENCE_IDS } from '../src/content/presences/meditations';

afterEach(() => {
  vi.unstubAllGlobals();
  setLocale('en');
});

function home(app: MeditationApp, rootsChest: boolean) {
  const elements: any[] = [];
  const createElement = () => {
    const children: any[] = [];
    const node = {
      children, dataset: {}, style: { setProperty: vi.fn() }, attributes: new Map<string, string>(),
      setAttribute(key: string, value: string) { this.attributes.set(key, value); },
      append: (...items: unknown[]) => children.push(...items),
      appendChild: (item: unknown) => children.push(item),
      replaceChildren: () => { children.length = 0; },
    };
    elements.push(node);
    return node;
  };
  vi.stubGlobal('document', { createElement });
  const view = Object.assign(Object.create(MeditationView.prototype), { root: createElement(), ui: createElement(), rootsChest });
  view.render(app);
  return elements.filter(e => e.className?.split(' ').includes('choice')).map(button => {
    const lights = button.children.find((child: HTMLElement) => child.className === 'reward-lights');
    if (lights) expect(lights.attributes.get('role')).toBe('img');
    return [button.dataset.id, lights?.children.map((child: HTMLElement | string) => typeof child === 'string' ? child : child.className), lights?.attributes.get('aria-label')];
  });
}

describe('Sanctuary home reward comparison', () => {
  it.each([['en', 'Usual quality'], ['es', 'Calidad habitual']])('matches both chest types in %s', (lang, label) => {
    setLocale(lang);
    const reward = lang === 'es' ? 'Recompensa:' : 'Reward:';
    const app = new MeditationApp();
    expect(home(app, false)).toEqual([['meditate', [reward, 'spark', 'spark'], label + ' · 3–4'], ['quick', [reward, 'spark'], label + ' · 1–2']]);
    expect(home(app, true)).toEqual([['meditate', [reward, 'spark', 'spark'], label + ' · 3'], ['quick', [reward, 'spark'], label + ' · 1–2']]);
    expect(app.act('quick', 0)).toBe('quick');
  });

  it('removes the comparison when collecting an earned reward', () => {
    const app = new MeditationApp();
    app.earned = SEQUENCE_IDS[0];
    expect(home(app, false)).toEqual([['meditate', undefined, undefined], ['quick', undefined, undefined]]);
    expect(app.act('quick', 0)).toBe('complete');
  });
});
