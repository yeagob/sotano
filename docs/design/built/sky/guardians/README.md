# The guardians of the sky (built)

Up: [The sky (built)](../README.md) · the five deities as they run in the code now.

Pictures and a catalogue entry for each guardian are in the [bestiary](../../bestiary/README.md).

The five deities of the sky tree's first five floors are in the code: each one is spawned on its floor when the sky realm is built, wakes when the player reaches that floor, fights with its attacks and special attacks, and is won by positive hits. What each deity does is in its own document below; what they share is here. The full design, with the targets the build follows and the open questions, stays in [not-built guardians](../../../not-built/sky/guardians/README.md).

| Document | Deity | Floor | Alliance force to win | Phases |
|---|---|---|---|---|
| [PANDA.md](PANDA.md) | Giant panda | 1, the bamboo seat | 3600 | 2 |
| [KOALA.md](KOALA.md) | Koala | 2, the branches | 7200 | 3 |
| [ELEPHANT.md](ELEPHANT.md) | Elephant | 3, the channels | 14400 | 3 |
| [LION.md](LION.md) | Lion | 4, the plain | 28800 | 3 |
| [HORSE.md](HORSE.md) | Horse | 5, the meadow | 57600 | 3 |

How they answer the player's intentions, warn of each attack and look for the front is in [FIGHT.md](FIGHT.md).

## What every deity does

