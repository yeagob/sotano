import { describe, expect, it, vi } from 'vitest';
import { isMuted, onMixChange, setMuted, toggleMuted } from '../src/audio/mix';

describe('mute switches (issue #217)', () => {
  it('starts unmuted in a fresh page with no store', () => {
    expect(isMuted('music')).toBe(false);
    expect(isMuted('sfx')).toBe(false);
  });

  it('mutes and unmutes each bus on its own', () => {
    setMuted('music', true);
    expect(isMuted('music')).toBe(true);
    expect(isMuted('sfx')).toBe(false);
    setMuted('music', false);
    expect(isMuted('music')).toBe(false);
  });

  it('toggles and returns the new state', () => {
    expect(toggleMuted('sfx')).toBe(true);
    expect(isMuted('sfx')).toBe(true);
    expect(toggleMuted('sfx')).toBe(false);
  });

  it('tells listeners only when a value really changes', () => {
    const fn = vi.fn();
    const stop = onMixChange(fn);
    setMuted('music', false); // already unmuted: nothing
    expect(fn).not.toHaveBeenCalled();
    setMuted('music', true);
    expect(fn).toHaveBeenCalledTimes(1);
    stop();
    setMuted('music', false);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
