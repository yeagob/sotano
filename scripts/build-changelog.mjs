#!/usr/bin/env node
// Changelog fragments for THE ROOTS (zero dependencies, Node ESM).
//
// Every pull request adds one fragment, docs/changelog.d/<issue>.md, and never
// edits CHANGELOG.md, so concurrent pull requests do not conflict. A release
// concatenates the fragments into a new "## <version> · <date>" section.
//
//   node scripts/build-changelog.mjs --check
//   node scripts/build-changelog.mjs --release 0.3.6 [--date 2026-12-06] [--dry-run]
//   node scripts/build-changelog.mjs --toc
//
// The format and the rules are in docs/changelog.d/README.md.

import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const CHANGELOG_PATH = join(ROOT, 'CHANGELOG.md');
export const FRAGMENTS_DIR = join(ROOT, 'docs', 'changelog.d');

/** The only text allowed under "## Unreleased". */
export const UNRELEASED_NOTE =
  'Pending changes live as fragments in [docs/changelog.d/](docs/changelog.d/), one file per issue. ' +
  'A release merges them into a version section below (`npm run changelog:release -- <version>`).';

export const UNRELEASED_HEADING = 'Unreleased';
export const TOC_HEADING = 'Table of Contents';

/** A fragment file: "<issue>.md", or "<issue>-<suffix>.md" for a second change on the same issue. */
const FRAGMENT_NAME = /^(\d+)(?:-[a-z0-9][a-z0-9-]*)?\.md$/;
/** Files in docs/changelog.d that are never released. */
const isIgnoredName = (name) => name === 'README.md' || name.startsWith('example-');

// ---------------------------------------------------------------------------
// Markdown scanning

const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const ATX_HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?[ \t]*$/;

/**
 * Scans markdown lines and returns the ATX headings outside fenced code blocks.
 * A fence opens with ``` or ~~~ (three or more); it closes with the same
 * character, at least as long, and nothing after it but spaces.
 * @returns {{ headings: {level:number,text:string,line:number}[], unclosedFence: number|null }}
 */
export function scanMarkdown(text) {
  const lines = text.split(/\r?\n/);
  const headings = [];
  let fence = null; // { char, length, line }
  lines.forEach((raw, i) => {
    if (fence) {
      const m = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(raw);
      if (m && m[1][0] === fence.char && m[1].length >= fence.length) fence = null;
      return;
    }
    const open = FENCE_OPEN.exec(raw);
    if (open && !(open[1][0] === '`' && open[2].includes('`'))) {
      fence = { char: open[1][0], length: open[1].length, line: i };
      return;
    }
    const h = ATX_HEADING.exec(raw);
    if (h) {
      const text = (h[2] ?? '').replace(/[ \t]+#+$/, '').replace(/^#+$/, '').trim();
      headings.push({ level: h[1].length, text, line: i });
    }
  });
  return { headings, unclosedFence: fence ? fence.line : null };
}

// ---------------------------------------------------------------------------
// Slugs and table of contents

/** Heading text as GitHub renders it: link text kept, inline code marks dropped. */
function plainHeadingText(text) {
  return text.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/`/g, '');
}

/**
 * GitHub-style anchor slug: lowercase, punctuation stripped, each space turned
 * into a hyphen (so "0.3.5 · 2026-12-05" becomes "035--2026-12-05").
 */
export function slugify(text) {
  return plainHeadingText(text)
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
    .replace(/ /g, '-');
}

/** Slugs for every heading in document order, with GitHub's "-1", "-2" suffixes for repeats. */
function slugsFor(headings) {
  const seen = new Map();
  return headings.map((h) => {
    const base = slugify(h.text);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n === 0 ? base : `${base}-${n}`;
  });
}

/**
 * The TOC body: every "##" release heading as an item. Only the "Unreleased"
 * section also lists its "###" headings (its pending entries); released
 * versions stay at "##" so the table does not grow with each old entry.
 */
export function renderToc(changelog) {
  const { headings } = scanMarkdown(changelog);
  const slugs = slugsFor(headings);
  const items = [];
  let inUnreleased = false;
  headings.forEach((h, i) => {
    if (h.level === 2) {
      inUnreleased = /^Unreleased\b/i.test(h.text);
      if (h.text !== TOC_HEADING) items.push(`- [${plainHeadingText(h.text)}](#${slugs[i]})`);
    } else if (h.level === 3 && inUnreleased) {
      items.push(`  - [${plainHeadingText(h.text)}](#${slugs[i]})`);
    }
  });
  return items.join('\n');
}

/** Splits the changelog into lines and finds the line index of each "##" heading. */
function level2(changelog) {
  const lines = changelog.split(/\r?\n/);
  const { headings } = scanMarkdown(changelog);
  return { lines, h2: headings.filter((h) => h.level === 2) };
}

