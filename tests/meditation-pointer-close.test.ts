// The Sanctuary's close ✕ by pointer (game/meditation-view.ts, #551): a click on the ✕ goes back one screen and must not
// also confirm the selected meditation card, which would start a sitting. Esc and gamepad B keep going back, and a
// choice still starts its sitting. The DOM is not available in the node test environment, so the view's routing is
// tested through its pure helper and the app's screens are driven directly.

import { describe, expect, it } from 'vitest';
import { pressClaimsConfirm } from '../src/game/meditation-view';
import { MeditationApp } from '../src/game/meditation-app';
import { SEQUENCE_IDS } from '../src/content/presences/meditations';

describe('a pointer press on the Sanctuary (meditation-view.ts)', () => {
  it('on a control, a pointer confirm belongs to that control: the global confirm is claimed', () => {
    expect(pressClaimsConfirm(true, true)).toBe(true);
  });

  it('on the background, a pointer confirm keeps its own meaning', () => {
    expect(pressClaimsConfirm(false, true)).toBe(false);
  });

  it('a key or the pad confirm on a control is never claimed', () => {
    expect(pressClaimsConfirm(true, false)).toBe(false);
  });
});

describe('the library close ✕ (meditation-app.ts)', () => {
  it('goes back to the Sanctuary Home without starting a sitting', () => {
    const app = new MeditationApp();
    app.act('meditate', 0);
    expect(app.screen).toBe('library');

    const out = app.act('close', 100);

    expect(out).toBeNull();
    expect(app.screen).toBe('home');
    expect(app.plan).toBeNull();
  });

  it('a confirm on the selected card still starts its sitting (choosing a meditation)', () => {
    const app = new MeditationApp();
    app.act('meditate', 0);
    app.selected = `seq:${SEQUENCE_IDS[1]}`;

    app.press({ hit: a => a === 'confirm', navigate: () => ({ x: 0, y: 0 }) }, 100, 3);

    expect(app.screen).toBe('session');
    expect(app.seq).toBe(SEQUENCE_IDS[1]);
  });

  it('Esc and gamepad B (back) still go one screen back, from the library', () => {
    const app = new MeditationApp();
    app.act('meditate', 0);

    app.press({ hit: a => a === 'back', navigate: () => ({ x: 0, y: 0 }) }, 100, 3);

    expect(app.screen).toBe('home');
    expect(app.plan).toBeNull();
  });
});
