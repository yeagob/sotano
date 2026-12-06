// Tests for scripts/build-changelog.mjs. Run with: npm run test:changelog
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  slugify,
  listFragments,
  validateFragment,
  unreleasedLeftovers,
  buildChangelog,
  validateVersion,
  renderToc,
  updateToc,
  checkAll,
  UNRELEASED_NOTE,
} from './build-changelog.mjs';

const fragment = (n, title = 'A change') =>
  `### #${n} — ${title}\n\n- **Changed (src/x.ts)**: something.\n\n#### Deployment notes\n\nNo deployment action required.\n`;

const changelogWith = (unreleasedBody) =>
  [
    '# Changelog',
    '',
    'Intro.',
    '',
    '## Unreleased',
    '',
    unreleasedBody,
    '',
    '## 0.3.5.f2 · 2026-12-05',
    '',
    '### Fixed',
    '- Old fix (#530).',
    '',
    '## 0.3.5 · 2026-12-05',
    '',
    '### Fixed',
    '- Older fix (#501).',
    '',
  ].join('\n');

const CLEAN = changelogWith(UNRELEASED_NOTE);

// --- validation -----------------------------------------------------------

test('a well-formed fragment has no problems', () => {
  assert.deepEqual(validateFragment('526.md', fragment(526)), []);
});

test('a fragment must start with a ### heading', () => {
  const problems = validateFragment('526.md', '- a bullet\n\n#### Deployment notes\n\nNone.\n');
  assert.equal(problems.length, 1);
  assert.match(problems[0], /must start with a "###" heading/);
});