- **A plush body under a giant head.** Each deity is a small, round, soft body of cube parts under its animal's giant head, cute, not threatening. Every deity levitates over its seat with a slow bob, except the horse, which walks and leaps.
- **One deity at a time.** All five exist from the moment the player first rises into the sky; only the deity of the player's floor moves. A won deity stays won for the run, across every passage down and back.
- **The cycle.** Idle (or the animal's own rest), Watching once the player is in sight, Attacking (one attack, its telegraph first), Recovering (the best moment for a hit), then Watching again. A positive hit plays a short flinch that never cancels a telegraph already shown. At each change of phase the deity rallies for 2 s, and the next phase adds its attacks. An attack is not repeated back to back when another is available.
- **Telegraphs** use the animal's own parts (lids, ears, trunk, mane, hind legs) and last the floor's length: 1.4 s on the panda's floor, 1.2, 1.1, 1.0, and 0.9 s on the horse's, never under 0.8 s. A special attack that drains shows 0.2 s more, a capture 0.5 s more.
- **The front.** Before an attack, a deity tries to be in front of the player, in sight; if it cannot in a short time, it attacks from where it is ([FIGHT](FIGHT.md)).
- **Attacks never take health.** They push, slow or hold the player through the hindrances ([abilities](../abilities/README.md)); special attacks drain spirit or capture ([SPIRIT](../laws/SPIRIT.md)).
- **Positive hits.** A positive intention or stroke that touches the body or head, while the deity is not guarded, adds its actual effective force to the alliance; a gold mark stays where it landed, and the animal shows its own sign of progress. A negative touch stops at a shield in front of the body ([FIGHT](FIGHT.md)).
- **Won.** At its alliance target the deity is won to the player's side: it changes its attitude (provisional), its gift and the next route are unlocked, and it speaks its words (below) ([WAY-UP](../laws/WAY-UP.md)).
- **Teleport.** The koala and the horse teleport (provisional). The koala gives one telegraph of warning, then reappears at the place of its floor farthest from the player that is still within its sight, never within 12 blocks (the farthest of all only when no place lies in that band), so it keeps fighting after it lands. The horse vanishes into a paddock beyond its leap, at least 12 blocks from the player ([HORSE](HORSE.md)).
- **Allies help.** A minion turned ally that stands by its deity adds 15 alliance force on a timer, up to its floor's cap ([minions](../minions/README.md)); on the horse's floor allies bring calm instead of hits.

## Alliance force (#1357)

The numerical target is now force accumulated, not the number of contacts. An ordinary positive intention or warm stroke adds its effective force (15 is the reference, so 30 adds twice as much). Cold beam ticks, negative touches, and guarded contacts add nothing. Gentled horse doubles the received force once. A positive bomb or missile adds 300 per deity reached (the former 20 reference hits), independently of damage and radius. Allies add 15 each timed help; Koala and Lion retain total caps of 150 and 210. Minion conversion still counts contacts, not force.

The targets preserve the former difficulty for a player with force 15. Marks remain per contact, with the old capacity (target divided by 15); the progress ratio uses the precise accumulated force. Completed wins are restored against the new target without replaying rewards. Partial alliance had not been serialized and remains session-only.

## Words at its defeat (issue #359)

When a deity is won it speaks once, on the **Presence card** (the existing type of the [pop-ups skill](../../../../../.claude/skills/sotano-popups/SKILL.md)): its name and four short lines. The gift, route unlock and achievement are registered once at victory. The duplicate victory toast is omitted, and the encounter waits for any existing modal; genuine achievement notices wait until the dialogue and departure have finished. The avatar remains where it is. The guardian shimmers to a clear position in front of the current view, turns toward the player and the camera frames it beside the dialogue, with the minimap temporarily hidden. Gameplay is held for the card and the 0.65 s departure; the existing confirmation input dismisses it (reduced motion skips the departure animation). The ally reappears at a clear position near its original seat, rather than vanishing from the run or intersecting the terrain. The position checks the actual model envelope against live voxels, including player edits, and searches nearby surfaces/height before settling. If no frontal position is clear, the dialogue still opens without moving the player into danger. Restored wins settle without replaying the encounter, gifts or achievements. No save or generation version changes.

Each monologue says one ecological message in plain words, in the animal's voice. Air is the strongest theme, so two deities carry it, and the last and highest deity carries it alone:

| Deity | Message | Why this deity |
|---|---|---|
| Panda | The forests: a forest is a home for many lives; leave them standing. | Its bamboo forest, the first hall. |
| Koala | The air the trees make: leaves and the sea make our air; protect the old trees. | It clings to the tree; the smoke of burning forests. |
| Elephant | Water: the same water goes round for every living thing; do not waste or poison it. | The Basin, its long drink, the channels. |
| Lion | The soil: good soil takes centuries to make and feeds everyone. | The plain of rock and dust. |
| Horse | The air we all share: there is no other sky; keep the air clean. | The wind of the meadow, the last floor before the Sun. |

The lines are message keys `sky.<animal>.words.1` to `.4` in `src/i18n/locales/sky/<animal>.{en,es}.ts`; the list of keys per deity is `src/sky/creatures/deities/words.ts`, and each deity's `won.words` points at it. The assignment of messages to deities and every line are provisional until the owner reviews them. Test: `tests/sky-words.test.ts`.

## Gaps every deity shares

- **The art gates of all five deities are pending owner review**: each model is drawn and has its gallery section (`?gallery=sky-panda` and the others), but the owner has not signed any of them off ([sky art](../../../../art/sky/README.md)).
- **The greyscale, colour-blindness and fog captures are not taken** for any deity.
- **The tower rule inside a floor** is not wired: a tower that reaches a deity's height does not start the knock, and no deity's body travels to a tower ([OUTSIDE-WATCH](../laws/OUTSIDE-WATCH.md)).
- **The boss bar** shows alliance force in both languages; the gold marks and the animal’s own sign show the same progress.
- **Sounds.** Each deity's telegraph sounds are named, but only the lion's play (placeholders made of the game's existing cues); the others are silent.
- **Seen in play:** the fights run headless in their tests; none of the five has been played through by the owner.

Code: the machine in `src/sky/creatures/deity.ts`, one file per deity in `src/sky/creatures/deities/`, spawned by `src/sky/sky-realm.ts`; architecture in [SKY.md](../../../../architecture/SKY.md) section 5.3.
