// Publishing from the editor (tools/book-editor/README.md, "Publish"), following GitFlow (docs/process/GITFLOW.md):
// never a commit in the checkout the editor runs in. The changes against the checkout's HEAD are applied in a temporary
// worktree on a new branch from origin/develop, with a changelog line, checked, pushed, and opened as a pull request
// into develop. A second step merges it once CI passes. The book's line only says "changed" or "extended", never what;
// the practices' line names them.

import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const REPO_SLUG = 'yeagob/sotano';
const BASE = 'develop';
const FILES = ['src/content/book/book.en.json', 'src/content/book/book.es.json'];
const BOOK_TESTS = ['tests/book.test.ts', 'tests/book-images.test.ts', 'tests/tablets.test.ts'];

const fail = (message, status = 400) => Object.assign(new Error(message), { status });

async function git(cwd, args, opts = {}) {
  const { stdout } = await run('git', args, { cwd, maxBuffer: 64 * 1024 * 1024, windowsHide: true, ...opts });
  return stdout;
}

async function gh(cwd, args) {
  try {
    const { stdout } = await run('gh', args, { cwd, maxBuffer: 16 * 1024 * 1024, windowsHide: true });
    return stdout.trim();
  } catch (e) {
    if (e.code === 'ENOENT') throw fail('The GitHub CLI (gh) is not installed or not on PATH.');
    throw fail((e.stderr || e.message || String(e)).trim(), 502);
  }
}

const parse = text => { try { return JSON.parse(text); } catch { return undefined; } };

/** Every panel of a parsed book by id, as text, to compare two versions. */
function panelsById(book) {
  const out = new Map();
  const add = slots => { for (const slot of Object.values(slots ?? {})) for (const p of Object.values(slot ?? {})) if (p?.id) out.set(p.id, JSON.stringify(p)); };
  for (const page of book?.pages ?? []) add(page.panels);
  add(book?.easy);
  return out;
}

/** What changed between two versions of the English and Spanish files, for the changelog line and the PR body. */
export function describeChange(before, after) {
  const ids = new Set();
  let tutorial = false, book = false;
  for (const lang of ['en', 'es']) {
    const a = before[lang], b = after[lang];
    const pa = panelsById(a), pb = panelsById(b);
    for (const [id, v] of pb) if (pa.get(id) !== v) ids.add(id);
    for (const id of pa.keys()) if (!pb.has(id)) ids.add(id);
    const pagesA = a?.pages ?? [], pagesB = b?.pages ?? [];
    const n = Math.max(pagesA.length, pagesB.length);
    for (let i = 0; i < n; i++) {
      if (JSON.stringify(pagesA[i]) === JSON.stringify(pagesB[i])) continue;
      if (pagesA[i]?.kind === 'tutorial' || pagesB[i]?.kind === 'tutorial') tutorial = true;
      else book = true;
    }
    if (JSON.stringify(a?.easy) !== JSON.stringify(b?.easy)) tutorial = true;
  }
  const grew = (after.en?.pages?.length ?? 0) - (before.en?.pages?.length ?? 0);
  const lines = [];
  if (tutorial) lines.push('- The tutorial was changed.');
  if (book) lines.push(grew > 0 && !tutorial ? '- The book was extended.' : '- The book was changed.');
  return { ids: [...ids].sort(), lines, pagesBefore: before.en?.pages?.length ?? 0, pagesAfter: after.en?.pages?.length ?? 0 };
}

/** Adds the lines under `### Changed` of `## Unreleased` (GITFLOW, Changelog), skipping any already there. */
export function addChangelogLines(text, lines) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const rows = text.split(/\r?\n/);
  const start = rows.findIndex(r => r.trim() === '## Unreleased');
  if (start < 0 || lines.length === 0) return text;
  let end = rows.findIndex((r, i) => i > start && r.startsWith('## '));
  if (end < 0) end = rows.length;
  const section = rows.slice(start, end);
  const missing = lines.filter(l => !section.includes(l));
  if (missing.length === 0) return text;
  const changed = rows.findIndex((r, i) => i > start && i < end && r.trim() === '### Changed');
  if (changed >= 0) rows.splice(changed + 1, 0, ...missing);
  else {
    let at = end;
    while (at > start + 1 && rows[at - 1].trim() === '') at--;
    rows.splice(at, 0, '', '### Changed', ...missing);
  }
  return rows.join(eol);
}

