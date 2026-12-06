### #000 — Changelog fragments: pull requests no longer conflict on the changelog

- **Each pull request adds one fragment (docs/changelog.d/)**: a file named after its issue, `<issue>.md`, instead of a line in `CHANGELOG.md`.
- **Release command (scripts/build-changelog.mjs)**: `npm run changelog:release -- <version>` merges the fragments into a new `## <version> · <date>` section, regenerates the Table of Contents and deletes the fragments.
- **Check in CI (.github/workflows/ci.yml)**: a `changelog` job runs `npm run changelog:check` and `npm run test:changelog` on every pull request, and asks a feature or fix pull request into `develop` for a fragment unless it carries the `no-changelog` label.

#### Deployment notes

No deployment action required. The `no-changelog` label must exist on GitHub before a pull request can use it.