/** Returns the changelog with its "## Table of Contents" regenerated (inserted before Unreleased if absent). */
export function updateToc(changelog) {
  // Remove the old TOC first, so it does not count toward the slugs.
  let { lines, h2 } = level2(changelog);
  const tocIdx = h2.findIndex((h) => h.text === TOC_HEADING);
  if (tocIdx >= 0) {
    const start = h2[tocIdx].line;
    const end = tocIdx + 1 < h2.length ? h2[tocIdx + 1].line : lines.length;
    lines.splice(start, end - start);
  }
  const withoutToc = lines.join('\n');
  ({ lines, h2 } = level2(withoutToc));
  const anchor = h2.find((h) => h.text === UNRELEASED_HEADING) ?? h2[0];
  const block = [`## ${TOC_HEADING}`, '', renderToc(withoutToc), ''];
  const at = anchor ? anchor.line : lines.length;
  lines.splice(at, 0, ...block);
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Unreleased

/** Line range [start, end) of the body of "## Unreleased", or null. */
function unreleasedRange(changelog) {
  const { lines, h2 } = level2(changelog);
  const i = h2.findIndex((h) => h.text === UNRELEASED_HEADING);
  if (i < 0) return null;
  return { lines, start: h2[i].line + 1, end: i + 1 < h2.length ? h2[i + 1].line : lines.length };
}

/**
 * The hand-written content under "## Unreleased" besides the standard note,
 * trimmed ("" when Unreleased holds only the note). Throws if there is no Unreleased.
 */
export function unreleasedLeftovers(changelog) {
  const r = unreleasedRange(changelog);
  if (!r) throw new Error('CHANGELOG.md has no "## Unreleased" section.');
  const body = r.lines.slice(r.start, r.end).join('\n');
  return body.replace(UNRELEASED_NOTE, '').trim();
}

// ---------------------------------------------------------------------------
// Fragments

/**
 * Fragment file names in a directory, in release order: highest issue number
 * first, then file name. README.md and example-* files are left out.
 * Files that do not match the fragment name are left out too (--check reports them).
 */
export function listFragments(dir = FRAGMENTS_DIR) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((n) => FRAGMENT_NAME.test(n)).sort(compareFragments);
}

function compareFragments(a, b) {
  const ia = Number(FRAGMENT_NAME.exec(a)[1]);
  const ib = Number(FRAGMENT_NAME.exec(b)[1]);
  if (ia !== ib) return ib - ia;
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Problems of one fragment ([] when valid).
 * @param {string} name file name, e.g. "526.md"
 * @param {string} content file content
 */
export function validateFragment(name, content) {
  const problems = [];
  const nameMatch = FRAGMENT_NAME.exec(name);
  if (!nameMatch && !name.startsWith('example-')) {
    problems.push(`${name}: the file name must be <issue>.md (for example 526.md) or <issue>-<suffix>.md`);
  }
  if (!content.trim()) {
    problems.push(`${name}: the fragment is empty`);
    return problems;
  }
  const firstLine = content.split(/\r?\n/).find((l) => l.trim() !== '') ?? '';
  const { headings, unclosedFence } = scanMarkdown(content);
  if (!/^### \S/.test(firstLine)) {
    problems.push(`${name}: the fragment must start with a "###" heading ("### #<issue> — Short title")`);
  } else if (nameMatch && !new RegExp(`^### #${nameMatch[1]}\\b`).test(firstLine)) {
    problems.push(`${name}: the first heading must name the issue of the file: "### #${nameMatch[1]} — ..."`);
  }
  for (const h of headings) {
    if (h.level <= 2) {
      problems.push(`${name}:${h.line + 1}: "${'#'.repeat(h.level)}" headings are not allowed in a fragment (use "###" or deeper)`);
    }
  }
  if (!headings.some((h) => h.level === 4 && /^Deployment notes\b/.test(h.text))) {
    problems.push(`${name}: missing the "#### Deployment notes" heading (write "No deployment action required." when true)`);
  }
  if (unclosedFence !== null) {
    problems.push(`${name}:${unclosedFence + 1}: a code fence is never closed`);
  }
  return problems;
}

// ---------------------------------------------------------------------------
// Versions

/**
 * Our version labels: semver with an optional prerelease label (0.3.6,
 * 0.2.6-alpha, 0.2.8-alpha.f1) or a dotted hotfix label on a plain version (0.3.5.f2).
 */
const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\.f[1-9]\d*)?$/;

export function validateVersion(version) {
  const m = VERSION.exec(version ?? '');
  if (!m) return `"${version}" is not a version label (expected 0.3.6, 0.2.6-alpha, 0.2.8-alpha.f1 or 0.3.5.f2)`;
  const pre = m[4] ?? '';
  if (/(^|\.)dev($|\.)/.test(pre)) return `"${version}" is a development version; release the version without "-dev"`;
  if (/(^|-)f\d+$/.test(pre)) return `"${version}": write the hotfix as the dotted label (for example 0.3.5.f2 or 0.2.8-alpha.f1)`;
  return null;
}

// ---------------------------------------------------------------------------
// Build

/**
 * Builds the released changelog text.
 * @param {{ changelog: string, fragments: {name:string, content:string}[], version: string, date: string }} input
 *   fragments must already be in release order (see listFragments).
 * @returns {string}
 */
