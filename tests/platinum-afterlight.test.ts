import { describe, expect, it } from 'vitest';
import { AFTERLIGHT_SCORE, ScoreCursor } from '../src/audio/illumination-score';
import { AFTERLIGHT_READY, AFTERLIGHT_LINES, afterlightFrame } from '../src/game/platinum-afterlight';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';

describe('the extra page after Unity', () => {
  it('lets each image land before revealing the next line, then holds the ending until confirmation', () => {
    expect(AFTERLIGHT_LINES.map(line => line.at)).toEqual([0, 3.2, 6.4, 9.6, 12.8, 16, 20.8]);
    for (const [i, line] of AFTERLIGHT_LINES.entries()) {
      expect(afterlightFrame(line.at - .001).count).toBe(i);
      expect(afterlightFrame(line.at)).toEqual({ count: i + 1, ready: false });
    }
    expect(afterlightFrame(AFTERLIGHT_READY - .01).ready).toBe(false);
    expect(afterlightFrame(AFTERLIGHT_READY)).toEqual({ count: 7, ready: true });
    expect(afterlightFrame(600)).toEqual(afterlightFrame(AFTERLIGHT_READY));
  });
  it('scores each stroke on the page clock, even after waiting in Unity, with one finite cadence', () => {
    const heard: number[] = [];
    const cursor = new ScoreCursor([...AFTERLIGHT_SCORE]);
    for (let frame = 0; frame <= 8 * AFTERLIGHT_READY; frame++) {
      cursor.advance(frame / 8, note => heard.push(note.at));
    }
    cursor.advance(120, note => heard.push(note.at));
    expect(heard).toEqual(AFTERLIGHT_SCORE.map(n => n.at));
    for (const line of AFTERLIGHT_LINES) {
      expect(AFTERLIGHT_SCORE.some(n => n.kind === 'bell' && n.at === line.at)).toBe(true);
    }
    expect(Math.max(...AFTERLIGHT_SCORE.map(n => n.at + n.length + .29))).toBeLessThan(AFTERLIGHT_READY);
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
