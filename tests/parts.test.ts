// Parts (docs/design/built/projections/PARTS.md): twelve parts for the three projections, rolled per
// release at 30 / 12 / 5 / 2 %, named in both shipped languages.

import { describe, expect, it } from 'vitest';
import { IMAGINATION_NAMES, PART_CHANCE, PART_KINDS, PARTS, PART_BY_ID, rollParts } from '../src/content/parts';
import { Rng } from '../src/core/rng';
import { LOCALES } from '../src/i18n/locales';
import { ENEMY_BY_ID } from '../src/content/enemies';
import { setLocale } from '../src/i18n';
import { enemyText } from '../src/i18n/content';

describe('parts', () => {
  it('has four parts for each projection, named by their id', () => {
    const projectionParts = PARTS.filter(p => !(p.source in IMAGINATION_NAMES) && !['ice-giant','mountain-goat','golden-eagle','harbour-ray','harbour-shark'].includes(p.source));
    const sources = [...new Set(projectionParts.map(p => p.source))];
    expect(sources).toHaveLength(38);
    expect(projectionParts).toHaveLength(38 * 4);
    expect(new Set(PARTS.map(p => p.id)).size).toBe(PARTS.length);
    for (const source of sources) {
      expect(PARTS.filter(p => p.source === source).map(p => p.kind).sort()).toEqual([...PART_KINDS].sort());
    }
    for (const p of PARTS) expect(p.id).toBe(`${p.source}.${p.kind}`);
    expect(PART_BY_ID.get('doubt.flesh')?.name).toBe('Body of Doubt');
  });

  it('uses clear localized part names and preserves shell and thread exceptions', () => {
    const names: Record<string, string> = {
      'critic.mind': 'El hilo de seda del Atril',
      'panic.flesh': 'Caparazón roto del Pánico',
      'avoidance.flesh': 'Caparazón de Evitación',
      'alarm.flesh': 'Caparazón roto de Alarma',
      'perfectionism.flesh': 'Caparazón reparado de Perfeccionismo',
      'dread.flesh': 'Caparazón en anillo de Pavor',
      'resentment.flesh': 'Hilo de Resentimiento',
      'paralysis.heart': 'Hilo de Parálisis',
    };
    const es = LOCALES.find(locale => locale.code === 'es')!;
    for (const p of PARTS) {
      if (p.kind === 'essence' || !ENEMY_BY_ID.has(p.source)) continue;
      const translated = es.content.parts[p.id]?.name;
      if (p.id in names) {
        expect(translated).toBe(names[p.id]);
      } else {
        const en = {flesh: 'Body of ', heart: 'Heart of ', mind: 'Mind of '}[p.kind];
        const sp = {flesh: 'Cuerpo ', heart: 'Corazón ', mind: 'Mente '}[p.kind];
        expect(p.name).toMatch(new RegExp('^' + en));
        expect(translated).toMatch(new RegExp('^' + sp));
      }
    }
    expect(PART_BY_ID.get('second-guessing.heart')?.name).toBe('Heart of Insecurity');
    expect(es.content.parts['second-guessing.heart']?.name).toBe('Corazón de la inseguridad');
    expect(PART_BY_ID.get('what-if.flesh')?.name).toBe('Body of What If It Goes Wrong?');
    expect(es.content.parts['what-if.flesh']?.name).toBe('Cuerpo de ¿Y si sale mal?');
  });

  it('uses one distinct silhouette per projection family except for named objects', () => {
    const kinds = ['flesh', 'mind', 'heart'] as const;
    const family = (kind: typeof kinds[number]) => PART_BY_ID.get(`doubt.${kind}`)!.icon.rows;
    const masks = kinds.map(kind => family(kind).join('').replace(/[^.]/g, '#'));
    expect(new Set(masks).size).toBe(kinds.length);
    for (const p of PARTS) {
      if (p.kind === 'essence' || !ENEMY_BY_ID.has(p.source)) continue;
      const rows = p.icon.rows;
      expect(rows, p.id).toHaveLength(12);
      for (const row of rows) expect(row, p.id).toHaveLength(12);
      if (/^(Body|Mind|Heart) of /.test(p.name)) {
        expect(rows, p.id).toEqual(family(p.kind));
      } else {
        expect(masks, p.id).not.toContain(rows.join('').replace(/[^.]/g, '#'));
      }
    }
  });

  it('keeps the approved projection names in both languages without changing their IDs', () => {
    const expected = [
      ['second-guessing', 'Insecurity', 'Inseguridad'],
      ['what-if', 'What If It Goes Wrong?', '¿Y si sale mal?'],
      ['procrastination', 'Procrastination', 'Procrastinación'],
      ['procrastination-b', 'Excuse', 'Excusa'],
      ['procrastination-c', 'Lesser Excuse', 'Excusa menor'],
      ['gloom', 'Despondency', 'Desánimo'],
      ['numbness', 'Apathy', 'Apatía'],
      ['sulk', 'Sulk', 'Enfurruñamiento'],
      ['undertow', 'Overload', 'Agobio'],
      ['spark', 'Startle', 'Sobresalto'],
      ['not-yet', 'Never Enough', 'Nunca es suficiente'],
      ['backlog', 'Diogenes', 'Diógenes'],
      ['shortcut', 'The Easy Way Out', 'La salida fácil'],
    ];
    try {
      for (const [id, english, spanish] of expected) {
        const enemy = ENEMY_BY_ID.get(id)!;
        expect(enemy.id).toBe(id);
        setLocale('en'); expect(enemyText(enemy).name).toBe(english);
        setLocale('es'); expect(enemyText(enemy).name).toBe(spanish);
      }
    } finally { setLocale('en'); }
  });

  it('rolls each kind at its chance (30 / 12 / 5 / 2 %)', () => {
    const rng = new Rng(7);
    const seen = new Map<string, number>();
    const trials = 40000;
    for (let i = 0; i < trials; i++) for (const p of rollParts(rng, 'doubt')) seen.set(p.kind, (seen.get(p.kind) ?? 0) + 1);
    expect(PART_CHANCE).toEqual({ flesh: 0.3, mind: 0.12, heart: 0.05, essence: 0.02 });
    for (const kind of PART_KINDS) {
      expect(Math.abs((seen.get(kind) ?? 0) / trials - PART_CHANCE[kind])).toBeLessThan(0.01);
    }
  });

  it('is deterministic for a seed and yields nothing for a source with no parts', () => {
    const a = rollParts(new Rng(99), 'panic').map(p => p.id);
    const b = rollParts(new Rng(99), 'panic').map(p => p.id);
    expect(a).toEqual(b);
    for (let s = 1; s < 200; s++) expect(rollParts(new Rng(s), 'splinter')).toEqual([]);
  });

  it('has a name and a description in every shipped language', () => {
    for (const locale of LOCALES) {
      for (const p of PARTS) {
        const tr = locale.content.parts[p.id];
        if (locale.code === 'en') {
          expect(p.name.length).toBeGreaterThan(0);
          expect(p.description.length).toBeGreaterThan(0);
        } else {
          expect(tr?.name, `${locale.code} name of ${p.id}`).toBeTruthy();
          expect(tr?.description, `${locale.code} description of ${p.id}`).toBeTruthy();
        }
      }
    }
  });
});
