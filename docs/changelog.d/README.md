# Changelog fragments

Every pull request that changes what players, testers or the deployment see adds **one fragment** here, named after its GitHub issue: `docs/changelog.d/526.md`. Pull requests never edit [CHANGELOG.md](../../CHANGELOG.md), so two pull requests never conflict on it. A release merges the fragments into a new version section of the changelog and deletes them.

The agent guide is the [`changelog` skill](../../.claude/skills/changelog/SKILL.md). The release process is in [GITFLOW.md](../process/GITFLOW.md#changelog).

## Format

````markdown
### #526 — Short user-visible title

- **What changed (path/to/file)**: one concise bullet per change.

#### Deployment notes

No deployment action required.
````

## Rules

`npm run changelog:check` enforces these and lists every problem it finds:

- **The name is the issue number**: `<issue>.md` (`526.md`). A second pull request for the same issue adds `<issue>-<suffix>.md` (`526-followup.md`).
- **It starts with a `###` heading** that names the same issue: `### #526 — ...`.
- **No `#` or `##` headings.** Those belong to the changelog itself. Use `###` and deeper.
- **It has a `#### Deployment notes` heading.** A suffix is allowed (`#### Deployment notes (.env)`). Write `No deployment action required.` when that is true.
- **Every code fence is closed.** Headings inside fenced code blocks (```` ``` ```` or `~~~`) are ignored; a fence closes with the same character, at least as long as the opening one, with no info string.
- **The tutorial and the book are never spoiled.** A fragment for a wall panel, a tutorial page or a page of the hidden book names only the action (`The tutorial was changed.`, `The book was extended.`), as [GITFLOW.md](../process/GITFLOW.md#changelog) requires.
- `README.md` and files whose name starts with `example-` are never released. The check still validates the format of an `example-` file, without the issue-number rule.

`## Unreleased` in `CHANGELOG.md` holds only a standard note that points here. The check fails if anything else is written under it.

## Release

On the `release/<version>` branch (or the `hotfix/*` branch, with its dotted label):

```
npm run changelog:check
npm run changelog:release -- 0.3.6
```

The release command takes our version labels: `0.3.6`, `0.2.6-alpha`, `0.2.8-alpha.f1`, `0.3.5.f2` (never a `-dev` version). It:

1. orders the fragments by issue number, highest first, then by file name;
2. writes them, in that order, into a new `## <version> · <date>` section right after `## Unreleased` (`--date YYYY-MM-DD` sets the date; today by default);
3. carries any hand-written leftovers under `## Unreleased` into that section, so nothing is lost, and resets `## Unreleased` to the standard note;
4. regenerates the `## Table of Contents` from the `##` and `###` headings, with GitHub anchors;
5. deletes the fragments it used.

It stops with an error when there is nothing to release, or when the version already has a section. `--dry-run` prints the new changelog and changes nothing. Commit `CHANGELOG.md` and the deleted fragments together.

`npm run changelog:toc` regenerates the Table of Contents alone, after a hand edit of an older section.

The script is [scripts/build-changelog.mjs](../../scripts/build-changelog.mjs); its tests run with `npm run test:changelog` (part of `npm test`).
