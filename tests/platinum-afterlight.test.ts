import { describe, expect, it } from 'vitest';
import { AFTERLIGHT_LINES, afterlightFrame } from '../src/game/platinum-afterlight';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';

describe('the extra page after Unity', () => {
  it('lets each image land before revealing the next line, then holds the ending until confirmation', () => {
    expect(afterlightFrame(0)).toEqual({count: 1, ready: false});
    expect(afterlightFrame(3.19).count).toBe(1);
    expect(afterlightFrame(3.2).count).toBe(2);
    expect(afterlightFrame(6.8)).toEqual({count: 3, ready: false});
    expect(afterlightFrame(10.99).ready).toBe(false);
    expect(afterlightFrame(11)).toEqual({count: 3, ready: true});
    expect(afterlightFrame(600)).toEqual(afterlightFrame(11));
  });
  it('has a distinct authored coda and turn in each locale', () => {
    for (const locale of [EN, ES]) {
      const keys = ['sun.platinum.title', 'sun.platinum.turn', ...AFTERLIGHT_LINES.map(l => l.key)] as const;
      const lines = keys.map(k => locale.messages[k as keyof typeof EN.messages]);
      expect(lines.every(s => typeof s === 'string' && s.length > 0)).toBe(true);
      expect(new Set(lines).size).toBe(keys.length);
    }
  });
});
