# The Tier 4 welcome

Up: [Feel](README.md)

A Tier 4 practice (quality 4) is welcomed once, when the player first sees it at rest: within 12 blocks, in front of the player and with nothing between them. This covers chests, pedestals, a boss's practice and the surface. The world, the controls, the generation, the rarity and the practice itself do not change. The mark is kept in the run save, so Continue does not repeat it. Two practices are welcomed one after the other. Taking the practice ends the welcome. Code: `src/game/tier-four.ts`.

## Which effect plays

The owner asked for all three effects, chosen by the practice's body (2026-12-27, issue #1291). The body is the practice's tag.

| Body | Effect | What is seen | What is heard | Length |
|---|---|---|---|---|
| Body, will | `roots` | Golden roots grow from the practice over the floor, two shoots climb round it and open | `sfx3.rareRoots`: seven plucked notes that speed up as the roots grow, over a low hum, then a C major chord | 3 s |
| Mind | `breath` | Light is drawn into the practice, then let out as two rings and a rising column | `sfx3.rareBreath`: an intake of air, then a deep bell on C with its fifth and ninth | 2.4 s |
| Emotion, miracles | `wonder` | The practice dips, leaps and turns; sparks fly and the player's two hands open towards it, with a slight lean of the camera | `sfx3.rareWonder`: two heartbeats, a rising glide and four quick bells | 2.2 s |

A practice of several bodies draws one of its own effects at random; one with no body draws from the three. The draw is presentation only (`src/core/fx.ts`) and never reads the run's seed.

- **Touch**: the same gesture with fewer particles.
- **Reduced motion**: no camera lean, no leap and no turn; fewer particles.

## Event list (sound)

- The practice is seen for the first time: the effect's cue, a stinger over the zone's music. No change of music.
- The practice is taken: `sfx2.rareItem`, the owner's choice «Cuenco» (#1290) together with the last two seconds of the owner's sample «nebulosa» (`src/audio/assets/practice-nebulosa.mp3`, chosen 2026-12-27). While it is not decoded, the approved practice pickup plays. Every other tier has its own pickup ([AUDIO.md](AUDIO.md)).
