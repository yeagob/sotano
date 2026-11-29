// Publishing the book from the editor (tools/book-editor/README.md, "Publish"), following GitFlow
// (docs/process/GITFLOW.md): never a commit in the checkout the editor runs in. The book files' changes against the
// checkout's HEAD are applied in a temporary worktree on a new `feature/book-edit-<time>` branch from origin/develop,
// with the changelog line the book rule allows (only "changed" or "extended", never what), checked with the book
// tests, pushed, and opened as a pull request into develop. A second step merges it once CI passes.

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

/**
 * Opens a pull request into develop with the book files' changes. `message` is the commit subject; `dryRun` stops
 * before the push (for checking the steps). Throws with the
 * reason when the changes do not apply on develop, when the book tests fail, or when git or gh fail.
 */
export async function publishBook(repo, { message, dryRun = false } = {}) {
  const patch = await git(repo, ['diff', '--binary', 'HEAD', '--', ...FILES]);
  if (!patch.trim()) throw fail('There is nothing to publish: the saved book is the same as this checkout’s last commit.');
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
  const branch = `feature/book-edit-${stamp}`;
  await git(repo, ['fetch', 'origin', BASE]);
  const dir = mkdtempSync(join(tmpdir(), 'roots-book-publish-'));
  const tree = join(dir, 'tree');
  const log = [];
  try {
    await git(repo, ['worktree', 'add', '-b', branch, tree, `origin/${BASE}`]);
    const before = { en: parse(readFileSync(join(tree, FILES[0]), 'utf8')), es: parse(readFileSync(join(tree, FILES[1]), 'utf8')) };
    const patchFile = join(dir, 'book.patch');
    writeFileSync(patchFile, patch);
    try {
      await git(tree, ['apply', '--3way', '--whitespace=nowarn', patchFile]);
    } catch (e) {
      throw fail(`Your changes do not apply on the latest develop (someone changed the same panels). Reload from disk after pulling develop, then redo them.\n${(e.stderr || e.message).trim()}`, 409);
    }
    const after = { en: parse(readFileSync(join(tree, FILES[0]), 'utf8')), es: parse(readFileSync(join(tree, FILES[1]), 'utf8')) };
    const change = describeChange(before, after);
    if (change.lines.length === 0) throw fail('Develop already has these changes: nothing to publish.');
    const changelog = join(tree, 'CHANGELOG.md');
    writeFileSync(changelog, addChangelogLines(readFileSync(changelog, 'utf8'), change.lines));
    // the book tests, with the project's own packages
    const modules = join(repo, 'node_modules');
    if (existsSync(modules)) {
      symlinkSync(modules, join(tree, 'node_modules'), 'junction');
      try {
        await run(process.execPath, [join(modules, 'vitest', 'vitest.mjs'), 'run', ...BOOK_TESTS], { cwd: tree, maxBuffer: 64 * 1024 * 1024, windowsHide: true, timeout: 300000 });
        log.push('Book tests passed.');
      } catch (e) {
        const out = `${e.stdout ?? ''}\n${e.stderr ?? ''}`.split(/\r?\n/).filter(l => /FAIL|✗|×|Error|expected|problem|- /.test(l)).slice(0, 40).join('\n');
        throw fail(`The book tests fail, so nothing was published:\n${out || e.message}`, 422);
      }
    }
    await git(tree, ['add', '--', ...FILES, 'CHANGELOG.md']);
    const subject = (message || '').trim() || (change.lines.some(l => l.includes('tutorial')) ? 'Change the tutorial' : change.lines[0].includes('extended') ? 'Extend the book' : 'Change the book');
    await git(tree, ['commit', '-m', subject, '-m', `Edited in the book editor (tools/book-editor). Panels: ${change.ids.slice(0, 60).join(', ')}${change.ids.length > 60 ? ', …' : ''}`]);
    if (dryRun) {
      // everything but the push and the pull request: the branch is dropped
      log.push(`Dry run: committed on ${branch} in a temporary worktree, not pushed.`);
      const stat = await git(tree, ['show', '--stat', '--format=%s', 'HEAD']);
      const head = readFileSync(changelog, 'utf8').split(/\r?\n/).slice(0, 14).join('\n');
      await git(repo, ['worktree', 'remove', '--force', tree]).catch(() => undefined);
      await git(repo, ['branch', '-D', branch]).catch(() => undefined);
      return { url: '', number: 0, branch, ids: change.ids, lines: change.lines, log: [...log, stat.trim()], changelog: head };
    }
    await git(tree, ['push', '-u', 'origin', branch]);
    const title = change.lines.map(l => l.slice(2, -1)).join(' ');
    const body = [
      '## What this changes', '',
      `${change.lines.map(l => l.slice(2)).join(' ')} Edited in the book editor (\`tools/book-editor\`).`, '',
      `Pages: ${change.pagesBefore} → ${change.pagesAfter}. Panels changed (${change.ids.length}): ${change.ids.map(id => `\`${id}\``).join(', ') || 'none'}.`, '',
      '## How it was checked', '',
      '- [x] The book tests pass (`tests/book.test.ts`, `tests/book-images.test.ts`, `tests/tablets.test.ts`), run by the editor before publishing',
      '- [x] The editor validates every change with the game\'s validator and carves each panel with the game\'s renderer',
      '- [ ] Facts on the panels checked against the code (sotano-book §9)', '',
      '## Docs', '',
      '- The changelog line names only the action, as the book rule asks (GITFLOW, Changelog).',
    ].join('\n');
    const url = await gh(tree, ['pr', 'create', '--repo', REPO_SLUG, '--base', BASE, '--head', branch, '--title', title, '--body', body]);
    const number = Number(/\/pull\/(\d+)/.exec(url)?.[1]);
    log.push(`Opened ${url}`);
    return { url, number, branch, ids: change.ids, lines: change.lines, log };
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
