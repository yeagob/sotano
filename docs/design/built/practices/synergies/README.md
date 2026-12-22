# Synergies

Up: [practices](../README.md) · [built design](../../README.md)

A synergy is a rule that switches on while a set of practices is held together. The code keeps them in one file, `src/content/synergies.ts`, and re-evaluates them every time the list of practices changes. A synergy can add stats or event hooks, replace a practice's weapon, or switch off one hook of a practice while it is held. Seven are built, one per combination below. Each has its own document.

| Synergy | Requires | Effect as built |
|---|---|---|
| [One Clear Cut](ONE-CLEAR-CUT.md) | Cut Ties with Toxic Relationships + Remember Breathing | Charge and release a giant blade of light that sweeps 140 degrees and cuts everything in it. The combination outranks the weapon of either practice. |
| [Somatic Release](SOMATIC-RELEASE.md) | Symbolic Act + Grounding | Blocks you kick become volatile: they burst on impact, like thrown blocks under Symbolic Act. |
| [Compound Effect](COMPOUND-EFFECT.md) | Kaizen + Mindful Focus | Intentions pierce stone and brick as well: the pierce tier is at least 1. |
| [Hearth](../FIRE.md#hearth-synergy) | Three practices with the fire tag (Kindling counts) | Damage +1 and fire rate ×1.1. A fire burst (Kindling's flare, Stolen Fire's burst) warms you a quarter heart, at most every 4 s, while you are hurt. |
| [Total Expansion](FLOODING.md) | Exposure + Habit Stacking | When you break or heal a block, the effect reaches blocks of the same material that share a face with it. It doesn't chain. |

The seven chakras are also synergies in code, with a count of four practices that share a chakra tag. They have their own folder: [chakras](../chakras/README.md).

## Open questions

- None open. The owner settled the Total Expansion rule in #952 (every break from any source, and the same rule for heals). See [Total Expansion](FLOODING.md).
