// The book editor's publishing (tools/book-editor/publish.mjs): the changelog line names only the action (GITFLOW,
// Changelog: the tutorial and the book are never spoiled), and the change is described by panel ids for the PR body.

import { describe, expect, it } from 'vitest';
import bookEn from '../src/content/book/book.en.json';
import bookEs from '../src/content/book/book.es.json';
// @ts-expect-error a plain ES module without types (the editor's Node side)
import { addChangelogLines, describeChange } from '../tools/book-editor/publish.mjs';

const fresh = () => JSON.parse(JSON.stringify({ en: bookEn, es: bookEs }));

describe('book editor publishing', () => {
  it('names a changed book page as "The book was changed."', () => {
    const before = fresh(), after = fresh();
    after.es.pages[7].panels['roots-hall'].north.text = 'Otra cosa.';
    const change = describeChange(before, after);
    expect(change.lines).toEqual(['- The book was changed.']);
    expect(change.ids).toEqual([after.es.pages[7].panels['roots-hall'].north.id]);
  });

  it('names a new book page as "The book was extended." and a tutorial edit as "The tutorial was changed."', () => {
    const before = fresh(), grown = fresh();
    for (const lang of ['en', 'es']) grown[lang].pages.push({ id: 'book-new', kind: 'book', panels: {} });
    expect(describeChange(before, grown).lines).toEqual(['- The book was extended.']);
    const tutorial = fresh();
    tutorial.en.pages[0].panels['roots-hall'].north.title = 'Roots';
    expect(describeChange(before, tutorial).lines).toEqual(['- The tutorial was changed.']);
    expect(describeChange(before, fresh()).lines).toEqual([]);
  });

  it('adds the line under ### Changed of ## Unreleased, once', () => {
    const log = '# Changelog\n\n## Unreleased\n\n### Added\n- A thing.\n\n### Changed\n- Another.\n\n## 0.3.0 · 2026-11-27\n\n### Changed\n- Old.\n';
    const once = addChangelogLines(log, ['- The book was changed.']);
    expect(once).toBe('# Changelog\n\n## Unreleased\n\n### Added\n- A thing.\n\n### Changed\n- The book was changed.\n- Another.\n\n## 0.3.0 · 2026-11-27\n\n### Changed\n- Old.\n');
    expect(addChangelogLines(once, ['- The book was changed.'])).toBe(once);
  });

  it('opens a ### Changed heading in ## Unreleased when there is none', () => {
    const log = '## Unreleased\n\n### Fixed\n- A fix.\n\n## 0.3.0 · 2026-11-27\n';
    expect(addChangelogLines(log, ['- The tutorial was changed.'])).toBe('## Unreleased\n\n### Fixed\n- A fix.\n\n### Changed\n- The tutorial was changed.\n\n## 0.3.0 · 2026-11-27\n');
  });
});
