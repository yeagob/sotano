# The Tier 4 welcome (proposal)

Up: [Feel (not built)](README.md)

Status: proposal, waiting for the owner's choice (issue #1291). The three versions exist on the branch `feature/1291-tier4-celebration`; only the chosen one is integrated.

A Tier 4 practice (quality 4) is welcomed once, when the player first sees it at rest: within 12 blocks, in front of the player and with nothing between them. This covers chests, pedestals, a boss's practice and the surface. The world, the controls, the generation, the rarity and the practice itself do not change. The mark is kept in the run save, so Continue does not repeat it. Two practices are welcomed one after the other. Taking the practice ends the welcome.

| Version | What is seen | What is heard | Length |
|---|---|---|---|
| `breath` | Light is drawn into the practice, then let out as two rings and a rising column | An intake of air, then a deep bell on C with its fifth and ninth | 2.4 s |
| `roots` | Golden roots grow from the practice over the floor, two shoots climb round it and open | Seven plucked notes that speed up as the roots grow, over a low hum, then a C major chord | 3 s |
| `wonder` | The practice dips, leaps and turns; sparks fly and the player's two hands open towards it, with a slight lean of the camera | Two heartbeats, a rising glide and four quick bells | 2.2 s |

- **Touch**: the same gesture with fewer particles.
- **Reduced motion**: no camera lean, no leap and no turn; fewer particles.
- **Trying them**: `S.tierFour('breath' | 'roots' | 'wonder')` in the console.

## Event list (sound)

- The practice is seen for the first time: the version's cue, a stinger over the zone's music. No change of music.
- The practice is taken: today's approved pickup. The owner's sample «nebulosa» is a candidate for this moment, whole (6.1 s) or its last two seconds. No audio file is in the repository.

## Open to the owner

- Which version, if any.
- Whether Tier 4 pickups change their sound, and to which cut.
