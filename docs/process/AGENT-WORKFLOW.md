# Shared agent workflow

## Scope and language

- Work in an isolated branch or worktree. Follow [GitFlow](GITFLOW.md), never push directly to `develop` or `main`, and do not release without the owner's approval.
- Keep changes surgical and preserve existing behavior and compatible saves. Use [seeded RNG](../architecture/RNG.md) for every game outcome that is random.
- Write documentation, comments, identifiers, commits, issues and source text in English; speak Spanish with the owner. Ship player-facing UI text in English and Spanish through `src/i18n/`.
- Create requested issues on GitHub in `yeagob/sotano`, not in a local file; use the relevant `bug` or `feature` label. Clarify meaning, names, story or scope with the owner when genuinely unclear.
- Update the matching design and indexes in the same change. `built/` is for verified behavior, `not-built/` for decisions and proposals. Major architecture decisions use the engineer, architect and mediator review in [the docs skill](../../.claude/skills/sotano-docs/SKILL.md).

## Verification

- Use the necessary [task skills](../../.claude/skills/README.md). Run focused tests during work; `npm run typecheck` and `npm test` before integration. Run `npm run sandbox -- --check` when item behavior or scenarios can change.
- For player-facing changes, test through the actual entry point where possible. Record what you did and what you could not verify; follow the [recordings skill](../../.claude/skills/sotano-recordings/SKILL.md) when using Playwright.
- Follow the [changelog skill](../../.claude/skills/changelog/SKILL.md) for PRs; do not edit the release changelog from a feature branch.

## Private publishing boundary

The owner's private campaign work and local-only publishing skill stay out of Git. ChatGPT/Codex owns these private workflows in this workspace; Claude must not use or modify them. The repository's [promo skill](../../.claude/skills/sotano-promo/SKILL.md) covers preparing public assets, not authorization to publish. Do not publish, create accounts, contact platforms or expose credentials without explicit owner approval.