/** The book files' changes in the checkout against its HEAD, and how they compare with develop. */
export async function publishStatus(repo) {
  const diff = await git(repo, ['diff', 'HEAD', '--', ...FILES]);
  const branch = (await git(repo, ['rev-parse', '--abbrev-ref', 'HEAD'])).trim();
  const head = { en: parse(await git(repo, ['show', `HEAD:${FILES[0]}`])), es: parse(await git(repo, ['show', `HEAD:${FILES[1]}`])) };
  const now = { en: parse(readFileSync(join(repo, FILES[0]), 'utf8')), es: parse(readFileSync(join(repo, FILES[1]), 'utf8')) };
  return { branch, changed: diff.trim() !== '', ...describeChange(head, now) };
}

const tail = e => `${e.stdout ?? ''}\n${e.stderr ?? ''}`.split(/\r?\n/).filter(l => /FAIL|✗|×|Error|error|expected|problem|- /.test(l)).slice(0, 40).join('\n');

/**
 * The common way to publish (book and practices): `files`' changes against the checkout's HEAD go on a new
 * `<branchPrefix>-<time>` branch from origin/develop in a temporary worktree; `describe(before, after)` says what
 * changed (or throws when nothing did) and gives the changelog lines, the commit subject and body, and the PR's title
 * and body; the changelog gets its lines; the `checks` run there (vitest files or 'all', and the typecheck when asked);
 * then it is committed, pushed and opened as a pull request into develop. `dryRun` stops before the push.
 */