test('the first heading must name the issue of the file', () => {
  const problems = validateFragment('526.md', fragment(527));
  assert.equal(problems.length, 1);
  assert.match(problems[0], /### #526/);
});

test('# and ## headings are forbidden', () => {
  const problems = validateFragment('526.md', `${fragment(526)}\n# Title\n\n## Section\n`);
  assert.equal(problems.length, 2);
  assert.match(problems[0], /"#" headings are not allowed/);
  assert.match(problems[1], /"##" headings are not allowed/);
});

test('the Deployment notes heading is required, with an optional suffix', () => {
  const missing = validateFragment('526.md', '### #526 — Title\n\n- **X (a.ts)**: y.\n');
  assert.equal(missing.length, 1);
  assert.match(missing[0], /Deployment notes/);
  const wrongLevel = validateFragment('526.md', '### #526 — Title\n\n### Deployment notes\n\nNone.\n');
  assert.match(wrongLevel.join('\n'), /Deployment notes/);
  const suffixed = '### #526 — Title\n\n#### Deployment notes (.env)\n\n- Add `FOO` to production; restart.\n';
  assert.deepEqual(validateFragment('526.md', suffixed), []);
});

test('headings inside code fences are ignored, for ``` and ~~~', () => {
  const content =
    '### #526 — Title\n\n' +
    '```markdown\n# not a heading\n## not either\n```\n\n' +
    '~~~~\n## inside tildes\n~~~\n#### Deployment notes\n~~~~\n\n' +
    '#### Deployment notes\n\nNo deployment action required.\n';
  assert.deepEqual(validateFragment('526.md', content), []);
});

test('a fence closes only with the same character, at least as long, without an info string', () => {
  // The ``` line with an info string and the shorter ``` do not close the ```` fence,
  // so the "## inside" heading stays inside the code block.
  const content = '### #526 — Title\n\n````\n```js\n```\n## inside\n````\n\n#### Deployment notes\n\nNone.\n';
  assert.deepEqual(validateFragment('526.md', content), []);
  // An unclosed fence hides the Deployment notes heading and is reported.
  const open = validateFragment('526.md', '### #526 — Title\n\n```\ncode\n\n#### Deployment notes\n');
  assert.ok(open.some((p) => /never closed/.test(p)));
  assert.ok(open.some((p) => /Deployment notes/.test(p)));
});

test('bad file names and empty fragments are reported', () => {
  assert.match(validateFragment('feature.md', fragment(1)).join('\n'), /file name/);
  assert.match(validateFragment('526.md', '  \n').join('\n'), /empty/);
  assert.deepEqual(validateFragment('526-followup.md', fragment(526)), []);
});

test('Unreleased with hand-written entries fails the check', () => {
  const dir = mkdtempSync(join(tmpdir(), 'changelog-'));
  try {
    assert.deepEqual(checkAll({ changelog: updateToc(CLEAN), dir }), []);
    const dirty = updateToc(changelogWith(`${UNRELEASED_NOTE}\n\n### Fixed\n- A line (#1).`));
    assert.match(checkAll({ changelog: dirty, dir }).join('\n'), /must hold only the standard note/);
    assert.match(checkAll({ changelog: CLEAN, dir }).join('\n'), /Table of Contents is out of date/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// --- ordering -------------------------------------------------------------

test('fragments are listed highest issue first, then by file name; README and examples are left out', () => {
  const dir = mkdtempSync(join(tmpdir(), 'changelog-'));
  try {
    for (const n of ['9.md', '526.md', '100.md', '526-b.md', '526-a.md', 'README.md', 'example-x.md']) {
      writeFileSync(join(dir, n), 'x');
    }
    assert.deepEqual(listFragments(dir), ['526-a.md', '526-b.md', '526.md', '100.md', '9.md']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the release writes the fragments in the order given, after Unreleased', () => {
  const out = buildChangelog({
    changelog: CLEAN,
    fragments: [
      { name: '526.md', content: fragment(526, 'Chests') },
      { name: '9.md', content: fragment(9, 'Doors') },
    ],
    version: '0.3.6',
    date: '2026-12-06',
  });
  const iUnrel = out.indexOf('## Unreleased');
  const iNew = out.indexOf('## 0.3.6 · 2026-12-06');
  const i526 = out.indexOf('### #526 — Chests');
  const i9 = out.indexOf('### #9 — Doors');
  const iOld = out.indexOf('## 0.3.5.f2 · 2026-12-05');
  assert.ok(iUnrel >= 0 && iUnrel < iNew && iNew < i526 && i526 < i9 && i9 < iOld);
});

// --- TOC and slugs --------------------------------------------------------

test('slugify follows GitHub: lowercase, punctuation stripped, spaces to hyphens', () => {
  assert.equal(slugify('Unreleased'), 'unreleased');
  assert.equal(slugify('0.3.5.f2 · 2026-12-05'), '035f2--2026-12-05');
  assert.equal(slugify('0.2.8-alpha.f1 · 2026-11-21'), '028-alphaf1--2026-11-21');
  assert.equal(slugify('#526 — Short title, with `code`!'), '526--short-title-with-code');
  assert.equal(slugify('See [the doc](a/b.md)'), 'see-the-doc');
});

test('the TOC lists every ## release, and ### only under Unreleased, with suffixes for repeated anchors', () => {
  const toc = renderToc(CLEAN);
  assert.equal(
    toc,
    [
      '- [Unreleased](#unreleased)',
      '- [0.3.5.f2 · 2026-12-05](#035f2--2026-12-05)',
      '- [0.3.5 · 2026-12-05](#035--2026-12-05)',
    ].join('\n'),
  );
  const withPending = renderToc(changelogWith(`${UNRELEASED_NOTE}\n\n### #526 — Chests\n\n- A line.`));
  assert.match(withPending, /^- \[Unreleased\]\(#unreleased\)\n {2}- \[#526 — Chests\]\(#526--chests\)\n/);
});

test('the TOC sits before Unreleased, is regenerated in place and is stable', () => {
  const once = updateToc(CLEAN);
  assert.ok(once.indexOf('## Table of Contents') < once.indexOf('## Unreleased'));
  assert.equal(updateToc(once), once);
  assert.equal(once.split('## Table of Contents').length, 2);
});

test('the release regenerates the TOC with the new section and its fragments', () => {
  const out = buildChangelog({
    changelog: updateToc(CLEAN),
    fragments: [{ name: '526.md', content: fragment(526, 'Chests') }],
    version: '0.3.6',
    date: '2026-12-06',
  });
  assert.match(out, /- \[0\.3\.6 · 2026-12-06\]\(#036--2026-12-06\)\n/);
  assert.doesNotMatch(out.split('## Unreleased')[0], /#526 — Chests\]\(#526--chests\)/);
  assert.equal(updateToc(out), out);
});

// --- Unreleased -----------------------------------------------------------

test('unreleasedLeftovers is empty for the note and returns hand-written text', () => {
  assert.equal(unreleasedLeftovers(CLEAN), '');
  assert.equal(unreleasedLeftovers(changelogWith(`${UNRELEASED_NOTE}\n\n- A line.`)), '- A line.');
  assert.throws(() => unreleasedLeftovers('# Changelog\n\n## 0.1.0\n'), /no "## Unreleased"/);
});

test('leftovers are carried into the release section, before the fragments, and never dropped', () => {
  const out = buildChangelog({
    changelog: changelogWith(`${UNRELEASED_NOTE}\n\n### Changed\n- A hand-written line.`),
    fragments: [{ name: '526.md', content: fragment(526, 'Chests') }],
    version: '0.3.6',
    date: '2026-12-06',
  });
  const iNew = out.indexOf('## 0.3.6 · 2026-12-06');
  const iLeft = out.indexOf('- A hand-written line.');
  const i526 = out.indexOf('### #526 — Chests');
  assert.ok(iNew < iLeft && iLeft < i526);
  assert.equal(out.split('- A hand-written line.').length, 2);
});

test('leftovers alone are enough to release', () => {
  const out = buildChangelog({
    changelog: changelogWith(`${UNRELEASED_NOTE}\n\n- Only a leftover.`),
    fragments: [],
    version: '0.3.6',
    date: '2026-12-06',
  });
  assert.match(out, /## 0\.3\.6 · 2026-12-06\n\n- Only a leftover\./);
});

test('the release resets Unreleased to the standard note', () => {
  const out = buildChangelog({
    changelog: changelogWith(`${UNRELEASED_NOTE}\n\n- Leftover.`),
    fragments: [{ name: '526.md', content: fragment(526) }],
    version: '0.3.6',
    date: '2026-12-06',
  });
  assert.equal(unreleasedLeftovers(out), '');
  assert.match(out, new RegExp(`## Unreleased\\n\\n${UNRELEASED_NOTE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\n\\n## 0\\.3\\.6`));
});

// --- errors and versions --------------------------------------------------

test('an empty release is an error', () => {
  assert.throws(
    () => buildChangelog({ changelog: CLEAN, fragments: [], version: '0.3.6', date: '2026-12-06' }),
    /Nothing to release/,
  );
});

test('a version that already has a section is an error', () => {
  assert.throws(
    () =>
      buildChangelog({ changelog: CLEAN, fragments: [{ name: '1.md', content: fragment(1) }], version: '0.3.5', date: '2026-12-06' }),
    /already has a section/,
  );
});

test('our version labels are accepted; dev, dashed hotfix and malformed labels are not', () => {
  for (const v of ['0.3.6', '1.0.0', '0.2.6-alpha', '0.2.8-alpha.f1', '0.3.5.f2', '0.2.0-beta.1']) {
    assert.equal(validateVersion(v), null, v);
  }
  for (const v of ['0.3.6-dev', '0.3.5-f2', '0.2.8-alpha-f1', '1.2', 'v0.3.6', '01.2.3', '', undefined]) {
    assert.notEqual(validateVersion(v), null, String(v));
  }
  assert.throws(
    () => buildChangelog({ changelog: CLEAN, fragments: [{ name: '1.md', content: fragment(1) }], version: '0.3.6', date: '6/12/2026' }),
    /not a date/,
  );
});
