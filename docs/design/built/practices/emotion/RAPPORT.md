# Rapport

Up: [Emotion folder](README.md) · [all practices](../README.md) · [built design](../../README.md)

| | |
|---|---|
| Old path tags | Emotion; also none |
| Path (chakra) | [Heart](../chakras/HEART.md) |
| Quality | 2 of 4 |
| Found in | treasure rooms |
| Inspired by | Rapport, the working alliance of therapy (Carl Rogers, On Becoming a Person, 1961) |
| Code | `src/content/items/rapport.ts` |

## What it means

Two things that understand each other pass the current along.

## What it does

Only negative intentions charge an ordinary loose cube instead of breaking it. One hit gives small sparks; two give stronger sparks, even while the block is held. A third hit detonates it through the normal negative-bomb pipeline (no bomb spent). In the Ego cave normal bombs do not work, so a third hit leaves the twice-charged block intact. Real bombs, special cubes and positive placement keep their normal behaviour.

## Stats and events

- The practice turns the ordinary negative hit into a charge through the `looseCubeHit` hook. It does not recursively fire intentions.
- Only a player kick or throw arms moving damage. Charge one reaches 2 blocks and uses the ordinary cube damage at that speed and material; charge two reaches 4 blocks and doubles that same damage. Each cube can zap at most once per 0.28 seconds while moving fast enough; it never zaps allies or damages while resting. A launched cube loses its charge when it settles.
- The held cube keeps its charge and attached sparks through selection and compatible saves. Placing, giving or using that cube removes its charge; loose cubes are discarded on save/continue like other loose blocks.

## Synergies and chakra

- [Heart path](../chakras/HEART.md) (counts the heart tag; four practices open the path)

## Open questions

- None recorded.
