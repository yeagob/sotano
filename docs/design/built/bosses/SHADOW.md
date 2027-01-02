[Bosses](README.md) · [Fight flow](FIGHT-FLOW.md)

# The Shadow

Built, in part. Floor 9, the keystone of the frozen bottom. Code: `src/content/bosses/shadow.ts`, the clone `src/clone/` (`clone.ts` its body and what it carries, `brain.ts` its choices, `api.ts` the practices' host, `input.ts` its controls), the ally's mirror `src/content/bosses/mirror.ts`, its summons `src/content/bosses/summons.ts`.

The Shadow is the player's own silhouette in the room's negative: the same height, the same hands, a jumper. It is a true clone of the player (issue #1480, after the Mirror of issue #339): it runs the player's own body, statistics, practices, weapons and hands, and fights like another player of the same strength. It calls the friends the player made in the run, turned against them (issue #372). It has a second ending that is not a fight: the player stands still beside it.

- **Pattern:** everything you do not want to see in yourself. To be seen, and to come home.
- **Path:** all paths.
- **Health:** the player's health as it materialises, point for point (see [Health](#health)). It is exempt from the boss health curve and the seeded life factor of the other bosses (#315), and it never takes a colour tier (#338).

## Health

The owner's rule: "a clone of ours, like a multiplayer fight against someone exactly as strong as you" (owner, 2027-01). As the Shadow materialises, a moment after the player enters, it takes the player's health in points (every heart and every layer over them): 24 points for three hearts. Nothing is converted: the same hit takes the same from both. `LIFE_SCALE` (`mirror.ts`, 1) is the one constant that changes it. It was 2 while the Shadow had no invulnerability and little evasion (owner playtest, 2026-11); with the player's own defences, equal health gives a duel of about half a minute to a minute with three hearts.

**Invulnerability.** After a hit it cannot be hurt again for the player's own time (the `invuln` statistic, 1 second at the base), as the player. This counts for harm and for love. A beam stroke that lands keeps burning until it ends. Its dash and its air shield (when the practices give them) protect it as they protect the player, and the practices that answer, reduce or avoid a hit act for it.

No practice changes its life when it appears (Systemic Constellation, which weakens every other projection, does not touch it). Its life is not the floor's curve (`bossHp`).

## The fight

**What it copies.** The first moment it acts, it takes a snapshot: every practice with its stacks and memory, every other modifier of the player's statistics, the blocks in the hands and the bombs. What the player gains later in the room changes nothing. From then on it has its own inventory, its own statistics sheet and its own event bus, so a practice's code runs for it exactly as it runs for the player, synergies included. `tests/shadow-clone.test.ts` compares its statistics and its weapon with the player's for every practice of the catalogue.

**What it can do.** Everything goes through the same code as the player:

- **Body.** Walk, run, jump, jump again in the air, crouch and dash, each only if the player can, with the player's speeds, heights and cooldowns. Its dash strikes what it crosses.
- **Shots.** The player's intentions: speed, fall, range, size, strands, homing, bounces and companions, at the player's fire rate. They are always cold and drawn in the attack red of every hurting shot (DECISIONS §7.2).
- **Weapons.** The blade, the beam and the great cut are the player's, with the same reach, charge and damage. The beam's first touch counts three times, because the player's own invulnerability stops the ticks that follow.
- **Bombs and missiles.** The player's bombs, with the player's fuse, radius and damage. With Dr. Launcher it launches them as missiles.
- **Cubes.** It picks loose cubes up while its hands have room, throws them (the player's speed, arc and push) and kicks them, lit bombs included. Badly hurt, it may set one down as cover.
- **Objects.** It takes red hearts (a heart heals it), bombs and keys from the floor of the room. When it falls, it drops the bombs and keys it took and did not spend.

**How it thinks** (`brain.ts`). It perceives the player with the reaction time of a person (0.16 s), turns at a limited speed and aims with a small drifting error, leading the target and lifting the shot for its fall. Every few tenths of a second it weighs what to do: fight at the distance its weapon wants, look for the player, go for a heart when it is hurt, for bombs, keys or cubes near it, leave the reach of a bomb, or kick the bomb back. It chooses its steps among sixteen directions, avoiding walls, drops, fire, lava and bombs, and hops over blocks.

**How it dodges.** It judges each shot, missile or flying cube that would pass close once, and answers about six in ten: it steps aside, jumps a low one, ducks a high one or dashes. It dashes too to close or open the distance and to leave a blast.

**Its first breath.** The first attack comes 1.5 seconds into the fight.

**If it falls out of the room** (a bomb can open the floor), it returns to the nearest free tile in under a second, at least four blocks from the player.

Its choices are seeded (`rng.fork('clone', …)`): the same run and the same moves give the same fight.

**Not copied.** The grapple hook, potions, the change of polarity, and what has no meaning in a duel: stopped time, teleports, checkpoints, map, loot and the repair of blocks.

**The other ending.** Once its health falls to a third, a toast says how its other ending is reached ("It stops fighting: stand still beside it for three seconds"). From then on, whenever the player stands still (under 0.2 blocks a second), it stops attacking and walks slowly (under a block a second) to two blocks from the player. If the player stays within 2.5 blocks of it, still, for three seconds in a row, it is defeated. Moving again resets the count, and it fights again. The stillness ending counts as turning it to your side: the achievement "Coming Home" (`boss.shadow.converted`).

Its touch does not hurt, as the player's does not.

**Friendly fire.** Its bolts and its strokes are intentions, cold, and they meet the player's allies as they meet the player: a bolt stops on the first ally in its way, and a bolt or a stroke that reaches an ally turns it hostile at once and harms it (its bar goes back to the middle and drains by the hit). Its cubes and its bombs harm an ally as any harm does, turning it only if they would bring it to zero. The rule is the game's, not the Shadow's alone: [Friendly fire](../encounters/POLARITY.md#friendly-fire-issue-372).

## Its summons

The owner's rule (issue #372): the fight is against your own friends. The Shadow calls beings of exactly the kinds the player made allies in this run, as the run's ally tally counts them (the same count the final ascent reads, [Illumination](../levels/totality/ILLUMINATION.md)).

- **Which.** Every projection the player turned, and every ally the Mender brought back, one entry per friend: two Doubts befriended are two Doubts to call. It calls them in turn, in the order they were befriended (the projections first, then the mended), so every kind comes before any comes again. It takes the list once, when its fight starts, as it takes the practices: a friend made during the fight does not join it.
- **Who never comes.** Deities (the sky's guardians are not beings of the dungeon), bosses (one to a floor, with its floor's life and room) and creatures (they are not patterns, and the dungeon has no omen to call one through). A kind the tally holds that is not a projection is left out.
- **What comes.** Each summon is that projection itself: the same definition and behaviour, hostile, with its own spawn's roll (its colour tier, the rooted chance, its parts), never the tier the player's ally had. It is announced by an omen, as every spawn is, on a floor cell 1.5 to 4 blocks from the Shadow and never within 3.5 blocks of the player.
- **When.** The first 4 seconds into the fight (after its first breath), then one every 7 to 10 seconds, the gap seeded by the Shadow, never random. It does not call while it yields to the stillness ending.
- **How many.** At most three of its summons at once, alive and hostile or still in their omen. A summon the player turns again no longer counts; at the cap the call waits for the next turn.
- **No friends.** A player who made no friend in the run meets no summons: the fight is the mirror alone, as before.
- **After it.** Its summons outlive it: they stay, hostile, until they are released or turned. The room opens with its defeat as before.

## The mirror

The Shadow **on the player's side** (converted, or met as a friend) does not fight as a clone: it keeps the simpler mirror below, and so do the tests that use a stand-in for the game. If it turns hostile again, it makes a new clone.

**The snapshot.** The first moment the Shadow acts, it looks at the practices and the bombs the player holds and keeps them for the whole fight. A practice or a bomb picked up later, in the same room, changes nothing. Each practice is **copied** (the same effect with the same numbers, on its shot, its bombs or its body), **adapted** (translated to a verb a boss has) or **skipped** (it has no meaning in a fight). Synergies and states of being count only between the practices it mirrors: a skipped practice adds to no state. Each held copy adds its own stats, as in the inventory (a second Triple Jump adds one more air jump). There is no cap beyond the player's own power: equality is the point. Harmful practices are copied too: the mirror carries the player's burdens.

| Player's stat or practice | The Shadow |
|---|---|
| Damage | A full strand deals the player's damage times 8/7 (the base 3.5 gives 4 points) |
| Fire rate | The interval between two of its shots is the player's |
| Shot speed | Bolt speed: 9 blocks a second times the player's shot speed (slower than the player's own, to be read) |
| Range | Its shots reach 12 blocks times the player's range and shot speed |
| Size | Bolt radius: 0.12 blocks times the player's size, drawn to match |
| Move speed, running | Its top speed times the player's; Fartlek times 1.45 more |
| Jump, air jumps | Its jump rises 1.25 blocks times the player's jump; the player's air jumps |
| Dash | Irimi: it dashes 4.5 blocks in 0.25 s, ready again after 1.2 s |
| Missile | Dr. Launcher: it may lob a bomb as a missile |
| Bomb radius, bomb damage | Its bombs are the player's: the same radius and block damage |

**Its weapon.** A weapon practice gives it that weapon, cold and always telegraphed in the attack ramp:

- **Blade** (Cut Ties with Toxic Relationships): it keeps the shot, and when the player is within its reach (2.5 blocks times the player's size, at most 3.5) it strokes a line toward them: 0.4 s of warning, three strands' damage as the player's blade, at the player's blade interval.
- **Beam** (Remember Breathing): it replaces the shot. A line 12 blocks long toward the player, charged as the player's beam (2.7 ÷ fire rate seconds), never under 0.8 s, live for one second; three strands' damage; then it may charge again.
- **Great cut** (both, the synergy One Clear Cut): it replaces the shot. A ring grows from its feet to about six blocks, low enough to jump, after 1.4 s of warning; four strands' damage, as the player's; then it may cut again.

**The fallback.** A player with no practices meets the base mirror: single strands of 4 points at the player's base fire interval (2.7 shots a second), 9 blocks a second, on the move; its own speed, a jump of 1.25 blocks, its orbit, and as many bombs as the player carries. 

**Skipped, the documented list.** These have no meaning in a fight, or would act on the player rather than through the Shadow: meals and potions (the nourish practices that grow when you eat or drink), crafting and the recipe book, miracles that are neither a shot nor a movement (stopped time, walking through walls, turning lava), luck, keys and rewards (of rooms, chests and blasts) and pulling pickups, heart containers, invulnerability and answers to contact or blasts (the hearts are already in the player's health at entry, which is its life), healing and the checkpoint, blocks and mining, carrying, kicking and throwing, fire and lava underfoot, shots through blocks, crouching, shot behaviours a bolt cannot carry (bounces off blocks, intentions in flight), effects on other projections, and effects that would take the player's body out of their control.

### Every practice

| Practice | Id | Mirror | Reason |
|---|---|---|---|
| Radical Acceptance | `acceptance` | skipped | Defence: blast immunity; its heart is in your health |
| Affirmation | `affirmation` | skipped | World: places blocks |
| Aha Moment | `ahamoment` | skipped | Foes: arcs between projections; its only foe is you |
| Apprenticeship | `apprenticeship` | skipped | Crafting: brews and meals |
| Art Therapy | `arttherapy` | skipped | World: placing blocks heals |
| Child's Pose | `balasana` | skipped | Body: its body does not change height |
| Little Dance | `bilateral` | copied | Fire rate ×1.5; the hand that casts has no meaning for its bolts |
| Bolt from the Blue | `boltfromtheblue` | adapted | Its bomb blasts hurt 6 more points (your arc, before converting) |
| Book of Secrets | `bookofsecrets` | skipped | Crafting: the recipe book |
| Bounce Back | `bounceback` | skipped | Shot: its bolts end on blocks |
| Boundaries | `boundaries` | adapted | Its shots and strokes deal nothing; its body and bombs remain. Not in the catalogue today; classified so it is ready if it returns |
| Box Breathing | `boxbreathing` | skipped | Defence: its heart is in your health |
| Breaking Bread | `breakingbread` | skipped | Meals |
| Symbolic Act | `catharsis` | skipped | World: thrown blocks |
| Chunking | `chunking` | adapted | Its split becomes two more strands at 50% |
| Systemic Constellation | `constellation` | skipped | Foes: weakens projections as they appear; never the Shadow's life |
| Controlled Burn | `controlledburn` | adapted | Its bomb blasts hurt 4 more points (your burn) |
| Deep Focus | `deepfocus` | copied | Damage ×0.8, a burden it carries too (mining has no target) |
| Dialectic | `dialectic` | adapted | Its split becomes two more strands at 50% |
| Discharge | `discharge` | adapted | Landing from a long jump sends a ring of 3 blocks, 4 points (converted) |
| Distillation | `distillation` | skipped | Potions |
| Double Jump | `double-jump` | copied | One more air jump |
| Dowsing | `dowsing` | skipped | World: curves toward blocks |
| Dr. Launcher | `drlauncher` | copied | It lobs its bombs as missiles |
| Dual Process | `dualprocess` | copied | One more strand at 60% |
| Exposure | `exposure` | skipped | World: wears blocks down |
| Eye Contact | `eyecontact` | adapted | It aims where you will be |
| Fartlek | `fartlek` | copied | Its top speed ×1.45 |
| Firewalking | `firewalking` | skipped | World: fire underfoot |
| Flow | `flow` | copied | Move speed +30%, fire rate +0.5 |
| Forgiveness | `forgiveness` | skipped | Defence: answers contact; its heart is in your health |
| Take Responsibility | `furoshiki` | skipped | World: carrying |
| Give Thanks for Your Food | `grace` | skipped | Meals |
| Write About What You’re Going Through | `gratitude` | skipped | Room revisit |
| Grounding | `grounding` | skipped | World: kicks and reach |
| Habit Stacking | `habitstack` | skipped | World: blocks |
| Eat Without Filling Up | `harahachibu` | skipped | Meals |
| Stay Hydrated | `herbalism` | skipped | Potions |
| Keep Memories | `instant-camera` | skipped | Loot: photos for the Roots' wall; the Shadow keeps none |
| Irimi | `irimi` | copied | Your dash: 4.5 blocks, 1.2 s cooldown; its dodge becomes the dash too |
| Journey | `journey` | skipped | World: travel on dry desert sand or permanent Sky clouds, not generic combat speed |
| Kairos | `kairos` | skipped | Miracle: stopped time |
| Kaizen | `kaizen` | skipped | World: piercing blocks, reach |
| Remember Breathing | `kiai` | adapted | The beam, charged as yours, never under 0.8 s |
| Kindling | `kindling` | adapted | Hurt, it sends a ring of 2.5 blocks, 4 points (converted), at most every 2 s |
| Kinship | `kinship` | skipped | Life: heals from allies |
| Kundalini Serpent | `kundalini` | copied | Damage, fire rate, shot speed, range and speed ×1.1, luck +1 (every stat it raises); its aura is not copied (the mirror reads stats only) |
| Lend a Hand | `lend-a-hand` | skipped | World: it needs a block to hook |
| Lion's Mane | `lionsmane` | copied | Jump ×2 (headbutts break blocks: no meaning for it) |
| Lucid Dream | `luciddream` | skipped | Miracle: through walls |
| Manifest | `manthinketh` | copied | Damage ×1.5, shot speed +50% |
| Daily Meditation | `meditations` | copied | Force ×2.5 (×5 with two copies); +1 slot |
| Mender's Thread | `menders-thread` | skipped | Defence |
| Mindful Eating | `mindfuleating` | skipped | Meals |
| Growth Mindset | `mindset` | copied | Jump ×1.7 |
| Nothing Personal | `nothingpersonal` | skipped | Defence |
| Nourishment | `nourishment` | skipped | Meals and potions |
| Cut Ties with Toxic Relationships | `occamsrazor` | adapted | The blade, beside its shot |
| Follow the Omens | `omens` | skipped | Loot |
| Post-Traumatic Growth | `posttraumatic` | skipped | World: lava |
| Wu Wei | `freediving` | skipped | World: breath, sight, swim and damage modifiers under water; the Shadow fights in dry air |
| Prescience | `prescience` | skipped | Loot: the map and where the practices lie; the Shadow reads no map |
| Pressure Valve | `pressurevalve` | copied | Bomb radius +0.8, block damage ×1.6 |
| Stolen Fire | `prometheus` | adapted | Every fifth shot is a fire seed: 5 more of your damage on its first strand |
| Rapport | `rapport` | skipped | World: loose cubes |
| Reframing | `reframing` | adapted | +25% damage (its bolts do not bounce) |
| Resonance | `resonance` | skipped | Shot: reads the intentions in flight |
| Rule of Three | `ruleofthree` | copied | Every strand three at 70% |
| Satori | `satori` | copied | Damage +1.5, fire rate +1, speed +30%, range, jump |
| Second Brain | `secondbrain` | skipped | World: carrying, reach |
| Self-Compassion | `selfcompassion` | skipped | Defence: its heart is in your health |
| Self-Efficacy | `selfefficacy` | skipped | Control: it would make you run away |
| Self-Reliance | `selfreliance` | copied | Fire rate ×2, damage +1.5 |
| Letters from a Stoic | `senecaletters` | skipped | World: carrying, kicks, throws |
| Serendipity | `serendipity` | skipped | Loot: blasts leave pickups |
| Sleep Hygiene | `sleephygiene` | skipped | Defence |
| Socratic Questioning | `socratic` | skipped | Loot: keys |
| Solve et Coagula | `solvecoagula` | skipped | Miracle: turns lava and water |
| Spagyric Art | `spagyric` | skipped | Potions |
| Spiral Growth | `spiralgrowth` | copied | Fire rate ×1.5, two more strands at 40% |
| Stoic Resolve | `stoic` | copied | Damage +2, size ×1.4 |
| Stretch | `stretch` | skipped | Loot: pulls keys, bombs and hearts on the floor to you; the Shadow picks nothing up |
| Tao Te Ching | `taoteching` | skipped | World: piercing blocks |
| Tea Ceremony | `teaceremony` | skipped | Potions |
| Thinking, Waiting, Fasting | `thinkwaitfast` | skipped | Defence: invulnerability, luck |
| Thought Stopping | `thoughtstopping` | skipped | Control: it would freeze you |
| Triangulation | `triangulation` | copied | Two more strands at 60% |
| Triple Jump | `triple-jump` | copied | Your air jumps (each rises as a ground jump) |
| Inner Fire | `tummo` | adapted | +1.5 damage to its cold strands, nothing set alight |
| Visualization | `visualization` | copied | Range ×1.6, shot speed +30% |
| Walk Slowly | `walk-slow` | skipped | Miracle: slowed time |
| Wall Jump | `wall-jump` | skipped | World: it needs a wall beside the body |
| Waymark | `waymark` | skipped | Life: a checkpoint |

A new practice without a row in the code's table fails `tests/shadow-mirror.test.ts`; the row here goes with it.

## Evasion

Hostile, it dodges as [the fight](#the-fight) says. On the player's side it keeps the orbit of the mirror: shot while it stands still, it slides around for 0.35 seconds after a 0.25-second tell, keeping its distance, then keeps strafing that way. Cooldown 2 seconds (with a mirrored Irimi: 4.5 blocks in 0.25 seconds, cooldown 1.2). See [Fight flow](FIGHT-FLOW.md#evasion).

## Toasts

- Its health falls to a third: "It stops fighting: stand still beside it for three seconds".

## Defeat

Stillness is a defeat like any other: the boss room opens and the way down is cracked open after the usual delay. Floor 9 has no toll. The design's dark ring at the player's wrist, and the state "Shadow integrated", are not built.

## Open questions

- **Integration (not built).** The design says the Shadow shrinks into the player's hands. The build removes it with the usual release.
- **Arena (not built).** The design turns the frozen floor into mirrors. The build gives the Shadow its own room, the biggest a floor holds, with the fight started across it and cover all over it ([Arenas](ARENAS.md#the-shadows-room-built)); the mirrors are not built, and the phase at a third of its health changes nothing in the room.
- **Its summons under the owner's eye.** The cadence (7 to 10 s), the cap (three) and the turn order are set in numbers and tests, not yet in play. See [not-built/bosses/SHADOW.md](../../not-built/bosses/SHADOW.md).
- The mirror's own open questions, and the full design, are in [not-built/bosses/SHADOW.md](../../not-built/bosses/SHADOW.md).
