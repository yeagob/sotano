// The Sanctuary's remembered switches (game/meditation-view.ts). The voice is on by default; a choice the player saved
// stays as they left it, on or off. Sound and Calm keep their old defaults.
import { describe, expect, it } from 'vitest';
import { loadPrefs } from '../src/game/meditation-view';
import type { MetaStore } from '../src/game/meta';

const storeWith = (value: string | null): MetaStore => ({ read: () => value, write: () => {} });

describe('the Sanctuary prefs: the voice', () => {
  it('is on when nothing is saved', () => {
    expect(loadPrefs(storeWith(null))).toEqual({ mute: false, calm: false, voice: true });
  });

  it('is on when the saved record is broken', () => {
    expect(loadPrefs(storeWith('{not json')).voice).toBe(true);
  });

  it('is on when an older record has no voice field', () => {
    expect(loadPrefs(storeWith(JSON.stringify({ mute: true, calm: false }))).voice).toBe(true);
  });

  it('stays off when the player turned it off', () => {
    expect(loadPrefs(storeWith(JSON.stringify({ mute: false, calm: false, voice: false }))).voice).toBe(false);
  });

  it('stays on when the player kept it on', () => {
    expect(loadPrefs(storeWith(JSON.stringify({ mute: false, calm: false, voice: true }))).voice).toBe(true);
  });

  it('keeps the calm default that follows reduced motion', () => {
    expect(loadPrefs(storeWith(null), true)).toEqual({ mute: false, calm: true, voice: true });
    expect(loadPrefs(storeWith(null), false).calm).toBe(false);
  });
});
