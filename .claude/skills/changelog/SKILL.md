---
name: changelog
description: Changelog fragments for The Roots. Use it EVERY time you prepare a feature or fix pull request, and at every release or hotfix. Each pull request adds one fragment, docs/changelog.d/<issue>.md, and never edits CHANGELOG.md; the fragment names the issue, the user-visible change and the deployment actions. Covers the format, the rules the CI check enforces, deployment notes, the PR body, and the release command.
---

# Changelog fragments

Pull requests never edit `CHANGELOG.md`. Each one adds **one fragment**, `docs/changelog.d/<issue>.md`, so concurrent pull requests never conflict on the changelog. A release merges the fragments into a version section. Full reference: [docs/changelog.d/README.md](../../../docs/changelog.d/README.md). Process: [GITFLOW.md, Changelog](../../../docs/process/GITFLOW.md#changelog).

## When preparing a feature or fix pull request

1. **Write `docs/changelog.d/<issue>.md`**, where `<issue>` is the GitHub issue number (`526.md`). A second pull request for the same issue writes `<issue>-<suffix>.md`. **Never edit `CHANGELOG.md`**, not even `## Unreleased`.
2. **Use the format:**

   ```markdown
   ### #526 — Short user-visible title

   - **What changed (path/to/file)**: one concise bullet per change.

   Issue: https://github.com/yeagob/sotano/issues/526

   #### Deployment notes

   No deployment action required.
   ```

   - The first line is a `###` heading with the issue number and a short title a player or tester understands.
   - One bullet per user-visible change, with the main file in parentheses. Say what the player sees, not how the code does it.
   - Link the issue.
   - No `#` or `##` headings anywhere (they belong to `CHANGELOG.md`).
3. **Write the deployment notes** under `#### Deployment notes` (a suffix is allowed: `#### Deployment notes (.env)`). List, when they apply:
   - **Environment variables** added, changed or removed: the name, the target environment (Vercel production, preview, local `.env`), and whether a restart or redeploy is needed. **Never write a secret value**; name the variable and where the owner keeps its value.
   - **Configuration changes** outside the code (Vercel project settings, GitHub settings, labels, branch protection).
   - **Migrations**: a save-format version bump (see `sotano-persistence`), and what happens to old saves.
   - **Existing records** that must be edited by hand.
   - **The order of operations**, when the steps depend on each other.
   - **How to verify** the deployment worked.
   - **Rollback**: how to undo it.
   - **Repo defaults versus what is deployed**: a default in the repository is not what production runs; say which one changes and what the owner must set by hand.
   - Write `No deployment action required.` when that is true. It is the usual case for this game.
4. **Never spoil the tutorial or the book.** A change to a wall panel, a tutorial page or a page of the hidden book names only the action, in the title and the bullets: `The tutorial was changed.`, `The book was extended.` (GITFLOW, Changelog; `sotano-book`).
5. **Keep the fragment in sync with the final diff.** When review changes the pull request, update the fragment in the same branch before the merge. Remove bullets for what was dropped.
6. **Put the changelog entry and the deployment actions in the PR body**, under the template's `Changelog` section: copy the fragment's bullets and its deployment notes.
7. **Check it:** `npm run changelog:check` lists every problem. `npm test` runs the script's tests.

A change invisible to players and to the deployment (a refactor, a test, a docs fix) may skip the fragment: say so in the PR body and ask the owner to add the `no-changelog` label. The CI job `changelog` fails a `feature/*` or `fix/*` pull request into `develop` that adds no fragment and has no such label.

## Rules the check enforces

`npm run changelog:check` (CI job `changelog`):

- the name is `<issue>.md` or `<issue>-<suffix>.md`; `README.md` and `example-*` files are never released;
- the fragment starts with `### #<issue>`, naming the issue of its file name;
- no `#` or `##` headings; headings inside fenced code blocks (```` ``` ```` or `~~~`) are ignored;
- a `#### Deployment notes` heading exists;
- every code fence is closed;
- `## Unreleased` in `CHANGELOG.md` holds only the standard note, and the Table of Contents is current.

## At a release or a hotfix

Only on a `release/<version>` or `hotfix/*` branch, never on a feature branch:

```
npm run changelog:check
npm run changelog:release -- <version>      # 0.3.6, 0.2.6-alpha, 0.3.5.f2, 0.2.8-alpha.f1
```

It writes the fragments, highest issue first, into `## <version> · <date>` under `## Unreleased`, carries any hand-written leftover from `## Unreleased`, resets it to the note, regenerates the Table of Contents and deletes the fragments. `--dry-run` prints the result only; `--date YYYY-MM-DD` sets the date. Commit `CHANGELOG.md` and the deleted fragments together. The version, the tag and the hotfix label are unchanged: see `sotano-github`.