export function buildChangelog({ changelog, fragments, version, date }) {
  const versionProblem = validateVersion(version);
  if (versionProblem) throw new Error(versionProblem);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) throw new Error(`"${date}" is not a date (YYYY-MM-DD)`);
  const { h2 } = level2(changelog);
  const heading = `${version} · ${date}`;
  if (h2.some((h) => h.text.split(' · ')[0] === version)) {
    throw new Error(`CHANGELOG.md already has a section for ${version}`);
  }
  const leftovers = unreleasedLeftovers(changelog);
  if (fragments.length === 0 && !leftovers) {
    throw new Error('Nothing to release: docs/changelog.d has no fragments and "## Unreleased" holds only the note.');
  }
  const parts = [];
  if (leftovers) parts.push(leftovers);
  for (const f of fragments) parts.push(f.content.trim());

  const r = unreleasedRange(changelog);
  const section = [`## ${heading}`, '', parts.join('\n\n'), ''];
  const lines = [
    ...r.lines.slice(0, r.start),
    '',
    UNRELEASED_NOTE,
    '',
    ...section,
    ...r.lines.slice(r.end),
  ];
  return updateToc(lines.join('\n'));
}

// ---------------------------------------------------------------------------
// Command line

/** Reads a text file with its line endings normalised to LF. */
function readText(path) {
  return readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
}

/** Writes text with the line endings the file had before (CRLF on a Windows checkout). */
function writeText(path, text) {
  const crlf = existsSync(path) && readFileSync(path, 'utf8').includes('\r\n');
  writeFileSync(path, crlf ? text.replace(/\n/g, '\r\n') : text);
}

function readFragments(dir, names) {
  return names.map((name) => ({ name, content: readText(join(dir, name)) }));
}

/** Every problem of the changelog and its fragments ([] when all is well). */
export function checkAll({ changelog, dir = FRAGMENTS_DIR }) {
  changelog = changelog.replace(/\r\n/g, '\n');
  const problems = [];
  const files = existsSync(dir) ? readdirSync(dir).sort() : [];
  for (const name of files) {
    if (name === 'README.md') continue;
    if (!name.endsWith('.md')) {
      problems.push(`${name}: only .md fragments belong in docs/changelog.d`);
      continue;
    }
    problems.push(...validateFragment(name, readText(join(dir, name))));
  }
  try {
    if (unreleasedLeftovers(changelog)) {
      problems.push(
        'CHANGELOG.md: "## Unreleased" must hold only the standard note. Move hand-written entries into a fragment in docs/changelog.d/.',
      );
    }
  } catch (e) {
    problems.push(`CHANGELOG.md: ${e.message}`);
  }
  if (updateToc(changelog) !== changelog) {
    problems.push('CHANGELOG.md: the Table of Contents is out of date. Run `npm run changelog:toc`.');
  }
  return problems;
}

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function parseArgs(argv) {
  const args = { mode: null, version: null, date: null, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--check') args.mode = 'check';
    else if (a === '--toc') args.mode = 'toc';
    else if (a === '--release') {
      args.mode = 'release';
      args.version = argv[++i];
    } else if (a === '--date') args.date = argv[++i];
    else if (a === '--dry-run') args.dryRun = true;
    else throw new Error(`Unknown argument: ${a}`);
  }
  return args;
}

const USAGE =
  'Usage: node scripts/build-changelog.mjs --check\n' +
  '       node scripts/build-changelog.mjs --release <version> [--date YYYY-MM-DD] [--dry-run]\n' +
  '       node scripts/build-changelog.mjs --toc';

export function main(argv = process.argv.slice(2)) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (e) {
    console.error(`${e.message}\n${USAGE}`);
    return 2;
  }
  const changelog = readText(CHANGELOG_PATH);
  if (args.mode === 'check') {
    const problems = checkAll({ changelog });
    if (problems.length) {
      console.error(`Changelog check failed (${problems.length} problem${problems.length === 1 ? '' : 's'}):`);
      for (const p of problems) console.error(`  - ${p}`);
      return 1;
    }
    console.log(`Changelog check passed: ${listFragments().length} fragment(s) pending in docs/changelog.d.`);
    return 0;
  }
  if (args.mode === 'toc') {
    writeText(CHANGELOG_PATH, updateToc(changelog));
    console.log('Table of Contents regenerated.');
    return 0;
  }
  if (args.mode === 'release') {
    const names = listFragments();
    const fragments = readFragments(FRAGMENTS_DIR, names);
    const problems = fragments.flatMap((f) => validateFragment(f.name, f.content));
    if (problems.length) {
      console.error('Fix the fragments before releasing:');
      for (const p of problems) console.error(`  - ${p}`);
      return 1;
    }
    let out;
    try {
      out = buildChangelog({ changelog, fragments, version: args.version, date: args.date ?? today() });
    } catch (e) {
      console.error(e.message);
      return 1;
    }
    if (args.dryRun) {
      process.stdout.write(out);
      return 0;
    }
    writeText(CHANGELOG_PATH, out);
    for (const n of names) unlinkSync(join(FRAGMENTS_DIR, n));
    console.log(`Released ${args.version}: ${names.length} fragment(s) merged into CHANGELOG.md and deleted.`);
    return 0;
  }
  console.error(USAGE);
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = main();
}
