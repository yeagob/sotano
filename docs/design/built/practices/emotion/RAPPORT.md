# Transmit Your Energy

Up: [Emotion folder](README.md) · [all practices](../README.md) · [built design](../../README.md)

| | |
|---|---|
| Old path tags | Emotion; also none |
| Path (chakra) | [Heart](../chakras/HEART.md) |
| Quality | 3 of 4 |
| Found in | treasure rooms |
| Inspired by | Rapport, the working alliance of therapy (Carl Rogers, On Becoming a Person, 1961) |
| Code | `src/content/items/rapport.ts` |

## What it means

Let your energy nourish the people around you and the places you inhabit.

Your energy leaves a mark on the people you interact with and the spaces you inhabit. You can convey it through your words, your gestures and your way of being. Let your passage through the world help others grow.

## What it does

Both polarities charge an ordinary loose cube instead of breaking or placing it. An opposite hit starts stage one of the new polarity; only three matching hits can detonate it. One hit gives small sparks; two give stronger sparks, even while the block is held. A third hit detonates it through the normal bomb pipeline of the stored polarity (no bomb spent). In the Ego cave only negative bombs work, so a third positive hit leaves the twice-charged block intact there. Real bombs and special cubes keep their normal behaviour. Without this practice, positive placement is unchanged.

## Stats and events

- The practice turns the ordinary intention hit into a charge through the `looseCubeHit` hook. It does not recursively fire intentions.
- Only a player kick or throw arms moving damage. Charge one reaches 2 blocks and uses the ordinary cube damage at that speed and material; charge two reaches 4 blocks and doubles that same damage. Each cube can zap at most once per 0.28 seconds while moving fast enough; negative pulses hit exposed hostiles only; positive pulses use the same force and radius through the ordinary positive-intention conversion/healing rules, skipping full-health allies. Neither pulses while resting. A launched cube loses its charge when it settles.
- The held cube keeps its charge polarity independently of the player and its attached sparks (mint/pearl for positive, the original warm light for negative) through selection and compatible saves. Placing, giving or using that cube removes its charge; loose cubes are discarded on save/continue like other loose blocks.

## Synergies and chakra

- Remember Breathing charges each loose cube at most once per breath, even with multiple rays or repeated contact. A pulse is not a new intention or a hand throw.
- [Heart path](../chakras/HEART.md) (counts the heart tag; four practices open the path)

## Open questions

- None recorded.
