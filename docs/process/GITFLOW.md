# Git workflow: GitFlow

THE ROOTS is developed with GitFlow. `main` is always the last stable version. `develop` is where the next version is built and tested. Everything else lives on short-lived branches that come from one of those two and go back into them through a pull request.

This is the rule for code, docs, art, levels, the bestiary and the process itself.

## Branches

| Branch | Comes from | Goes into | Lives for | Name |
|---|---|---|---|---|
| `main` | | | forever | the stable version; every release is a tag on it |
| `develop` | `main` (once) | | forever | the integration branch; the default branch of the repository |
| `feature/<issue>-<slug>` | `develop` | `develop` | one issue | new behaviour, content or docs |
| `fix/<issue>-<slug>` | `develop` | `develop` | one issue | a bug that is not urgent |
| `release/<version>` | `develop` | `main`, then `develop` | kept as history | the last fixes and the version bump |
| `hotfix/<issue>-<slug>` | `main` | `main`, then `develop` | one fix | a bug in the stable version that cannot wait |
| `chore/<slug>` | `develop` | `develop` | one change | process, docs or merge work that has no issue, such as the back-merge of a release |

- `<issue>` is the GitHub issue number. Work without an issue is rare; open one first.
- `<slug>` is two to five words in lowercase, joined with dashes: `feature/42-cave-water-flow`.
- **Feature, fix, hotfix and chore branches are deleted when their pull request is merged**, both on the remote and locally (`git push origin --delete <branch>`, then `git branch -d <branch>`). The history stays in the merge commit.
- **Release branches are kept.** `release/<version>` stays on the remote and locally after the release, as the history of that version. Nothing else is kept once merged.

## Versions

