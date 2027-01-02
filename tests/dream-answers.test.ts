import { describe, expect, it } from 'vitest';
import { BOSSES } from '../src/content/bosses';
import { ENEMIES } from '../src/content/enemies';
import { DREAM_QUESTION_GENERAL, DREAM_QUESTIONS } from '../src/content/dream-questions';
import { createDreamAnswers, decodeDreamRecord, DREAM_ANSWERS_KEY, DREAM_ANSWERS_MAX, DREAM_TEXT_MAX, dreamQuestion, questionSource, type DreamStorage } from '../src/game/dream-answers';

function store(text: string | null = null) {
  const s = { text, getItem: (k: string) => k === DREAM_ANSWERS_KEY ? s.text : null, setItem: (_: string, v: string) => { s.text = v; }, removeItem: () => { s.text = null; } };
  return s satisfies DreamStorage;
}

describe('the question at the end of a dream (#1494)', () => {
  it('has a question of its own for every projection and every floor boss, in both languages', () => {
    const wild = new Set(['mountain-goat', 'golden-eagle']);
    for (const being of [...ENEMIES, ...BOSSES].filter(e => !wild.has(e.id))) expect(questionSource(being.id), being.id).not.toBeNull();
    for (const id of DREAM_QUESTIONS) for (const locale of ['en', 'es']) {
      const copy = dreamQuestion(locale, id);
      expect(copy[0], id).toMatch(/\?$/);
      expect(new Set(copy).size, id).toBe(5);
      for (const option of copy.slice(1)) expect(option.length, `${id} ${option}`).toBeLessThanOrEqual(48);
    }
  });

  it('asks as the being that ended the dream, and never repeats while something is left to ask', () => {
    const a = createDreamAnswers(() => null);
    expect(a.next('explosion:enemy:comparison').id).toBe('comparison');
    expect(a.next('procrastination-b').id).toBe('procrastination');
    expect(a.next('lava').id).toBe(DREAM_QUESTION_GENERAL[0]);
    const s = store(), b = createDreamAnswers(() => s);
    const seen = new Set<string>();
    for (let i = 0; i <= DREAM_QUESTION_GENERAL.length; i++) {
      const { id } = b.next('doubt');
      expect(seen.has(id)).toBe(false);
      seen.add(id);
      b.write(id, 'x');
    }
    expect(b.next('doubt').id).toBe('doubt');
  });

  it('moves to four options after three skips in a row, and stays there', () => {
    const s = store(), a = createDreamAnswers(() => s);
    a.skip('doubt'); a.skip('critic'); a.write('panic', 'respirar'); a.skip('doubt'); a.skip('critic');
    expect(a.next('dread').choice).toBe(false);
    a.skip('panic');
    expect(a.next('dread').choice).toBe(true);
    a.pick('dread', 2);
    expect(a.next('gloom').choice).toBe(true);
    expect(a.record().entries.at(-1)).toEqual({ q: 'dread', pick: 2 });
  });

  it('keeps clean, bounded words and refuses an empty answer', () => {
    const s = store(), a = createDreamAnswers(() => s);
    expect(a.write('doubt', '  \n\t ')).toBe(false);
    expect(s.text).toBeNull();
    a.write('doubt', `  hola\n  mundo ${'ñ'.repeat(300)}`);
    const entry = a.record().entries[0] as { text: string };
    expect(entry.text.startsWith('hola mundo ñ')).toBe(true);
    expect([...entry.text].length).toBe(DREAM_TEXT_MAX);
    for (let i = 0; i < DREAM_ANSWERS_MAX + 5; i++) a.pick('doubt', 1);
    expect(a.record().entries.length).toBe(DREAM_ANSWERS_MAX);
    expect(a.clear()).toBe(true);
    expect(a.record().entries).toEqual([]);
  });

  it('survives broken, blocked and newer storage', () => {
    expect(decodeDreamRecord('{')).toEqual({ v: 1, choice: false, entries: [] });
    expect(decodeDreamRecord(JSON.stringify({ v: 1, entries: [{ q: 'nope' }, { q: 'doubt', pick: 9 }, 4] }))?.entries).toEqual([{ q: 'doubt' }]);
    const newer = JSON.stringify({ v: 2, entries: [] }), s = store(newer);
    createDreamAnswers(() => s).write('doubt', 'x');
    expect(s.text).toBe(newer);
    const blocked = createDreamAnswers(() => { throw new Error('blocked'); });
    expect(() => { blocked.skip('doubt'); blocked.write('doubt', 'x'); }).not.toThrow();
    expect(blocked.next('doubt').id).toBe('doubt');
  });
});
