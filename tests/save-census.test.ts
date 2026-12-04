// The census (RUN-SAVE §6.2): every own field of Game is regenerated, saved or dropped (src/save/run-census.ts).
// A Game cannot be built in Node (it needs WebGL and the DOM), so the fields are read from the class's declarations in
// src/game/game.ts: every own field of an instance is declared there (no field is added at run time).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAME_CENSUS } from '../src/save/run-census';

/** The names of the fields declared in `export class Game { … }`: members at the class's indentation that are not
 *  methods, getters or the constructor. Several fields on one line (`a = 0; b = 0;`) are each counted. */
export function gameFields(source: string): string[] {
  const lines = source.split(/\r?\n/);
  const start = lines.findIndex(l => l.startsWith('export class Game {'));
  if (start < 0) throw new Error('class Game not found');
  let end = start + 1;
  while (end < lines.length && !/^}/.test(lines[end])) end++;
  const field = /^((?:private |protected |public |readonly |static |declare |override )*)([A-Za-z_$][\w$]*)[!?]?\s*(?::|=|;)/;
  const out: string[] = [];
  for (let i = start + 1; i < end; i++) {
    const line = lines[i];
    if (!/^ {2}\S/.test(line)) continue;
    const body = line.slice(2);
    if (/^(\/\/|\/\*|\*)/.test(body)) continue;
    const parts = /[{(]/.test(body) ? [body] : body.split(';').map(p => p.trim()).filter(Boolean);
    for (const p of parts) {
      const m = field.exec(p);
      if (m && !['get', 'set', 'constructor', 'async'].includes(m[2])) out.push(m[2]);
    }
  }
  return out;
}

const fields = gameFields(readFileSync(new URL('../src/game/game.ts', import.meta.url), 'utf8'));

describe('the census of the Game (RUN-SAVE §6.2)', () => {
  it('finds the fields of the class (a sanity floor: the scan did not break)', () => {
    expect(fields.length).toBeGreaterThan(200);
    for (const known of ['player', 'inventory', 'rng', 'fpsAcc', 'fps', 'timeScale', 'kairos']) expect(fields).toContain(known);
  });

  it('classifies every field as regenerated, saved or dropped', () => {
    const missing = fields.filter(f => !(f in GAME_CENSUS));
    expect(missing, `classify these in src/save/run-census.ts: ${missing.join(', ')}`).toEqual([]);
  });

  it('names no field the Game does not have', () => {
    const have = new Set(fields);
    expect(Object.keys(GAME_CENSUS).filter(k => !have.has(k))).toEqual([]);
  });

  it('gives each field a class and a reason', () => {
    for (const [name, e] of Object.entries(GAME_CENSUS)) {
      expect(['regenerated', 'saved', 'dropped'], name).toContain(e.cls);
      expect(e.why.length, name).toBeGreaterThan(2);
      if (e.pending) expect(e.cls, name).toBe('saved');
    }
  });

  it('leaves no saved field out of the snapshot (none pending)', () => {
    expect(Object.entries(GAME_CENSUS).filter(([, e]) => e.pending).map(([k]) => k)).toEqual([]);
  });

  it('a new field fails the census until it is classified', () => {
    const src = 'export class Game {\n  private fresh = 1;\n  known = 2;\n  method() { return 1; }\n}\n';
    expect(gameFields(src)).toEqual(['fresh', 'known']);
    expect(gameFields(src).filter(f => !(f in GAME_CENSUS))).toEqual(['fresh', 'known']);
  });
});
