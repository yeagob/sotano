# Friendship · Amistad (#798)

Special positive practice. Acquired once per run on conversion, never in ordinary loot. Persists on Continue. One shoulder companion only; the most powerful tier replaces the previous one. Physical straight-line distance equals speed times flight time. The echo fires once, not once per pellet, without recursively copying special effects. Quality 2.

Befriend an ordinary projection to gain a companion. It echoes each ordinary shot with one third of its speed, Force and straight-line distance.

## The companion in flight (#994)

The companion is a presence in the world, not a picture on the screen. It is drawn at its place as the practice's own icon facing the eye, with a soft halo of the practice's path glow behind it (`src/render/flying-companion.ts`); there is no scene light. It is not a body: it never blocks the player, a projection or a shot, and it is never hit.

- **Friendship's preferred spot.** In open space it flies towards the upper left: about 73% of the way from the centre to the left edge, and 60% of the way towards the top. Its world-space spring, drift and pacing remain active. The target follows look pitch, aspect and field of view, leaving a margin for the sprite. Its size is unchanged and its halo is half as bright. Teachers retains its original shoulder spots and glow.
- **When obstructed.** Friendship tries the left side, then above, then behind the shoulder or head in single-file passages. The normal follow still slides along walls and uses the player's recent trail. An obscured, stranded or displaced friend can re-enter from just beyond the left or top edge when the entry path is clear. If both edges are blocked it can ride hidden near the player. It fades away before crossing the central sightline; it does not jump from one visible point to another.
- **The echo leaves from it.** Each ordinary cast's echo starts at the companion's place and flies toward the point the player aims at, 10 blocks ahead of the eye (`fireCompanion`, `src/game/companion.ts`). Before the companion has a place the echo leaves beside the eye along the aim, as before. The cadence (one echo per ordinary cast), the scaling and the unlocks are unchanged.
- **One companion.** Teachers replaces Friendship and resumes the original shoulder flight with its own icon and halo.