async function publishChanges(repo, { files, branchPrefix, describe, checks, dryRun = false }) {
  const patch = await git(repo, ['diff', '--binary', 'HEAD', '--', ...files]);
  if (!patch.trim()) throw fail('There is nothing to publish: what is saved is the same as this checkout’s last commit.');
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
  const branch = `${branchPrefix}-${stamp}`;
  await git(repo, ['fetch', 'origin', BASE]);
  const dir = mkdtempSync(join(tmpdir(), 'roots-editor-publish-'));
  const tree = join(dir, 'tree');
  const log = [];
  try {
    await git(repo, ['worktree', 'add', '-b', branch, tree, `origin/${BASE}`]);
    const read = f => (existsSync(join(tree, f)) ? readFileSync(join(tree, f), 'utf8') : '');
    const before = new Map(files.map(f => [f, read(f)]));
    const patchFile = join(dir, 'changes.patch');
    writeFileSync(patchFile, patch);
    try {
      await git(tree, ['apply', '--3way', '--whitespace=nowarn', patchFile]);
    } catch (e) {
      throw fail(`Your changes do not apply on the latest develop (someone changed the same lines). Reload from disk after pulling develop, then redo them.\n${(e.stderr || e.message).trim()}`, 409);
    }
    const change = describe(before, new Map(files.map(f => [f, read(f)])));
    const changelog = join(tree, 'CHANGELOG.md');
    writeFileSync(changelog, addChangelogLines(readFileSync(changelog, 'utf8'), change.lines));
    // the checks, with the project's own packages
    const modules = join(repo, 'node_modules');
    if (existsSync(modules)) {
      symlinkSync(modules, join(tree, 'node_modules'), 'junction');
      const opts = { cwd: tree, maxBuffer: 64 * 1024 * 1024, windowsHide: true, timeout: 900000 };
      if (checks.typecheck) {
        try { await run(process.execPath, [join(modules, 'typescript', 'bin', 'tsc'), '--noEmit'], opts); log.push('Typecheck passed.'); }
        catch (e) { throw fail(`The typecheck fails, so nothing was published:\n${tail(e) || e.message}`, 422); }
      }
      try {
        await run(process.execPath, [join(modules, 'vitest', 'vitest.mjs'), 'run', ...(checks.tests === 'all' ? [] : checks.tests)], opts);
        log.push(checks.tests === 'all' ? 'Every test passed.' : 'The tests passed.');
      } catch (e) {
        throw fail(`The tests fail, so nothing was published:\n${tail(e) || e.message}`, 422);
      }
    }
    await git(tree, ['add', '--', ...files, 'CHANGELOG.md']);
    await git(tree, ['commit', '-m', change.subject, '-m', change.commitBody]);
    if (dryRun) {
      log.push(`Dry run: committed on ${branch} in a temporary worktree, not pushed.`);
      const stat = await git(tree, ['show', '--stat', '--format=%s', 'HEAD']);
      const head = readFileSync(changelog, 'utf8').split(/\r?\n/).slice(0, 14).join('\n');
      await git(repo, ['worktree', 'remove', '--force', tree]).catch(() => undefined);
      await git(repo, ['branch', '-D', branch]).catch(() => undefined);
      return { url: '', number: 0, branch, ids: change.ids, lines: change.lines, title: change.title, log: [...log, stat.trim()], changelog: head };
    }
    await git(tree, ['push', '-u', 'origin', branch]);
    const url = await gh(tree, ['pr', 'create', '--repo', REPO_SLUG, '--base', BASE, '--head', branch, '--title', change.title, '--body', change.body(log)]);
    const number = Number(/\/pull\/(\d+)/.exec(url)?.[1]);
    log.push(`Opened ${url}`);
    return { url, number, branch, ids: change.ids, lines: change.lines, title: change.title, log };
  } catch (e) {
    // a failure before the push leaves no branch behind
    const pushed = await git(repo, ['ls-remote', '--heads', 'origin', branch]).catch(() => '');
    if (!pushed.trim()) await git(repo, ['branch', '-D', branch]).catch(() => undefined);
    throw e;
  } finally {
    await git(repo, ['worktree', 'remove', '--force', tree]).catch(() => undefined);
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Opens a pull request into develop with the book files' changes, with the changelog line the book rule allows and
 * the book tests. `message` is the commit subject; `dryRun` stops before the push (for checking the steps).
 */
export function publishBook(repo, { message, dryRun = false } = {}) {
  return publishChanges(repo, {
    files: FILES, branchPrefix: 'feature/book-edit', dryRun,
    checks: { tests: BOOK_TESTS },
    describe(before, after) {
      const pair = m => ({ en: parse(m.get(FILES[0])), es: parse(m.get(FILES[1])) });
      const change = describeChange(pair(before), pair(after));
      if (change.lines.length === 0) throw fail('Develop already has these changes: nothing to publish.');
      const subject = (message || '').trim() || (change.lines.some(l => l.includes('tutorial')) ? 'Change the tutorial' : change.lines[0].includes('extended') ? 'Extend the book' : 'Change the book');
      return {
        ids: change.ids, lines: change.lines, subject,
        commitBody: `Edited in the book editor (tools/book-editor). Panels: ${change.ids.slice(0, 60).join(', ')}${change.ids.length > 60 ? ', …' : ''}`,
        title: change.lines.map(l => l.slice(2, -1)).join(' '),
        body: () => [
          '## What this changes', '',
          `${change.lines.map(l => l.slice(2)).join(' ')} Edited in the book editor (\`tools/book-editor\`).`, '',
          `Pages: ${change.pagesBefore} → ${change.pagesAfter}. Panels changed (${change.ids.length}): ${change.ids.map(id => `\`${id}\``).join(', ') || 'none'}.`, '',
          '## How it was checked', '',
          '- [x] The book tests pass (`tests/book.test.ts`, `tests/book-images.test.ts`, `tests/tablets.test.ts`), run by the editor before publishing',
          '- [x] The editor validates every change with the game\'s validator and carves each panel with the game\'s renderer',
          '- [ ] Facts on the panels checked against the code (sotano-book §9)', '',
          '## Docs', '',
          '- The changelog line names only the action, as the book rule asks (GITFLOW, Changelog).',
        ].join('\n'),
      };
    },
  });
}

// ── practices ──

const PRACTICE_PATHS = ['src/content/items', 'src/i18n/locales/en.ts', 'src/i18n/locales/es.ts'];

/** The practice files that differ from the checkout's HEAD. */
async function practiceFiles(repo) {
  const out = await git(repo, ['diff', '--name-only', 'HEAD', '--', ...PRACTICE_PATHS]);
  return out.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
}

/** The changelog line the page proposes: the practices by name, rebalanced when a number moved, else their texts. */
export function practiceChangelogLine(names, numbers) {
  const list = names.length > 4 ? `${names.slice(0, 4).join(', ')} and ${names.length - 4} more` : names.join(', ');
  return numbers ? `- Practices rebalanced: ${list}.` : `- Practice texts improved: ${list}.`;
}

/** The practices as the checkout's last commit has them (for what a publish changes), read with practices-data's reader. */
export async function practicesAtHead(repo, readPractices, paths) {
  const names = (await git(repo, ['ls-tree', '--name-only', `HEAD:${paths.ITEMS_PATH}`])).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const files = [...names.filter(n => n.endsWith('.ts')).map(n => `${paths.ITEMS_PATH}/${n}`), paths.CATALOG_FILES.en, paths.CATALOG_FILES.es];
  const texts = new Map(await Promise.all(files.map(async f => [f, await git(repo, ['show', `HEAD:${f}`])])));
  return readPractices(repo, { list: () => names, read: f => texts.get(f) ?? '' });
}

export async function practicesPublishStatus(repo) {
  const branch = (await git(repo, ['rev-parse', '--abbrev-ref', 'HEAD'])).trim();
  const files = await practiceFiles(repo);
  return { branch, changed: files.length > 0, files };
}

/**
 * Opens a pull request into develop with the practices' changes (item files and the two catalogs). `summary` comes from
 * the page: `{ ids, names, numbers, details }`. `changelog` is the line to add (the page proposes one the owner may
 * change). Runs the typecheck and every test, because tests pin the numbers of practices.
 */
export async function publishPractices(repo, { message, changelog, summary = {}, dryRun = false } = {}) {
  const files = await practiceFiles(repo);
  if (files.length === 0) throw fail('There is nothing to publish: the practices are the same as this checkout’s last commit.');
  const names = Array.isArray(summary.names) ? summary.names.map(String) : [];
  const line = typeof changelog === 'string' && changelog.trim()
    ? `- ${changelog.trim().replace(/^-\s*/, '').replace(/[^.!?]$/, c => `${c}.`)}`
    : practiceChangelogLine(names, Boolean(summary.numbers));
  return publishChanges(repo, {
    files, branchPrefix: 'feature/practice-edit', dryRun,
    checks: { tests: 'all', typecheck: true },
    describe(before, after) {
      const changed = files.filter(f => before.get(f) !== after.get(f));
      if (changed.length === 0) throw fail('Develop already has these changes: nothing to publish.');
      const subject = (message || '').trim() || (summary.numbers ? 'Rebalance practices' : 'Improve practice texts');
      const details = Array.isArray(summary.details) ? summary.details.map(String).slice(0, 80) : [];
      return {
        ids: Array.isArray(summary.ids) ? summary.ids.map(String) : [], lines: [line], subject,
        commitBody: `Edited in the practices editor (tools/book-editor). Files: ${changed.join(', ')}`,
        title: line.slice(2).replace(/\.$/, ''),
        body: log => [
          '## What this changes', '',
          `${line.slice(2)} Edited in the practices editor (\`tools/book-editor\`).`, '',
          ...details.map(d => `- ${d}`), '',
          `Files: ${changed.map(f => `\`${f}\``).join(', ')}.`, '',
          '## How it was checked', '',
          `- [x] ${log.join(' ')} (run by the editor on the branch before publishing)`,
          '- [x] The editor checks every practice with the game\'s validator and shows its card and its inventory detail with the game\'s own markup',
          '- [ ] Each `effect` line says the new numbers, in both languages (sotano-items rule 12)',
          '- [ ] The sandbox shows no unexplained change (`npm run sandbox -- --check`), when a number moved', '',
          '## Docs', '',
          '- [ ] The practice\'s design document says the new numbers, when a number moved',
        ].join('\n'),
      };
    },
  });
}

/** A pull request's state and checks, summed up for the editor's buttons. */
export async function prStatus(repo, number) {
  const raw = await gh(repo, ['pr', 'view', String(number), '--repo', REPO_SLUG, '--json', 'number,url,state,title,mergeable,mergeStateStatus,statusCheckRollup,headRefName']);
  const pr = JSON.parse(raw);
  const checks = { passing: 0, failing: 0, pending: 0, failed: [] };
  for (const c of pr.statusCheckRollup ?? []) {
    const result = c.conclusion || c.state || c.status;
    if (['SUCCESS', 'NEUTRAL', 'SKIPPED'].includes(result)) checks.passing++;
    else if (['FAILURE', 'ERROR', 'CANCELLED', 'TIMED_OUT', 'ACTION_REQUIRED', 'STARTUP_FAILURE'].includes(result)) { checks.failing++; checks.failed.push(c.name || c.context); }
    else checks.pending++;
  }
  return { number: pr.number, url: pr.url, state: pr.state, title: pr.title, branch: pr.headRefName, mergeable: pr.mergeable, mergeState: pr.mergeStateStatus, checks };
}

/** Merges the pull request into develop and deletes its branch; `auto` waits for CI instead (when the repo allows it). */
export async function mergePr(repo, number, { auto = false } = {}) {
  const args = ['pr', 'merge', String(number), '--repo', REPO_SLUG, '--merge', '--delete-branch'];
  if (auto) args.push('--auto');
  await gh(repo, args);
  return prStatus(repo, number);
}
