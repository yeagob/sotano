<!--
Open this pull request into `develop` (feature/* and fix/*).
Only release/* and hotfix/* branches may target `main`. See docs/process/GITFLOW.md.
-->

## What this changes

<!-- One or two sentences, from the player's side when it is a game change. -->

Closes #

## How it was checked

- [ ] `npm run typecheck && npm test` passes locally
- [ ] Played it in the browser, if the change is visible or audible (keyboard, and gamepad or touch if the change touches controls)
- [ ] Player-facing text added or changed is in every shipped language (`src/i18n/`)

## Changelog

<!--
Add one fragment, docs/changelog.d/<issue>.md, and never edit CHANGELOG.md.
Format and rules: docs/changelog.d/README.md. Paste the fragment's bullets and
its deployment notes here. A change invisible to players and to the deployment
can skip the fragment: say so here and add the `no-changelog` label.
The tutorial and the book are never spoiled: name only the action.
-->

- [ ] `docs/changelog.d/<issue>.md` added and in sync with the final diff (`npm run changelog:check` passes), or the PR is labelled `no-changelog`

**Deployment actions:** No deployment action required.

## Docs

- [ ] The matching doc in `docs/` is updated in this pull request, or this change does not change behaviour

## Notes for the reviewer

<!-- Anything you were unsure about, and what you would like checked. -->
