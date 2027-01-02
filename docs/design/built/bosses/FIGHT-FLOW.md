[Bosses](README.md) · [Arenas](ARENAS.md)

# Boss fight flow

Built. How every boss fight runs, from the sealed door to the way down. The code lives in `src/game/game.ts` (boss room, omen, defeat), `src/enemies/moves.ts` (moves) and `src/enemies/behaviours.ts` (phases).

## 1. The room seals

A boss room is one room of its floor. Entering the arena itself shuts its doors at once, with the same slam as any fight (see [Seal and omens](../encounters/SEAL-AND-OMENS.md)). Digging above the arena or alongside its walls does not start the fight. The floor's boss is not yet there.

**The room is large.** On floor 0 and every floor below it, a boss always fights in a large room: a template two cells wide (28 by 7 blocks), so the fight has space to move and dodge. The boss is drawn before its floor is carved, and the room follows from it: `crown-hall` on floors 1 to 4, `abyss` (the great pit) on floor 5 and `caldera-hall` on floors 6 to 9. A boss may fight in a small, one-cell room only when its own definition says so (`EnemyDef.smallRoom`) and its design document says why; no boss does today, so the one-cell boss templates (`arena`, `pit`, `caldera`) are not chosen. The rule is `bossRoomIsLarge` in `src/world/floor.ts`, tested in `tests/boss-rooms-large.test.ts` (issue #131). How the space is found is in [Rooms bigger than their cell](../levels/rooms/MULTI-CELL.md).

## 2. The boss rises

The boss wakes 1.2 seconds after the player enters. An omen opens on a seeded floor cell of the room, away from the player (in the Shadow's room, on the open floor tile farthest from the player, at least 25 blocks away from either door: see [Arenas](ARENAS.md#the-shadows-room-built)): the cold motes gather, the crack opens, and the boss breaches out of it. The omen holds at its crack while the player stands within 3.5 blocks, as any projection's does. The boss then looks at the player and begins.

The entrance omen lasts 1.5 seconds in total. The design asked for 2.5 seconds (see open questions).

## 3. Health

A boss's life is set when it spawns, from its floor and the run's seed: the floor's curve (140 on floor 1, 179 on floor 2, 229 on floor 3, 293 on floor 4, 374 on floor 5, 478 on floor 6, 612 on floor 7, 782 on floor 8 and 1000 on floor 9, about ×1.28 a floor; the Shadow is exempt, its life is yours, see [The Shadow](SHADOW.md)) times 1.3, times a factor between 0.7 and 1.5 that the seed fixes for that boss. The same seed always gives the same life; two bosses of one floor usually differ. The Shadow is exempt: its life is your own health as it materialises, point for point ([SHADOW](SHADOW.md)). The range each floor can give:

| Floor | Life |
|---|---|
| 1 | 127 to 273 |
| 2 | 163 to 349 |
| 3 | 208 to 447 |
| 4 | 267 to 571 |
| 5 | 340 to 729 |
| 6 | 435 to 932 |
| 7 | 557 to 1193 |
| 8 | 712 to 1525 |
| 9 | 910 to 1950 (no boss today: floor 9's keystone is the Shadow, exempt) |

The HUD shows the boss's bar with its name, only while the player is alive in the boss room and the boss is alive. It is hidden from the frame the player dies (under the death screen too), and it is hidden when a reset makes the new world, until a fight resumes there. A hostile boss runs on the same bar as every projection ([polarity](../encounters/POLARITY.md#the-bar-owner-2026-11-26)): it runs from 0 to twice the life it spawned with and starts in the middle; a centre mark shows the start, harm empties the cold part toward 0 and love fills the captive part past the middle toward the top. Every boss but the Shadow may rise in a colour tier that multiplies this life ([colour tiers](../projections/TIERS.md)).

A boss's touch deals 8, the same as a full heart. Its shots and ground attacks are in [Attacks](../encounters/ATTACKS.md).

## 4. Phases

A boss has three phases. The phase changes when what is left of its fight falls to two thirds and to one third: the distance from its bar to the nearer end, so harm and love both move it through its phases (the Shadow reads its own health, harm only: see [The Shadow](SHADOW.md)).

When a phase changes:

1. The boss stops and holds for 2 seconds.
2. Its arena effect for that phase runs (see [Arenas](ARENAS.md)). The phase's first arena runs when phase 2 starts, the second when phase 3 starts. Phase 1 has none.
3. A toast names the change in plain words, in the player's language.
4. A cue plays, and the new moves start.

Each phase is a moveset: a gait, a pace, and a set of moves.

## 5. Moves

Between moves a boss keeps walking its gait: stalking the player, keeping its distance, hovering over them, or standing still. Each phase sets its own pace: a move begins after a short rest of walking, and the rests are shorter in each later phase.

Every move has three beats:

- **Windup** (0.4 to 0.9 s). The boss stops, its tells brighten, and the attack's reach is drawn on the floor in cold marks. Some moves walk during the windup and say so. Moves that land on the player's position are aimed at where the player is going, not where they are.
- **Act**. The attack happens.
- **Recovery** (up to about a second). The boss stands open. This is the moment to hit it.

The next move is chosen by a seed from the boss's id and its move count, so a fight is the same in the same seed. A move is never repeated back to back when another is available. Some moves are **combos**: two or three moves chained with short gaps, counted as one move in the rotation, with the recovery after the last.

Moves that cross the room (charges, tides, bars, volleys) are the boss's reach. Stones and rubble a boss sheds do not hurt it until the player kicks or throws them.

The bosses of floors 6 to 9 that use the older emitter behaviours keep their distance from the player the same way: they walk in until they are about four or five blocks away, then circle the player at that distance instead of standing still.

### Evasion

A boss never stands in the player's line of fire for long (issue #314). Every boss has one **manoeuvre**, chosen to fit it, that takes it off the line from the player through it:

- **Dash**: it rushes sideways (a roll, a surge, a step aside), straight or slanting toward or away from the player.
- **Hop**: a heavy jump sideways that lands with a thud. The landing shakes the screen a little and does not hurt.
- **Blink**: it is gone for a moment and cannot be hit, then comes back somewhere around the player, four to seven blocks away, on safe floor. Where it will come back is marked on the floor in the pale, harmless ring as soon as it starts. If there is nowhere safe to come back, it dashes instead.
- **Orbit**: it slides around the player, keeping its distance (the Shadow on your side only; hostile, it dodges as a player does).

**When it dodges.** A boss that is hit while it stands still (moving slower than one block a second) dodges. It finishes any move it has started first: a windup or an attack is never cut short, and the first 0.4 seconds of a recovery stay open to hits. After a dodge it waits about two to three seconds (each boss's cooldown) before a hit can make it dodge again, so it stays hittable. Where it goes is the spot, inside the room, that leaves the line from the player by the most, with a seeded nudge so it does not always pick the same side.

**The tell.** Before it goes it stops for 0.25 to 0.4 seconds and its tells flare, as in a windup but without the growl: the sound is a short whoosh (`leap`) for a dash, hop or orbit, and a hiss (`hide`) as a blink goes and comes back. Pale dust trails a dash.

**The answer.** After a dodge its next move or shot comes within a quarter of a second, so a dodge is followed by an attack. The Shadow is the exception: it does not answer.

**Never idle.** A boss that has done nothing for three seconds (no move under way, no shot, not walking) repositions with its manoeuvre on its own, so no state is a dead end. The Shadow is the exception: it never repositions on its own, so a player who stands still is never chased by its manoeuvre. It still fights on its own, choosing from the moment: it fires as often as the player's fire rate allows, with no pause between shots, while it moves, and it drops the player's own bombs (see [The Shadow](SHADOW.md#the-fight)).

The code is `src/enemies/evade.ts` (`evasive`), wrapped around each boss's phases in its own file. The tests are in `tests/boss-evasion.test.ts`: every boss, in every phase, leaves the line of fire when shot standing still, is never a sitting duck under steady fire for more than a few seconds, and always has a next action.

## 6. Breaking blocks

Each boss has a breaking strength (its `breaks` field) and breaks soft blocks as it moves and charges, so a fight pushes through a room. Rubble a boss breaks loose is harmless to it.

## 7. Defeat

A boss is defeated when:

- its bar reaches zero (the usual case), or
- its bar reaches twice its life under positive intentions and it turns to the player's side (see [polarity](../encounters/POLARITY.md)): the same damage as destroying it, or
- it is the Shadow and the player stands still beside it for three seconds (see [The Shadow](SHADOW.md)).

Any of these runs the same defeat (`bossDown`):

1. The boss room is marked cleared and its doors open.
2. The boss's practice appears on its pedestal, with light and a chime (once per run: a boss beaten again in the same run pays nothing more, section 7.1).
3. A toast says the boss is down, and the screen gives a short shake.
4. The way down is cracked open after 1.5 seconds: the hole's top blocks crack in stages, then it opens.

No boss drops a pickup or a part. The practice on the pedestal is drawn by the floor's seed from the pedestal pool, except the Threshold Guardian on floor 5: its first conversion gives Lucid Dream, and destruction gives a different tier-3 or tier-4 practice. The choice is applied at resolution, not world generation.

### 7.1 Allied bosses across runs (built, issue #537)

On Tree floors 1 through 4, a boss persuaded (its bar full, see [polarity](../encounters/POLARITY.md)) stays on the player's side in every later run. The save record keeps each boss's disposition by its id (`bosses` in [SAVE](../progression/SAVE.md) §1), independently of the run:

The fixed Threshold Guardian on floor 5 is always summoned hostile in a new run, even if an old profile records it allied. Its friendship and reward remain in that run's snapshot; floor-five room friendship is not inherited either. Earlier run rewards and existing held practices remain untouched by the change.

On the random floors a boss can still turn during combat. Its allegiance lasts for that visit. Leaving the room restores its hostile disposition, and a return fight cannot pay a second boss reward. This is for the boss only: the floor's other allies stay friendly and follow you (#1448).

- **Met friendly.** When the player next enters its room on its floor, in any run and after any reload, the boss is not summoned. It stands in its room at half its health on the player's side. The room does not seal and no fight music starts. The room counts as defeated, so its way down opens as after a fight (on floors 1 to 8 the toll still applies). Nothing is rewarded: no `bossOvercome`, no practice on the pedestal, no toast. As any ally, it does not leave its floor.
- **Turned hostile.** A negative intention that brings it to zero turns it hostile again, as for any ally ([polarity](../encounters/POLARITY.md)). The save records it hostile at once. Its room closes its doors and the boss is a fight again, until it is beaten. If the player leaves without beating it, or the tab is closed, the next visit (new run or after a reload) summons it hostile.
- **Beaten in combat.** A hostile boss beaten in combat pays the floor's reward once per run: `bossOvercome`, the practice on its pedestal and, for the Shadow, the staircase. A boss persuaded, turned back and persuaded again within one run pays once. A boss beaten is hostile in the save.
- **Persuaded again.** A boss persuaded again becomes an ally in the save again.
- **A run restored from a save.** A run save is written only at a calm moment. When Continue restores a run in which the boss is on the player's side, but the save records it hostile (the player turned it after that save), the boss comes back hostile, its fight waiting in its room.
- **Each boss on its own.** Persuading one boss does not change another. The reward flag of each boss room (`rewarded`) is saved with the run (RUN-SAVE §17); a save without it reads as defeated.

Tests: `tests/boss-alliances.test.ts` and `tests/boss-alliances-game.test.ts`.

On floors 1 to 8 the way down asks a toll first (section 8). Floor 9 has none.

## 8. The toll

The way down is paid for on floors 1 to 8. The player is asked to give:

- floors 1 to 4: floor plus one of hands, keys, bombs or hearts (for example, two on floor 1 and five on floor 4). A heart given this way hurts the player.
- floors 5 to 8: floor minus four practices from the inventory (one on floor 5, four on floor 8).

Until the toll is paid the hole does not open. Floor 9 has no toll.

## 9. Phase texts

Each phase has a toast, written in both languages. The toasts say what the boss does now, for example "It walls the room in and rams through its own walls". They are the only description of a phase the player gets in play.

## Why the moves are like this

The owner's verdict on the first bosses was that they felt weak: few and poor attacks, low reach, and no real risk. The rules above answer it. A boss is never idle, every blow is telegraphed for its whole windup, attacks reach across the room, and each phase is a new set of moves, with combos chained in a different order each fight. The owner's later rule (issue #314) added evasion: a boss shot while it stands still must leave the line of fire, and no boss state may freeze with nothing to do. Floors 6 to 9 still use the older behaviours for some moves; their documents say where.

## Open questions

- **Entrance omen (not built).** The design asks for a 2.5-second omen where the whole arena's motes converge and the floor cracks along the boss's outline. The build uses the standard 1.5-second omen and no outline crack.
- **Convertible bosses.** Any boss can be converted through the bar: the bar fills, the boss stays alive at half health on the player's side, and the room is counted defeated. Decided by issue #537: a converted boss remembers the player on Tree floors in later runs (section 7.1). Whether it ends as a release is still open (see the release item below).
- **The Shadow as an ally (not verified in play).** Its allied fight, and its stillness ending on the player's side, are not checked in a played run. The stillness ending is not a persuasion and does not save an alliance.
- **Floors 6 to 9.** Their bosses still use the older single-behaviour phases for some moves. The gap between each boss's built phases and its design is in its document.
- **Release (not built).** A defeated boss dissolves. The design says its blocks become architecture (a stair, a bridge, a light, a door); that is not built: see [Voxel bodies](../../not-built/bosses/VOXEL-BODIES.md).
