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

The first four intention hits charge an ordinary loose cube, and the most recent hit determines its charge polarity. Each stage has stronger sparks. At stage four the block pulses in size, ±15% once a second, loose or in the hand. The fifth intention discharges it and performs its normal action according to the fifth hit: negative shatters it without an explosion, positive puts it back into a supported, clear cell. If that cell cannot be filled, the uncharged cube is pushed in the ordinary way and remains available to pick up or hit again. Real bombs and special cubes keep their normal behaviour.

A block at stage four can explode after the player deliberately throws or kicks it, but only when both the launch and the collision meet the speed gates: at least 9 blocks/s at launch and at collision, and 8.5 blocks/s closing into the contact. Natural falls, slow kicks and glancing contacts do not detonate it. The threshold preserves a default straight throw (9 horizontal + 2 lift = 9.22 blocks/s) and a walking kick (4.5 + 1.3 × 4.6 = 10.48 horizontal, plus lift), while excluding a standing kick (4.5 horizontal + 3.2 lift = 5.52 blocks/s). In the gameplay sandbox at a 60 Hz step, observed initial post-step speeds were 9.14 (throw), 5.52 (standing kick) and 10.95 (walking kick); the throw and walking kick hit the wall and exploded once each, while the standing kick and a free fall reaching 9.97 did not. The explosion is the normal bomb of the stored polarity (no bomb spent). In the Ego cave only negative bombs work, so a positive block survives its crash there. Without this practice ordinary cube handling is unchanged (#1352).

## Stats and events

- The practice turns the ordinary intention hit into a charge through the `looseCubeHit` hook. It does not recursively fire intentions.
- Only a player kick or throw arms moving damage. Stage one reaches 2 blocks and uses the ordinary cube damage at that speed and material; stage two reaches 4 blocks and doubles that damage; stages three and four reach 6 blocks and triple it, keeping the previous maximum ray power. Every zap draws the ray of [Receiving Insight](../BOMBS.md) (`insightRay`) from the block to the being, red for negative and white for positive, with its sound. Each cube can zap at most once per 0.28 seconds while moving fast enough; negative pulses hit exposed hostiles only; positive pulses use the same force and radius through the ordinary positive-intention conversion/healing rules, skipping full-health allies. Neither pulses while resting. A launched cube loses its charge when it settles.
- The held cube keeps its charge polarity independently of the player and its attached sparks (mint/pearl for positive, the original warm light for negative) through selection and compatible saves. The optional hand charge version distinguishes the new stage three from the old maximum (legacy ±3 becomes ±4). Placing, giving or using that cube removes its charge; loose cubes are discarded on save/continue like other loose blocks.

## Synergies and chakra

- Remember Breathing advances or resolves each loose cube at most once per breath, even with multiple rays or repeated contact. A pulse is not a new intention or a hand throw.
- [Heart path](../chakras/HEART.md) (counts the heart tag; four practices open the path)

## Open questions

- None recorded.