Versions follow [Semantic Versioning](https://semver.org/): `MAJOR.MINOR.PATCH`, set in `package.json`. The build shows it next to the build stamp (`v0.1.1-dev · 2610291200`), so every tester can say which build they played.

- **`main` carries the released version**, `0.2.0` today. Each release is an annotated tag `v0.2.0` on that commit.
- **`develop` carries the next version with a `-dev` suffix**, `0.2.1-dev` today: the next release is a patch of 0.2.0 until the owner decides otherwise, so fixes and small changes after a release are patches, not a new minor. The suffix ends when the release branch is cut.
- **`main` and `develop` hold the same code**, except for the version number in `package.json`.
- **Tester builds** are the tagged releases on `main`. `0.1.0` is the first one: the first stable version and the first one given to testers. A pre-release tag such as `v0.2.0-beta.1` can be cut from a `release/0.2.0` branch when testers need to try something before the stable tag. The owner's testing builds of the `0.2.x` line may carry the `alpha` label: `0.2.6-alpha`, tagged `v0.2.6-alpha` on `main`, with a GitHub release marked as a pre-release. The label is part of the package version, so `release/0.2.6-alpha` sets `package.json` to `0.2.6-alpha` and `develop` returns to the next dev version (`0.2.7-dev`) after the back-merge.

Which part of the version changes:

- **PATCH** (`0.1.1`): every release while the game is in development: fixes, new practices, floors, enemies and systems alike. The owner does not bump MINOR for features until a version is declared a stable testing version.
- **MINOR** (`0.2.0`): only when the owner declares a new stable testing version, the one that goes to testers. Not a feature count.
- **MAJOR** (`1.0.0`): the release we call finished.
- **Hotfix suffix** (`0.1.2.f1`, `0.1.2.f2`…): a hotfix on a released PATCH adds `.f1`, `.f2` and so on to that version. Its valid SemVer package version uses `-f1`, `-f2`; the build UI converts that suffix to the dotted release label.

## Issues

Players and testers report through the [issue templates](../../.github/ISSUE_TEMPLATE/). Every issue gets a label and, once it is accepted for work, a milestone with the version it is aimed at.

1. **Triage.** The owner reads the issue, asks what is missing, and labels it (`bug`, `feature`, `question`, `needs-info`).
2. **Branch.** Create `feature/<issue>-<slug>` or `fix/<issue>-<slug>` from `develop`.
3. **Work.** Keep the branch small. Update the docs in the same branch, as the [documentation rules](../README.md) require, and keep every player-facing text in every shipped language.
4. **Pull request.** Open a PR into **`develop`**, fill in the template, and link the issue with `Closes #<issue>`.
5. **Checks.** The [CI workflow](../../.github/workflows/ci.yml) must be green: typecheck and tests.
6. **Review and merge.** The owner merges with a merge commit (not squash, not rebase), so the branch shows in the history, once CI is green. The owner is the only maintainer, so no second person has to approve; an agent review on the PR is optional and does not block the merge.

## Releases

A release is cut when `develop` has enough for a version, or on a steady rhythm, whichever comes first.

1. Create `release/<version>` from `develop`. Set `package.json` to the release version without the dev suffix (`npm version 0.2.0 --no-git-tag-version`). An alpha keeps its label (`npm version 0.2.6-alpha --no-git-tag-version`). Fix only what the release needs.
   If the release carries a news item, switch it on here, with the owner's yes ([`sotano-news`](../../.claude/skills/sotano-news/SKILL.md) §5).
   Then build the changelog section from the fragments, in this order:
   1. `npm run changelog:check`
   2. `npm run changelog:release -- <version>` (for example `npm run changelog:release -- 0.2.6-alpha`)
   3. Commit `CHANGELOG.md` and the removal of the fragments together.
2. Open a PR from `release/<version>` into **`main`**. CI must be green. Merge with a merge commit.
3. Tag the merge commit on `main`: `git tag -a v0.2.0 -m "THE ROOTS 0.2.0"`, then push the tag. Publish the changelog section of the version as the GitHub release notes.
4. Merge `main` back into `develop` (a `chore/back-merge-<version>` branch from `develop`, merged into `develop` by PR), and set `develop` to the next patch with the suffix (`0.2.1-dev` after 0.2.0). The owner decides when a MINOR comes next, not the release itself.
5. Keep the release branch. `release/<version>` stays on the remote and locally as the history of that version.
6. Vercel automatically deploys only `main` to production. The release is live when the production deployment for the tag is ready. `develop` and every other branch require an explicitly requested manual preview.

## Changelog

[CHANGELOG.md](../../CHANGELOG.md) is the record of what each version changed, written for players and testers. It is kept in the repository, so the release notes travel with the code.

- **Every pull request that merges into `develop` adds one fragment, `docs/changelog.d/<issue>.md`, and never edits `CHANGELOG.md`**, so concurrent pull requests never conflict on it. The format and the rules are in [docs/changelog.d/README.md](../changelog.d/README.md); agents follow the [`changelog` skill](../../.claude/skills/changelog/SKILL.md). A fragment starts with `### #<issue> — <short user-visible title>`, has one bullet per change and a `#### Deployment notes` heading.
- **`## Unreleased` holds only a standard note** that points to the fragments. `npm run changelog:check` (CI job `changelog`) fails on a malformed fragment or on anything written under `## Unreleased`.
- **A feature or fix PR with no fragment is not ready to merge**, unless the change is invisible to players and to the deployment (a refactor, a test, a docs fix). Label it `no-changelog` and say so in the PR body.
- **The tutorial and the book are never spoiled.** A change to the Roots' wall panels, a tutorial page or a page of the hidden book gets a fragment whose title and bullets name only the action: `- The tutorial was changed.`, `- The book was extended.`, `- The book was changed.` The line never says what a page teaches or tells, never quotes or paraphrases a panel, and never gives a page number, a title, an author or how many pages were added. The same holds for the pull request title, the release notes and the release announcement. The detail lives in the pull request body and the design documents, which players do not read as release notes.
- **Cutting a release** (step 1 of Releases): on the `release/<version>` branch, `npm run changelog:release -- <version>` writes the fragments into a new `## <version> · <date>` section under `## Unreleased`, highest issue first, resets `## Unreleased` to the note, regenerates the Table of Contents and deletes the fragments. `--dry-run` prints the result without changing anything.
- **Publishing a release**: the tag's changelog section is the release notes. Copy it into the GitHub release for the tag, and publish it with the tag on `main`.
- **Hotfixes** add their fragment on the `hotfix/*` branch and run `npm run changelog:release -- <dotted label>` there (`0.3.5.f2`, `0.2.8-alpha.f1`), so the fix gets its own section under the new label.

## Hotfixes

For a bug in the stable version that cannot wait for the next release:

1. Create `hotfix/<issue>-<slug>` from `main`.
2. Fix, set the next hotfix suffix in `package.json` (`0.1.2-f1`, then `0.1.2-f2`; after an alpha, `0.2.8-alpha-f1`), and open a PR into **`main`**.
3. Tag the merged release with its dotted label (`v0.1.2.f1`) and publish the matching changelog section as a GitHub release.
4. Merge `main` into `develop` so the fix is not lost in the next release.

## Rules

- **No direct commits to `main`.** Every change reaches it through a `release/*` or `hotfix/*` pull request. CI blocks any other source branch.
- **No direct commits to `develop`** after the process is set up. Use a `feature/*` or `fix/*` branch. The exception: a deploy the owner asks for, pushed as a fast-forward of `develop` from a branch that has passed `npm run typecheck` and `npx vitest run`, never a force push.
- **Pull requests into `main` come only from `release/*` or `hotfix/*`.** The CI job `gitflow` enforces this.
- **Keep `develop` green.** A failing `develop` blocks every other branch; fix it first.
- **Docs travel with the change.** See [the documentation rules](../README.md).
- **Nothing ships untested.** `npm run typecheck && npm test` is the minimum before a PR.

## Setting it up on GitHub

These are settings, not files in the repository. The owner applies them once:

- **Default branch:** `develop`, so new pull requests target it without a choice.
- **Branch protection on `main`:** require a pull request, require the `CI` status checks, block force pushes and deletion.
- **Branch protection on `develop`:** require a pull request and the `CI` status checks; block force pushes and deletion.
- **Vercel:** production branch `main`. The versioned [`vercel.json`](../../vercel.json) permits automatic Git deployments only for `main` (all other branch names, including names with slashes, are disabled). GitHub Actions CI still runs normally. See the [Vercel Git configuration](https://vercel.com/docs/project-configuration/git-configuration).
- **Manual previews:** only on the owner’s request, with quota available. From a clean checkout of the exact approved commit, confirm the SHA (`git rev-parse HEAD`) and that the Vercel CLI is linked to the existing `sotano` project, then run `vercel deploy` without `--prod` to create a preview. Verify its URL and commit before reporting it. Never promote a preview or deploy `main` manually without the owner’s release authorization.
- **Tags:** protect `v*` so a released tag cannot be moved.
