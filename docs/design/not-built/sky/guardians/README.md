# The guardians of the sky

Up: [The realm of the sky](../README.md)

The guardians are the five deities of the first five floors of the sky tree. Each one is a small, soft body under a giant animal head, placed over its floor. Each guardian's floor is one giant boss fight with minions: the player must climb the floor, answer its puzzle and reach the deity. Every guardian has its own document. This README holds only what all five share, the order, and the assignment for the exact behaviour.

Built: the five deities run in the code, with their attacks, special attacks and defeat by positive hits; what the player meets is in [built/sky/guardians](../../../built/sky/guardians/README.md). The documents here keep the full specification (the targets the build follows), what is not built, and the open questions. The gaps still open after the build are in section 7.

Status: decided for the animals and their order, for levitation, for defeat by positive hits, for the rule that nothing dies, for the tower rule, for the rule that a teleport lands far from the player, and for no health damage in the sky, with capture and spirit (decided, owner, 2026-11-03, realm [law 3.10](../README.md#310-the-player-cannot-die-in-the-sky)). Decided (owner, 2026-11-05): every deity, the panda included, has special attacks; each fight has two or three phases; spirit is shown as a number out of 100; standing still and the other calm answers show the player that they are right; and each floor's way up stays closed until its deity is defeated. Provisional: the koala and the horse teleport, each deity changes its attitude when it is defeated, and the capture and spirit defaults. Proposal for the rest of the shared contract. Open for the points listed under open questions.

## 1. The shared contract

Status: decided for rules 1, 2, 3, 6, 10, 11, 12 and 13. Proposal for the rest.

1. **A small body under a giant head.** Each deity is a small, round, soft body, like a plush toy, that carries the giant head of its animal. The head is big and the body is small. The look is cute, not threatening. Exact proportions and any further parts are open. *(Decided: a small body with a giant animal head.)*
2. **Levitation.** Every deity levitates over its place, except the horse. The horse is the only deity that does not levitate: it walks on the ground and jumps ([HORSE](HORSE.md)). *(Decided.)*
3. **The arena is the floor.** The fight takes place on the whole sky floor. There is no separate arena room. *(Decided: one giant boss fight per floor.)*
4. **Each fight is a puzzle.** Each floor has a different puzzle, built from its platforming and from the hindrances in [abilities](../abilities/README.md). The puzzle is solved with the built world's verbs: jumping, building blocks, water, lava, cubes, and going straight up.
5. **Platforming first.** Each floor is strong platforming before it is a fight. The player must be able to reach the deity by climbing, with or without practices. Each floor's platforming is different from the others (see the table in section 2).
6. **Defeat by positive hits.** The player defeats a deity by landing many positive hits on it: each positive intention that touches it is one hit. Defeat is many positive hits and nothing else. The hit count is a target in each guardian document, and the visible sign of progress is a target or an open question. When the hit count is reached, the deity transforms, changes its attitude, or leaves; it does not die. It can also be turned to the player's side. *(Decided.)*
7. **The minions help.** Minions turned into allies can help the player on the floor. What allies do is proposal in [minions](../minions/README.md).
8. **Not every floor is a minion army.** One floor may be only challenging platforming with the player hitting the deity, with no minions. Which floor, if any, is open.
9. **Negative intentions do nothing.** Sky creatures are won only with positive intentions ([sky laws](../README.md#33-negative-intentions-do-not-work-on-sky-creatures)).
10. **Nothing dies.** No deity and no minion dies. At most it transforms, changes its attitude and behaviour, or leaves ([sky laws](../README.md#37-nothing-dies-in-the-sky)). *(Decided.)*
11. **The tower rule.** When the player builds a tower that brings them to a deity's height, the deity leaves its place, knocks the tower down and pushes the player off it, after a warning ([sky laws](../README.md#39-a-tower-that-reaches-a-deity-is-knocked-down)). The first guardian's version is in [PANDA](PANDA.md). *(Decided.)*
12. **Teleport lands far.** Some deities can teleport. A teleport always puts the deity far away from the player, never next to them. The koala and the horse teleport (provisional, section 5). Their documents mark where a teleport fits; the other three documents say that those deities do not teleport. *(Decided for the rule; provisional for which deity.)*
13. **The gate stays closed until the deity falls.** The way up from each floor is closed until that floor's deity is defeated, and the player cannot change floor until then ([sky laws 3.5](../README.md#35-the-way-up-opens-when-the-deity-is-won); [sky architecture, section 7.1](../../../../architecture/SKY.md)). Each guardian document says it in one line in B2. *(Decided, owner, 2026-11-03 and 2026-11-05.)*

## 2. The order of appearance

Status: decided.

The guardians appear in this order, one per sky floor. The order is the owner's: giant panda, koala, elephant, lion, horse.

| Order | Guardian | Sky floor | Platforming signature (proposal) | Document |
|---|---|---|---|---|
| 1 | Giant panda | Sky floor 1 | Slow vertical climb on columns of stacked blocks; the easiest floor | [PANDA](PANDA.md) |
| 2 | Koala | Sky floor 2 | Long jumps between branches that fade; cages to break out of | [KOALA](KOALA.md) |
| 3 | Elephant | Sky floor 3 | Water channels that carry the player; dams to build | [ELEPHANT](ELEPHANT.md) |
| 4 | Lion | Sky floor 4 | Wide gaps and ledges under a roar that freezes the player | [LION](LION.md) |
| 5 | Horse | Sky floor 5 | Runs and jumps across a ground-based floor of paddocks, against gusts of wind over fading platforms | [HORSE](HORSE.md) |

The order is also the rising difficulty of the sky. Each floor adds one new kind of puzzle, and no floor relies on the previous one's answer.

## 3. Assignment: behaviour specification

Status: proposal. The assignment is documentation: the design agent is not run from this folder.

The exact behaviour of every guardian and every minion is not decided here. It is assigned to a design agent. The agent writes it into each guardian's document, in the section named "Behaviour specification".

**Inputs to read (before writing anything):**

- This folder: this README and the five guardian documents.
- The sky laws: [the realm of the sky](../README.md).
- The abilities folder: [abilities](../abilities/README.md) and its eight documents.
- The minions contract: [minions](../minions/README.md).
- The projections and bosses that are built, for shape and feel: the built bestiary under `docs/design/built/` when that branch exists, and until then the existing [BESTIARY](../README.md). Read them for how a fight is paced and telegraphed, not for their content.
- The naming rules in [first draft](../../../built/projections/README.md), section 4 and section 5.

**Output to write:**

- For each guardian, in its own document, under "Behaviour specification":
  - the deity's states and the phases of its fight;
  - its attacks, each one a visible intention the player can answer with movement or with a positive shot;
  - the timing of each attack, as a telegraph window and a target length, marked as target;
  - the pattern of each minion's movement, from the animal;
  - the platforming layout rules of the floor: which cells, which heights, which routes;
  - the defeat by positive hits: how many positive hits it takes, what shows progress, and what the defeated deity does (it transforms, changes its attitude, or leaves).
- Where the document is open, leave the question open and list it. Do not decide an open question silently.

**Constraints:**

- No win through negative intentions, on any floor.
- Nothing in the sky is destroyed for good, except player-made blocks destroyed by a positive intention. No sky creature dies.
- Every hindrance is telegraphed before it takes effect.
- Every floor can be cleared with no practices.
- The player can always go straight up, and the floor leaves a route for it.
- No code, no model version names, English only.

**Done when:** each of the five guardian documents has a complete "Behaviour specification" section, every hindrance it uses links to its document in [abilities](../abilities/README.md), and the open questions of the document are still listed.

**Result:** written. Each guardian document now holds its specification; the terms all five share are in section 6.

## 4. Index

| Document | Contents | Status |
|---|---|---|
| [PANDA.md](PANDA.md) | Sky floor 1: the giant panda | Specified; built in part ([built](../../../built/sky/guardians/PANDA.md)) |
| [KOALA.md](KOALA.md) | Sky floor 2: the koala | Specified; built in part ([built](../../../built/sky/guardians/KOALA.md)) |
| [ELEPHANT.md](ELEPHANT.md) | Sky floor 3: the elephant | Specified; built in part ([built](../../../built/sky/guardians/ELEPHANT.md)) |
| [LION.md](LION.md) | Sky floor 4: the lion | Specified; built in part ([built](../../../built/sky/guardians/LION.md)) |
| [HORSE.md](HORSE.md) | Sky floor 5: the horse | Specified; built in part ([built](../../../built/sky/guardians/HORSE.md)) |

## 5. Open questions

1. **Which built stories are the sky floors.** Decided (owner, 2026-11-03): the sky is a separate realm above the crown, and the seven built stories stay as the climb ([LEVELS](../../../built/levels/README.md)). The sky floors are not built stories.
2. **What a defeated deity does.** Provisional (owner, 2026-11-03): each deity changes its attitude, as its guardian document proposes. Whether any deity transforms or leaves is open.
3. **Which deity teleports.** Provisional (owner, 2026-11-03): the koala and the horse teleport. The rule that a teleport always lands far from the player is decided.
4. **Which floor is platforming only.** Open: whether one floor has no minions, and which one.
5. **The minions' part.** Open: whether a minion's help changes the fight's stages (see [minions](../minions/README.md)).
6. **Phases of the fight.** Answered (owner, 2026-11-05): each deity has two or three phases. Provisional, to confirm: the panda has two, the koala, the elephant, the lion and the horse three. Which deities have two is for the owner to confirm.
7. **The hit count and its sign.** The number of positive hits per deity and the visible sign of progress are targets (section 6.5). The owner has to confirm them.
8. **Block nests.** The specifications give every floor nests of loose cubes that refill (section 6.3), so building never needs a negative intention. Does the owner want nests, or should blocks come only from breaking the original world?
9. **Broken cubes as player blocks.** A cube from a broken original block, once placed, counts as a player block in the specifications. Is that the owner's reading of the realm's law 3.2? Provisional (law 3.1, owner to confirm): a broken original sky block drops no cube, so this does not arise until the owner confirms otherwise.
10. **Winning by allies alone.** Allies add positive hits with no cap on four floors. Can a floor be won with no positive hit from the player's own hand?
11. **Harm.** Decided (owner, 2026-11-03): no health damage in the sky. Certain special attacks drain spirit, and a capture takes one practice (section 6.6, realm [law 3.10](../README.md#310-the-player-cannot-die-in-the-sky)). Each guardian document proposes its special attacks and drains (B3b); the owner accepts the drain amounts for now, to adjust later (2026-11-05). See [abilities](../abilities/README.md#4-open-questions).
12. **The telegraph ladder.** The warnings shorten from 1.4 s on the first floor to 0.9 s on the fifth (section 6.4). Confirm that the shortening is the sky's rising difficulty.
13. **Fight length (#357).** With the life of each deity (240, 480, 960, 1920, 3840 hits) and the hunt, the simulated player with the normal practices wins in about 1, 2, 5, 8 and 8 minutes; with the starting kit alone the later floors take 24 to 65 minutes (section 8.6). Is that the intended length?
14. **The hunt's names and look (#357).** The dives (Belly flop, Drop hold, Mud stamp, Swipe), the horse's trample and the allies' hold reuse existing marks, motes and cues; their names and art need the owner's ruling and the art gate.

## 6. Shared terms of the behaviour specifications

Status: proposal. Every number below is a target, not a fact of the code. The built values are given for comparison only.

### 6.1 The player the floors are measured against

Built values, from the built design ([player movement](../../../built/player/MOVEMENT.md), [shot stats](../../../built/intentions/STATS.md), [placing](../../../built/blocks/PLACING.md), [hands](../../../built/player/HANDS.md), [polarity](../../../built/intentions/POLARITY.md)):

- walk about 4.6 blocks a second; jump about 1.26 blocks high; a flat running jump crosses about 2.7 blocks (derived from the walk and the jump); coyote time 0.1 s;
- an intention flies straight for about 8 blocks (half a second at 16 blocks a second) before it falls; 2.7 intentions a second;
- the player places a block within about 5 blocks and carries two blocks by default, one in each hand;
- a good intention never breaks a block, and a bad one breaks original blocks as it always did. Falling does not hurt.

So, on every sky floor: a one-block step is a jump, a two-block step needs one placed block, a gap of two blocks is a jump, a gap of three is a jump only with a drop of one block or more, and a gap of four or more needs a bridge.

### 6.2 States every deity shares

Each deity has the same core cycle, with its own timings and its own animal states added in its document:

- **Idle**: the animal's own rest. No attack.
- **Watching**: the head turns to the player. Starts when the player comes within the deity's sight (its document gives the distance).
- **Attacking**: one attack, with its telegraph first (section 6.4).
- **Recovering**: the deity is open after an attack. The best moment for a positive hit.
- **Hurt**: a short flinch when a positive hit lands. It never cancels a telegraph already shown.
- **Rallying**: at each change of phase (section 6.5: at half the deity's target for a two-phase fight, at a third and two thirds for a three-phase fight), the deity holds for target 2 s, like the built phase hold of 2 s ([fight flow](../../../built/bosses/FIGHT-FLOW.md)), and its next phase begins with more attacks.

The cycle is Idle, Watching, Attacking, Recovering, then Watching again while the player is in sight, or Idle when they are not. Rallying interrupts the cycle once at each phase change.

**Levitation is decided.** Every deity levitates over its place, except the horse, which stands, walks and jumps on the ground. Each document gives the deity's height over its place as a target.

**Teleport.** The koala and the horse teleport (provisional). A teleporting deity vanishes from its place with a warning of target one telegraph length, and reappears far from the player, never within target 12 blocks of them. Their documents mark where a teleport fits.

**The tower rule.** A tower is a stack of target 3 or more player blocks that the player stands on. When a tower brings the player to within target 2 blocks of a deity's height, the deity warns, leaves its place, knocks the tower down and pushes the player off it, then returns. The floor's own vertical route never triggers it. Built: the tower's detection, the warning (2 s) and the knock with its push and its landing, run today by the outside watch for towers outside the tree ([OUTSIDE-WATCH](../../../built/sky/laws/OUTSIDE-WATCH.md)). Not built: the trigger at a deity's height inside a floor, and the deity's travel to the tower and back.

### 6.3 Original blocks, player blocks and where blocks come from

- **Regrowth.** An original block of a sky floor that breaks comes back after target 5 s. Target 1 s before it returns, its cell shimmers. A block never returns into a cell that holds the player, a minion or a player block; it waits until the cell is free.
- **Block nests.** Each floor has nests: hollows that hold target 3 loose cubes of the floor's material. A cube taken from a nest is replaced after target 6 s. Nests let a player with no practices build without ever using a negative intention.
- **Broken cubes.** Provisional (owner, 2026-11-03, to confirm): a broken original sky block drops no cube. The nests are where loose cubes come from.
- **Placed is the player's.** A cube the player places becomes a player block (the realm's [law 3.2](../README.md#32-blocks-the-player-makes-are-the-exception)). Hindrances never change a player block, and only a positive intention destroys one. A tower knocked down by a deity follows the tower rule (section 6.2); its blocks fall as loose cubes the player can gather again (provisional, owner, 2026-11-03).

### 6.4 Telegraphs

Every attack and every hindrance shows its telegraph first ([abilities](../abilities/README.md#1-the-shared-rules)). The built game's windups are 0.4 to 0.9 s ([attacks](../../../built/encounters/ATTACKS.md)). The sky is slower to read, and the telegraph shortens as the floors rise:

| Floor | Guardian | Telegraph target |
|---|---|---|
| 1 | Giant panda | 1.4 s |
| 2 | Koala | 1.2 s |
| 3 | Elephant | 1.1 s |
| 4 | Lion | 1.0 s |
| 5 | Horse | 0.9 s |

No sky telegraph is shorter than target 0.8 s.

### 6.5 Defeat by many positive hits

The player defeats a deity by landing many positive hits on it (decided). The specifications use only what the player sees:

- **A positive hit** is one positive intention that touches the deity's body or head while the deity is not in a guarded state (each document names its guards, if any).
- **Many hits.** Each deity takes a target number of positive hits, its hit count. When the count is reached, the deity is defeated: it transforms, changes its attitude, or leaves (provisional: it changes its attitude, section 5). It never dies. It can also be turned to the player's side.
- **Progress (target).** Each landed positive hit leaves a short gold mark of light on the plush body where it lands, and the marks gather until the body is covered. Each document adds the animal's own sign. The sign is a target until the owner confirms it.
- **Phases (stages).** Each deity's fight has two or three phases (decided, owner, 2026-11-05); its document says how many. A two-phase fight changes at half the target; a three-phase fight at a third and at two thirds, like the built three phases ([fight flow](../../../built/bosses/FIGHT-FLOW.md)). Provisional, to confirm: the panda has two phases and the other four have three. Phases only pace the attacks; they are not part of the defeat (section 5).
- **Allies help.** An ally that reaches the deity, or the place its document names, adds positive hits by itself on a timer. The player can win by hitting the deity, by making the minions help, or both.
- **For comparison**: a built floor 1 boss has 140 health, about 40 bad intentions at 3.5 each. In the built game good intentions convert a boss with the same damage, about 40 hits too: its bar runs from 0 to twice its health and starts in the middle ([polarity](../../../built/encounters/POLARITY.md#the-bar-owner-2026-11-26)). The sky's counts sit below that, because every positive hit must be climbed for.

### 6.6 What works, and harm

- **What works is a positive intention.** It lands positive hits on a deity, turns a minion toward an ally, and answers every attack and hindrance.
- **A negative intention that touches a sky creature goes out with a small puff and does nothing**: no positive hit, no harm, no change of side, no reaction. The puff is the feedback that teaches the rule.
- **No health damage (decided, owner, 2026-11-03).** No deity attack, hindrance or minion takes the player's health in the sky. Certain special attacks drain spirit, the outline of the hearts, and at zero spirit the player is teleported to a random underground floor. A deity can capture the player and take one practice (provisional: held for 3 s, released by themself). A deity's bolts, lobs and rings otherwise only push, slow or hold the player. The built boss touch of 8 is for comparison only.
- **Special attacks: spirit drains and capture (provisional, to confirm; every number a target).** Every deity, the giant panda included (owner, 2026-11-05), adds special attacks to its attack list, in its own document under "B3b. Special attacks", built from the animal's habits, each with a telegraph and a counter. Spirit is shown as a number out of 100, and each drain is a number on that scale (decided, owner, 2026-11-05); the owner accepts the proposed amounts for now, to adjust later. A special attack drains a set amount of spirit (`SPIRIT_MAX` 100; target 6 to 18 per drain, broadly rising floor by floor: panda 6 to 8, koala 8 to 18, elephant 12 to 16, lion 12 to 16, horse 14 to 18), captures the player for `CAPTURE_TIME` (3 s, one practice taken), or only moves, slows or holds. Its telegraph is the floor's length in section 6.4 for a move, slow or hold, 0.2 s longer for a drain and 0.5 s longer for a capture, never under 0.8 s. A player drains at most once per attack; two drains are at least 6 s apart; a capture comes at most once every 30 s; and no drain or capture begins its telegraph while the player is held in any way (captured, frozen, caged, hugged or ridden by the koala's joey), or within 1 s after. Hindrances and minions never drain spirit or capture (realm [law 3.10](../README.md#310-the-player-cannot-die-in-the-sky)).
- **Spirit refills when a deity falls (provisional: the owner's default, 2026-11-05; built, and kept provisional by the owner, 2026-11-06).** When a deity is defeated, the player's spirit refills to full, with the deity's change of attitude and before its way up opens.
- **Where the drain is called (built in W4-D).** A special attack calls `ctx.drain(n)` in its `act`, when the attack lands, never at its telegraph. The spirit gate (`SpiritLaw`, `src/sky/laws/spirit.ts`) is the one place that decides: at most once per attack run, at least 6 s from the last drain, never while the player is held, nor within 1 s after. `choose()` starts no drain attack where the gate would refuse it, so a telegraph never begins in a closed window. Every deity's special attacks now carry their drains ([SPIRIT](../../../built/sky/laws/SPIRIT.md)).
- **Calm feedback (design requirement, owner, 2026-11-05).** Every answer that asks the player to stand still, slow down or hold their gaze shows a visible cue that the player is doing it right, from the moment they start, not only by the drain that does not come. The horse's Herd panic and Calm, the panda's rest beat and Slow chew, and the lion's Stare-down each name their cue in their document (the cues are provisional, for the art pass). A player who breaks the calm sees the cue undo itself.

## 7. Gaps after the build

Status: not built. Reported by the five deity builds (2026-11-05); each one is also listed in the deity's built document.

**Shared by all five:**

- The art gates of all five deities are pending owner review; the greyscale, colour-blindness and fog captures are not taken ([sky art](../../../../art/sky/README.md)).
- The tower rule inside a floor is not wired (section 6.2).
- The boss bar does not show a deity's hits.

**By deity:**

| Deity | Not built |
|---|---|
| [Panda](PANDA.md) | No float to a tower, nor in Cradle; no tower trigger on the floor; no sounds |
| [Koala](KOALA.md) | The body does not float in for Hold fast, nor back to the Fork after a teleport; no telegraph poses; no sounds |
| [Elephant](ELEPHANT.md) | Positive shots into the dust circle, at the grey water or at the stone in flight do not answer; the tower sweep is not wired; the floor's channels are a stand-in; no sound |
| [Lion](LION.md) | The ledges do not settle when it is won; no rally minions; no wall stops the roar; no tower glide |
| [Horse](HORSE.md) | No leap to a tower; no sounds |

## 8. The hunt (#357)

Status: built as a target (owner request, 2026-11-26: the deities must move when shot, chase the player, act on them in ways they feel, be hard to reach, and lead many more minions). Every number is provisional until the owner plays it. The life of each deity (240, 480, 960, 1920, 3840 hits), its gift and the rule that the boss life factor of #315 does not apply to deities are the owner's and do not change here.

### 8.1 Hovering deities: the panda, the koala, the elephant, the lion

The shared hunt is data on each deity (`chase` in `DeityDef`, run by `src/sky/creatures/chase.ts`):

- **It follows the player across the floor.** It keeps a distance (`keep`, 8 to 10 blocks) and a height over the player's feet (`lift`, 3 to 4 blocks plus its hover), circling them slowly; it backs away at its dash speed when the player comes closer than `near` (4.5 to 5). It flies over the platforms, stays inside the floor's walls and under its ceiling, and never sinks into a block.
- **It moves when a hit counts.** It dodges `dodge` blocks to the side and 1.5 up (at most once every `cool` seconds), in any state but its naps, and its next attack comes within `counter` seconds.
- **It dives.** Every few seconds of free time it marks the ground where the player will be when the mark lands (their speed times the telegraph), with the floor's telegraph (1.4, 1.2, 1.1, 1.0 s), drops to 2.4 blocks over that spot while the mark shows, and the mark lands: each deity's dive affects the player in its own way (the panda pushes, the koala holds, the elephant slows the ground, the lion pulls). Then it rises back. The dive is the moment it comes within easy reach.
- **Its wind-up is warded.** While it telegraphs an attack, a positive hit counts (and answers the attack) only from a player within 5 blocks; from farther it puffs. To answer, the player must come close while it is still.
- **Won,** it stops hunting and settles back over its seat, where its gift appears once.

### 8.2 The horse

The horse walks; its own moves do the hunt (HORSE.md, B10): it sees the whole field, leaps onto the player's path and stamps on two hits in three, leaps away to 6 to 11 blocks on the third, shies to the side between leaps, and its leap home follows the player.

### 8.3 Allies hold the deity still

While the player has touched a deity in the last 4 s, every ally of the floor goes to it; an ally that reaches it holds it still for 2 s, then the deity is free and cannot be held again for 3 s ([minions, section 2.1](../minions/README.md#21-allies-go-for-the-deity-the-player-shoots-357)).

### 8.4 The herds

Ten times the first counts, effects three to four times stronger, fast filling, hunters and blockers ([minions, section 8](../minions/README.md#8-many-and-hard-to-ignore-357)).

### 8.5 The playtest

A simulated player (`tests/helpers/sky-duel.ts`) plays each floor with the real realm, the real Player physics and the real creatures: it walks to 4 to 7 blocks from the deity, strafes or stands for 1.5 to 3.5 s at a time, hops every 2 to 5 s, aims with a lead and a small error, shoots the nearest wild minion within 2.5 blocks first and the deity otherwise. Two kits: the starting kit (base stats) and the normal practices (fire rate 4.3, shot speed 1.3, range 1.8, move speed 1.2, jump 1.5, two air jumps, three strands per intention). `tests/sky-playtest.test.ts` checks the targets on short fights; `SKY_PLAYTEST=1` runs the full measurements.

Targets (chosen for #357):

| Measure | Target |
|---|---|
| The deity moves at least 1 block within 1.5 s of a counted hit | 80 % of hits or more (the horse 60 %) |
| The deity and its herd act on the player (a push, hold, slow, carry or drain begins) | 2 or more a minute |
| Share of time the player is held | 20 % or less |
| Sent underground | never in the short fights |
| Share of time the deity is within the starting kit's straight shot | 20 % to 90 % |
| Panda won with the normal practices | 30 s to 4 min |

The measurements of the latest run are in section 8.6.

### 8.6 Measurements (2026-11-26, seed 3, fights capped at 900 s)

Time is simulated seconds; a fight not won by the cap shows the time its hit rate projects, marked "proj.". "Acts" are the times a push, hold, slow, carry or drain begins on the player, per minute, from the deity and from its herd. "Moves" is the share of counted hits after which the deity moved at least 1 block within 1.5 s. "Reach" is the share of time the deity is within the kit's straight shot.

| Floor | Kit | Time to win | Deity hits / shots | Deity acts/min | Herd acts/min | Spirit drained | Sent down | Held | Moves | Reach | Ally holds |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 panda | starting | 293 s | 38 % | 3.9 | 2.9 | 20 | 0 | 0 % | 89 % | 50 % | 32 |
| 1 panda | practices | 55 s | 44 % | 1.1 | 1.1 | 0 | 0 | 0 % | 98 % | 89 % | 1 |
| 2 koala | starting | 829 s | 40 % | 4.1 | 0.2 | 32 | 0 | 7 % | 94 % | 40 % | 28 |
| 2 koala | practices | 123 s | 55 % | 2.4 | 0.5 | 8 | 0 | 4 % | 95 % | 91 % | 2 |
| 3 elephant | starting | 1442 s proj. | 40 % | 13.3 | 0 | 320 | 3 | 0 % | 98 % | 40 % | 3 |
| 3 elephant | practices | 303 s | 38 % | 6.9 | 0 | 82 | 0 | 0 % | 98 % | 96 % | 0 |
| 4 lion | starting | 2856 s proj. | 37 % | 12.1 | 0.2 | 0 | 0 | 8 % | 92 % | 41 % | 52 |
| 4 lion | practices | 457 s | 41 % | 6.4 | 0.1 | 0 | 0 | 4 % | 90 % | 94 % | 35 |
| 5 horse | starting | 3883 s proj. | 35 % | 2.7 | 0.9 | 0 | 0 | 0 % | 83 % | 75 % | 72 |
| 5 horse | practices | 481 s | 62 % | 1.6 | 0 | 0 | 0 | 0 % | 62 % | 99 % | 48 |

What the run shows: every deity moves after most hits (the horse least, because it reacts only between its attacks and leaps); every floor but the horse's against the practices (1.6 a minute) acts on the player at least twice a minute; the starting kit is out of straight-shot reach about 60 % of the time; the normal practices win every floor, the last ones in 5 to 8 minutes. The fight lengths follow the owner's life numbers (240 to 3840 hits): with the starting kit alone the later floors take 24 to 65 minutes, an open question for the owner (section 5). The elephant's drains sent a starting-kit player underground three times in fifteen minutes.

## 9. Gifts, freeze and water (#357)

Status: built in code, waits for the owner's acceptance (owner decisions, 2026-11-26).

**Gifts on defeat.** Each won deity leaves one practice on its seat, once:

| Deity | Gift | Quality | Design |
|---|---|---|---|
| Panda | Self-Distancing (damage by distance flown, times size) | 1 | [SELF-DISTANCING](../../practices/SELF-DISTANCING.md) |
| Koala | Guarding the Centre (a freezing sphere every 3 s) | 2 | [GUARDING-THE-CENTRE](../../practices/GUARDING-THE-CENTRE.md) |
| Elephant | Like Water (positive hits on blocks leave water for 3 s) | 3 | [LIKE-WATER](../../practices/LIKE-WATER.md) |
| Lion | Shield (invulnerable in the air; its only source) | 4 | [SHIELD](../../practices/SHIELD.md) |
| Horse | Triple Jump (the Leaves give it too) | 3 | built |

They replace Still Sitting, Co-Regulation, Long Memory, Assertive Roar and Open Field, which are removed. A double-jump practice, if built, is quality 4 ([movement abilities](../../player/MOVEMENT-ABILITIES.md)).

**One freeze family.** Every freeze lasts its own time: the koala's sphere 3 s, an ally's hold on its deity 2 s, the paralysis ring (the lion's roar, the lion minion's small roar and the koala's dive, which share the `paralysis` hindrance) its own `hold`. After a freeze on an entity ends, no freeze from any source takes on it for 3 s (`FREEZE_CADENCE`, `src/core/freeze.ts`). Frozen means still: no move, attack or change of state; what it had already started runs on. For the player a freeze is a hold (no walking or jumping; looking and shooting stay). Thought Stopping's freeze of a projection is in the family too.

**Water.** Every being in water moves at half speed (`WATER_PACE`, `src/sky/laws/water.ts`): the player in any water of the sky, and in the temporary water of Like Water underground; every minion and every deity, the lion and the horse included, in water in the sky. A deity in water also runs its hunt's timers at half pace (its dives last twice as long). Underground projections are not slowed by it yet.
