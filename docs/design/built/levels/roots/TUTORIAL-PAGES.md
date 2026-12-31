# The tutorial: the prologue (seven pages)

Up: [the Roots](README.md) · Status: built (the prologue of the owner's book, 2026-11-15). The words live in the book files ([`book.en.json`](../../../../../src/content/book/book.en.json), [`book.es.json`](../../../../../src/content/book/book.es.json)); this document gives each slot's purpose and the code its fact rests on. If the two disagree, the files are the text and this document is the reason.

The tutorial is a prologue to the book. It opens with the dream's home (page 1, `tutorial-home`), then moves from the technical to the meaning: page 2 the basics, page 3 the ingredients and the recipes, page 4 the Practices menu, player stats and chakras, page 5 who lives down here and why they are named so, page 6 who you are and what the places of this world mean (owner, 2026-11-29: a game to wake and explore our hidden potential, and to find out through metaphors who we really are), page 7 the practices, the attitude and why the game is made this way. After page 6 the achievement guide is followed by the book's front matter, then the Kamino pages, then the three book pages ([HIDDEN-BOOK](../../../not-built/levels/roots/HIDDEN-BOOK.md)).

## How the pages are built

- **Page 1 fills all 22 slots with paintings** (issue #1287), teaching layout. The north one shows the room and the south one a place below, as a metaphor. Nothing on it teaches: the chalk on the floors and walls does ([HOME](HOME.md)).
- **Page 2 fills all 22 slots**, easy layout. The validator makes pages 1 and 2 full; its texts are the ones the owner kept, plus the new lesson on taking and placing a block (`2-place-jump-s`).
- **Page 3 fills 14 slots**: potion sources and effects, the four parts, stations, the active hand, allies and the two recipe books (not individual recipes). Its other eight slots show page 2's panel, or in the easy layout the remembered one.
- **Pages 4, 5 and 7 fill all 22 slots, page 6 all but one**, so no slot of theirs shows a panel of an earlier page (owner's rule, 2026-11-13; tested in both languages). Page 6 is prose only.
- **The order of a page** is the forward ring from the start room: in each room, the wall a forward walker faces first, then the other. The tables below list the slots in that order (hall, step, dig, mend, pit, bridge, seal, crates, spring, gift, door; north then south).
- **From page 2 on the rooms are carved in the easy layout** ([EASY-LAYOUT](EASY-LAYOUT.md)): the four lesson walls whose exercise is gone show a remembered panel where a page leaves the slot out (`easy-*`).
- **Reading the file:** the text of each slot is the file's text in English. Spanish is in `book.es.json` with the same ids, layouts and keys.

## December review notes

- The end of page 2 uses the stable slots for kicking and throwing, practices, returning, and the descent. Spanish uses `@` when directly addressing the player with an otherwise gendered adjective.
- Page 3 distinguishes the Roots Recipe Book (potion routes using parts) and The Art of Nourishment (alternative non-being routes), and describes allied gifts and the timed potion HUD.
- Page 4 has 22 panels: shortcuts to Practices, its State and Chakras sections, groups of two or three stats, interpreting modifiers and copies, ordinary synergies, opening a chakra, and a prose conclusion. Earlier page 4 subjects are no longer in these slots; other pages are unchanged.
- `4-hall-n` shows the real Practices HUD with a selected practice. The illustrated page 4 panels use matching `training/(en|es)/…` captures from the real game; both languages use the same topic and row order. The trajectory sketch is an illustration, not a graph of measured shots.
- `6-crates-n` is kept intact and marked pending replacement for a later review.
- The potion HUD panel describes intended effects; before a player-facing release, verify that teleportation and practice-changing potions are actually available.

## What each page's facts rest on

Checked in the code on 2026-11-15 for this prologue:

- **Controls** (`src/input/bindings.ts`, `BINDINGS`): place is the right mouse button (keyboard), LT (gamepad), a tap on the block (touch); cast is the left mouse button held, RT, the touch bead; jump is Space, A, the touch button; throw Q, B; drink G, X; bomb E, RB; polarity F, LB, the touch turn; inventory Tab or I, Y. Picking up a loose block is passive: walking into it (`PASSIVE`). A placed block goes on the face the aim ray hits within reach (`tryPlace`, `src/game/game.ts`); with nothing in reach it is thrown.
- **Recipes** (`src/content/recipes.ts`, `RECIPES`): eight recipes, the fallback `plain-tonic`. Meals are cooked in the kitchen (`src/game/kitchen.ts`): flesh gives the small meal (half a heart), heart, mind or essence the hearty one (one heart). The alembic (`src/game/alembic.ts`) takes one, two or three ingredients according to the recipe. A negative intention brews mixtures containing being parts; plant/mineral-only mixtures require a positive intention. Wrong polarity preserves the ingredients.
- **Parts** (`src/content/parts.ts`): flesh, mind, heart, essence, left by released projections with chances 0.30, 0.12, 0.05, 0.02.
- **Projections and families** (`src/content/patterns.ts`, `LINEAGE`): the seven families on page 5 (doubt, critic, panic, procrastination, comparison, distraction, perfectionism); each name is the game's own name (`src/i18n`).
- **Creatures** (`src/content/creatures`, the creatures README): never die, never attack, grow with good intentions; the names and their meanings are the game's (Wonder, Mossling, Huddler, Drifter, Ferryback).
- **Presences** (`src/content/presences`, the presences README): the Listener (takes a part, gives a reward, leaves), the Boundary (keeps the Sanctuary). The Sanctuary's meditations and rewards: `MEDITATION-APP.md`.
- **Sky** (`docs/design/built/sky/README.md`): five guardians (panda, koala, elephant, lion, horse) and their herds, above the great tree.
- **Practices and paths** (`src/content/items`, `src/content/chakras.ts`): seven paths, the seven chakras (Root, Sacral, Solar plexus, Heart, Throat, Third eye, Crown); four practices of one path open it (`src/content/synergies.ts`). The Miracles, Dr. Launcher among them, are on the Crown. Forgiveness is a Heart practice.
- **Toll and leaving behind** (`src/game/toll.ts`): from floor 0 the way down asks things from the hand or the hearts; the Roots' threshold practice comes before its first offering. Earlier runs retain their already-open shaft. A new run clears the hand, the keys, the bombs, the bonus hearts and the practices (`begin` in `src/game/game.ts`: `inventory.restore([])`); the save keeps the achievements, the mastery and the book's page (`src/game/meta.ts`).
- **Hearts** (`src/entities/hearts.ts`, `src/content/hud-icons.ts`): red, blue, black, stone, star, berserker, blood; the rare ones are the six that are not red.
- **Floors**: kitchens on the odd floors 1, 3, 5, 7; the way down after each boss.
- **Places** (page 6, checked on 2026-11-29): the roots have every door open and no projection (`docs/design/built/levels/floors/ROOTS.md`); floors 1 to 5 are the Tree of Life, ten emanation rooms joined by paths, larger each floor, and floor 5 ends in a great pit (`TREE-OF-LIFE.md`); floors 6 to 9 are random plans (`CIRCLES.md`); the circles' names on the HUD are Limbo, the winds, the rain, the weights, the marsh, the walls, the rivers, the ditches and the ice (`level.circle1`–`9` in `src/i18n`), the ninth frozen; standing still in the silence carries the player up above the giant tree (`SILENCE.md`); the tree's levels are the trunk, the branches and the leaves (`level.trunk`, `level.branches`, `level.leaves`); past the plain round the tree the land goes on without end (`OUTER-VOID.md`); good intentions turn a projection to the player's side and make a creature grow.

Not closed in the design (not named on any panel, as the owner asked): the presences of [not-built/presences](../../../not-built/presences/README.md) (the Elder, the Child, the Cartographer, the Mender, the Wanderer, the Trickster, the Echo), the bosses of [not-built/bosses](../../../not-built/bosses/README.md), and the creature acts of [not-built/creatures](../../../not-built/creatures/README.md). `5-spring-s` says, without naming any of them, that there are presences and forms still to come. `5-bridge-s` now teaches the heart limit and recovery.

## Corrections the owner decided (2026-11-15)

- `2-place-jump-s` has the key cap `jump`; `easy-step-s` has the key cap `place`.
- The page-5 hearts lesson is `5-bridge-s`, in the bridge south slot. The earlier red-heart plate at the crates north slot was replaced by the current firing-patterns lesson.
- Before issue #911, `4-door-n` marked the end of the earlier hands-on lessons. It now covers the effect and discovery of a chakra.
- The Machado epigraph and the author's page are on the book side of the book ([HIDDEN-BOOK](../../../not-built/levels/roots/HIDDEN-BOOK.md)).

## Pull request notes: saves and the first book page

The book is longer than the tutorial, so a saved page moves with the book. A save holds a page number (`roots.page`, read in `src/game/meta.ts` as an integer of at least 1; `RootsBook` caps it at the page count), so no save breaks. Players saved on page 6 (the old sixth tutorial page) now open on the title page; players saved on pages 7, 8 or 9 (the old first three book pages) open on the epigraph, the author's page and the thanks, and reach the old book pages at 17 to 19. No migration (owner's decision, 2026-11-15).

On 2026-11-29 the owner added page 5 (`tutorial-meaning`) before the prologue's closing page, which became page 6, and the book now starts on page 7 (`FIRST_BOOK_PAGE`), where `book.page.7` unlocks again. This time the owner asked for a migration: the save went to version 3, and a version 2 record saved on page 5 or later moves one page on (`V3_INSERTED_PAGE` in `src/game/meta.ts`, [SAVE](../../progression/SAVE.md)), so a player keeps reading the same words and does not skip the new page. `5-door-s` now announces page 5, and `6-door-s` announces page 6 (the practices), as `5-door-s` did before.

On 2026-12-27 the owner put the home's page first (issue #1287). Every page moved one on: the lessons are page 2 and the book starts on page 8. The save went to version 4 and moves a page of 2 or more one on ([SAVE](../../progression/SAVE.md)); a player still on page 1 stays there and sees the home.

## The tables

The tables are generated from the English file; the Spanish file has the same ids, layouts and keys, and each text is its translation.

## Page 1 (`tutorial-home`), 22 slots

| Id | Picture | Caption |
|---|---|---|
| `1-hall-n` | home-hall | The living room. Someone knew you were coming. |
| `1-hall-s` | painting-hall | The tree. Everything that grows begins in the dark. |
| `1-step-n` | home-step | The library. Some of these books you have yet to write. |
| `1-step-s` | painting-step | The ice. A lake that one day stopped crying. |
| `1-dig-n` | home-dig | The kitchen. Nobody gets very deep on an empty stomach. |
| `1-dig-s` | painting-dig | The ditches. A mask looking for its face. |
| `1-mend-n` | home-mend | The workshop. What breaks is mended with gold and shown. |
| `1-mend-s` | painting-mend | The rivers. Two banks blaming each other for the water. |
| `1-pit-n` | home-pit | The cellar. Some jars are ripening. Others wait for you. |
| `1-pit-s` | painting-pit | The walls. A castle that forgot whom it was guarding. |
| `1-bridge-n` | home-bridge | The playroom. The kite still remembers the wind. |
| `1-bridge-s` | painting-bridge | The marsh. An anger so old that fish live in it. |
| `1-seal-n` | home-seal | The bedroom. If you sleep here, who is awake? |
| `1-seal-s` | painting-seal | The weights. A stone carrying someone on its back. |
| `1-crates-n` | home-crates | The storeroom. What you kept just in case. Maybe today. |
| `1-crates-s` | painting-crates | The rain. A closed umbrella in a downpour. |
| `1-spring-n` | home-spring | The washroom. The water takes what you no longer need. |
| `1-spring-s` | painting-spring | The winds. A weathervane that obeys everyone. |
| `1-gift-n` | home-gift | The quiet room. The hard part is doing nothing. |
| `1-gift-s` | painting-gift | Limbo. An open door that nobody walks through. |
| `1-door-n` | home-door | The threshold. See the whole house and the walls change. |
| `1-door-s` | painting-door | Silence. A frame with nothing in it. Look again. |

## Page 2 (`tutorial-1`), 22 slots

| Slot | Id | Layout | Title | Text (English) | Key | Image |
|---|---|---|---|---|---|---|
| hall N | 2-hall-n | lesson | Intentions | Your intentions travel like shots. Fire one at a block or a creature and see what happens. | cast | lesson/blocks |
| hall S | 2-doubt-s | plate | Doubt (A projection) | A pattern that blocks your way, given a body made of blocks. No projection lives on this floor. |  | bestiary/doubt |
| step N | 2-step-n | lesson | Good and bad | Your intentions are good or bad. Good ones heal and make creatures grow; bad ones break blocks and hurt. | polarity | lesson/polarity |
| step S | 2-place-jump-s | lesson | Take, place, jump | Touch a loose block to take it. Place it where you aim. At first, you can jump one block high. | jump | lesson/step |
| dig N | 2-behind-wall-n | lesson | Behind the wall | Every wall was built to keep you safe. If one no longer serves you, you can tear it down or build a better one. |  | lesson/behind-wall |
| dig S | 2-break-wall-s | lesson | Break through | Cast a bad intention at the dirt blocks in the wall to break through. | cast | lesson/dig |
| mend N | 2-potions-n | lesson | Brewing potions | Add the ingredients and cast a positive intention. In the Roots, the alembic goes cold after its third potion. | cast | lesson/alembic |
| mend S | 2-mend-s | plate | Mossling (A creature of rest) | Stand still beside it. It will slowly heal you for up to half a heart. |  | bestiary/mossling |
| pit N | 2-build-n | lesson | Building | Place blocks to build bridges, stairs, or pillars. Use them to cross gaps and reach higher places. | place | lesson/pit |
| pit S | 2-imagination-s | plate | Beings of Imagination (Wonder) | Found in the Roots and the Tree. Positive intentions help them grow; negative ones can make them disappear. |  | bestiary/wonder |
| bridge N | 2-map-n | lesson | Map | Open the map from the menu. Use + and −. Dots mark uncollected items in every room you’ve visited on this floor. | map | lesson/ring |
| bridge S | 2-minimap-s | lesson | Minimap | The corner minimap shows which room you’re in, which way you’re facing, and which rooms you’ve visited. |  | lesson/minimap |
| seal N | 2-keys-bombs-n | lesson | Keys and bombs | Keys open locks. Bombs can open doors, too. |  | lesson/counters |
| seal S | 2-negative-bombs-s | lesson | Negative bombs | Negative bombs explode, deal damage, and destroy blocks. | bomb | lesson/bomb |
| crates N | 2-positive-bombs-n | lesson | Positive bombs | When they explode, they spread good intentions around you and heal you for up to one full heart. | bomb | lesson/positive-bomb |
| crates S | 2-crate-loot-s | lesson | Crates | Break crates for loot: keys, hearts, bombs, food, or potions. | cast | lesson/crates |
| spring N | 2-kick-throw-n | lesson | Kick and throw | With full hands, you kick cubes you touch. Thrown cubes hurt projections more when they’re harder and faster. | throw | lesson/kick |
| spring S | 2-spring-s | lesson | Water | Wade through the shallows. In deep water, press {jump} to swim up. | jump | lesson/water |
| gift N | 2-gift-n | lesson | The Sanctuary | The Boundary keeps this chest. Take the quick gift, or sit a short meditation for a better one. |  | lesson/sanctuary |
| gift S | 2-practices-s | lesson | Practices | Repeat something and it becomes a practice, a way to grow. It changes what you can do and who you are. | inventory | lesson/practice |
| door N | 2-return-n | prose |  | The roots remember you. Visit every room before you leave, and next time the walls will say something different. |  |  |
| door S | 2-descent-s | lesson | The way down | To go deeper within yourself, you’ll have to leave something behind: a key, a bomb, a block, or a heart. |  | lesson/way-down |

## Page 3 (`tutorial-2`), 14 slots

| Slot | Id | Layout | Title | Text (English) | Key | Image |
|---|---|---|---|---|---|---|
| hall N | 3-potions-n | lesson | Potions | Find potions in crates and chests, or brew them at a laboratory’s alembic. |  | icon/potion/plain-tonic |
| hall S | 3-being-parts-s | plate | The four parts (Brew potions at the alembic) | All beings have a body, a mind, a heart, and an essence. Sometimes they leave one of those parts behind. |  | lesson/being-parts |
| step N | 3-cook-meal-n | lesson | Cooking | On some floors. Add 1 part: body, light meal (½♥); mind, heart or essence, hearty (1♥). Fire goes out after 3 meals. | place | lesson/kitchen |
| step S | 3-alembic-s | lesson | The alembic | Some floors have an alembic. Add ingredients to brew potions with unique effects. | place | lesson/alembic |
| dig N | 3-ingredients-n | lesson | Ingredients | Potions use one, two or three ingredients: being parts or blocks. Parts require a negative intention; plants and minerals require a positive one. |  | lesson/alembic-ingredients |
| mend S | 3-consume-s | lesson | Eating and drinking | Select the meal or potion in your active hand and use the control below to consume it. | drink | lesson/drink |
| pit S | 3-active-hand-s | lesson | Active hand | The white outline marks the active item. Select it to see its description. It’s what you’ll place, eat, or drink. |  | lesson/active-hand |
| bridge S | 3-allied-projections-s | lesson | Allied projections | Cast positive intentions at a projection to bring it to your side. | polarity | lesson/convert |
| seal N | 3-alchemy-n | prose |  | The intentions you bring to what you do reach those who sit at your table, too. That’s the alchemy of everyday life: your intentions leave a mark on what you do and, through it, on others. |  |  |
| crates N | 3-recipe-book-n | lesson | The Roots Recipe Book | The Roots Recipe Book holds recipes made with parts of beings. Find the practice to open it. |  | icon/item/bookofsecrets |
| spring N | 3-nourishment-n | lesson | The Art of Nourishment | The Art of Nourishment unlocks a book of potion recipes that use only plant and mineral ingredients. |  | lesson/nourishment |
| gift S | 3-ally-gifts-s | lesson | Allied gifts | After clearing four sealed rooms with you, an allied projection may give you one of its parts when you need it. |  | lesson/ally-gift |
| door N | 3-beyond-the-roots-n | prose |  | Your roots hold you steady, but they don’t decide how far you can grow. Beyond them, kitchen fires still burn and alembics wait to be found. What you find may not be what you set out to look for. It’ll be much better. |  |  |
| door S | 3-potion-effects-s | lesson | Potion effects | You’ll see your active potion effects on screen. Some boost your stats; others lend you abilities from practices, teleport you, or change the practices you carry or find on the floor. |  | lesson/potion-effects |

## Page 4 (`tutorial-3`), 22 slots

| Slot | Id | Layout | Title | Text (English) | Key | Image |
|---|---|---|---|---|---|---|
| hall N | 4-hall-n | lesson | Your practices | Every practice you find gives you upgrades or new abilities. To see what you’ve gained in this run, press Tab or open the menu with Esc and choose Practices. |  | training/en/practices |
| hall S | 4-hall-s | lesson | Your stats | In your Practices menu, open the Statistics section to see your current stats. Select a practice to see what it changes. |  | training/en/stats |
| step N | 4-step-n | lesson | Your chakras | In Practices, open Chakras. See which ones you’ve discovered and how close you are to opening each one in this run. |  | training/en/chakras |
| step S | 4-step-s | lesson | Casting | Force: strength against beings. / Fire rate: shots per second. / Size: how big your shot is. |  | training/en/cast |
| dig N | 4-dig-n | lesson | Trajectory | Shot speed: how fast it travels. / Straight Flight: time before it falls. / Shot drop: how much gravity bends it. |  | training/en/trajectory |
| dig S | 4-dig-s | lesson | Breaking blocks | Mining: force against blocks. / Crush: breaks blocks on contact. / Headbutt: breaks blocks as you jump. |  | training/en/break |
| mend N | 4-mend-n | lesson | Move and jump | Move speed: how fast you move. / Jump: how high you can go. / Air jumps: jumps before you land. |  | training/en/move |
| mend S | 4-mend-s | lesson | Moving on walls | Ledge grab: hang from an edge. / Wall cling: stick to a wall until you jump. / Wall jumps: push off the wall. |  | training/en/walls |
| pit N | 4-pit-n | lesson | Changing pace | Run: move faster. / Dash: lunge in one direction. / Crouch: fit through low gaps. |  | training/en/pace |
| pit S | 4-pit-s | lesson | Pick up and place | Reach: how far away you can place. / Carry: how many blocks you hold. / Magnet: how far it pulls loot from. |  | training/en/collect |
| bridge N | 4-bridge-n | lesson | Moving cubes | Kick: how hard you kick a cube. / Throw: how hard you throw a cube. |  | training/en/cubes |
| bridge S | 4-bridge-s | lesson | Staying alive | Hearts: your health capacity. / Invulnerability: after a hit. / Breath: time you can stay underwater. |  | training/en/resist |
| seal N | 4-seal-n | lesson | Crossing terrain | Lava: time you can walk on it. / Terrain glide: on sand or clouds. / Walk Slowly: crouch to slow the world. |  | training/en/terrain |
| seal S | 4-seal-s | lesson | Bombs | Radius: how far the blast reaches. / Power: how strong it is. / Missiles: fire a bomb as a projectile. |  | training/en/bombs |
| crates N | 4-crates-n | lesson | Casting patterns | Twin Cast: alternate hands. / Triad: three strands spread apart. / Spiral: three strands twist around. |  | training/en/patterns |
| crates S | 4-crates-s | lesson | Special abilities | Flight Force: grows as a shot flies. / Freeze Sphere: freezes as it expands. / Air Shield: protects you in the air. |  | training/en/special |
| spring N | 4-spring-n | lesson | Discoveries | Luck: improves some loot rolls. / Prescience: reveals rooms and guides you. / Recipe Book: opens your recipes. |  | training/en/discover |
| spring S | 4-spring-s | lesson | Add and multiply | A + adds to the base value. A × multiplies it. Look at the name and icon to see which stat changes. |  | training/en/modifiers |
| gift N | 4-gift-n | lesson | Multiple copies | The number beside a practice tells you how many copies you carry. Select it to see how its upgrades stack. |  | training/en/copies |
| gift S | 4-gift-s | lesson | Combined practices | Carry certain practices together and they unlock an effect none has alone. Open Synergies to see which combinations you’ve activated. |  | training/en/synergies |
| door N | 4-door-n | lesson | Opening a chakra | Collect four practices of one chakra in a run to open it. Each chakra has its own effect. Your discoveries are remembered across runs. |  | training/en/open-chakra |
| door S | 4-door-s | prose |  | They say a serpent sleeps in the root chakra. Its name is Kundalini. When it wakes, its energy rises to the crown and lights up what you couldn’t see before. Open all seven chakras in the game to unlock the Kundalini Serpent. |  |  |

## Page 5 (`tutorial-4`), 22 slots

| Slot | Id | Layout | Title | Text (English) | Key | Image |
|---|---|---|---|---|---|---|
| hall N | 5-hall-n | prose |  | You know how to move. Now the why. Nothing down here is named by chance: each name points at something you already know from your own life. |  |  |
| hall S | 5-hall-s | plate | Projections (The ones in your way) | They are not people. They are patterns: a doubt, a judging voice, a fear. They never speak. |  | bestiary/doubt |
| step N | 5-step-n | prose |  | They carry the names of patterns: Doubt, Inner Critic, Panic, Comparison, Perfectionism. If something like that ever held you back, you know them already. Naming a thing is the first step: what has a name can be looked at. |  |  |
| step S | 5-step-s | prose |  | Nobody is killed down here. A projection is freed, and what held you back sometimes leaves something that feeds you. So it goes with a fear once you finally look at it. |  |  |
| dig N | 5-dig-n | prose |  | They come in families: doubt, the critic, panic, putting things off, comparison, distraction, perfectionism. Each family has small and large forms, like a habit that grows when nobody is looking. |  |  |
| dig S | 5-dig-s | prose |  | Everything you see down here is yours. Projections, creatures, presences: different shapes of one mind looking at itself. That is why even what attacks you is yours. |  |  |
| mend N | 5-mend-n | plate | Bosses (The large patterns) | Resistance, Inertia, the Verdict, the Shadow… Each guards the way out of a floor. They too can be warmed. |  | bestiary/resistance |
| mend S | 5-mend-s | prose |  | A boss is a pattern grown so large it looks like a door: the resistance to begin, the inertia of staying the same, judgement, the grudge, the impostor. It is not there to punish you. It stands exactly where it is time to grow. |  |  |
| pit N | 5-pit-n | plate | Creatures (The ones beside you) | They are alive, they never attack and they never die. Good intentions make them grow. |  | bestiary/wonder |
| pit S | 5-pit-s | prose |  | Their names are small good things. Wonder is curiosity; Mossling, rest; Huddler, warmth shared; Drifter, lightness; Ferryback, being carried. They are here to remind you that not everything down here is an obstacle. |  |  |
| bridge N | 5-bridge-n | plate | Presences (The ones who know) | They are the parts of you that already know. Not gods, not people. They offer a deal or a rest. |  | bestiary/listener |
| bridge S | 5-bridge-s | lesson | Staying alive | Hearts: up to 15 total. Red hearts heal one; you cannot pick them up at full health. Invulnerability: after a hit. Breath: time underwater. |  | training/en/resist |
| seal N | 5-seal-n | plate | Guardians (The ones in the crown) | Above the roots, a tree rises. Five guardians and their herds: panda, koala, elephant, lion, horse. |  | bestiary/guardian-panda |
| seal S | 5-seal-s | prose |  | Above and below are the same journey. What you see in the crown gives you heart to go down; what you learn at the bottom is what lets you climb. |  |  |
| crates N | 5-distant-lands-n | lesson | Casting patterns | Twin Cast: alternate hands. Triad: three strands spread apart. Spiral: three strands twist around. |  | training/en/patterns |
| crates S | 5-crates-s | lesson | Special abilities | Flight Force: grows as a shot flies. Freeze Sphere: freezes as it expands. Air Shield: protects you in the air. |  | training/en/special |
| spring N | 5-spring-n | prose |  | Water puts out fire and turns lava to stone. What calms also builds. |  |  |
| spring S | 5-spring-s | prose |  | If something down here has no name yet, it is because it is still being made, like you. This world is not finished, and that is why it is still alive. |  |  |
| gift N | 5-gift-n | plate | The Sanctuary (Behind the Boundary) | A place to sit. Staying to the end of a meditation gives a better gift than leaving early. |  | bestiary/boundary |
| gift S | 5-gift-s | prose |  | Sitting is playing too. This game does not reward you for running: it rewards you for stopping, breathing, and staying a little longer than you felt like. |  |  |
| door N | 5-door-n | prose |  | They are all waiting below. They will stand in your way and, even so, none of them is your enemy: they are what you have left to look at. |  |  |
| door S | 5-door-s | prose |  | Walk the whole ring of the roots once more. The next page is about who you are, and about the places of this world. |  |  |

## Page 6 (`tutorial-meaning`), 22 slots

| Slot | Id | Layout | Title | Text (English) | Key | Image |
|---|---|---|---|---|---|---|
| hall N | 6-hall-n | prose |  | This game is a mirror. Nothing here is only what it seems: every place, every wall and every creature stands for something in you. It was made so that, by playing, you find a part of yourself you had forgotten you had. |  |  |
| hall S | 6-hall-s | prose |  | Under everything you believe you are, there is more. Not someone better: someone truer, who was always there. Going down here is going to meet them. |  |  |
| step N | 6-step-n | prose |  | The roots are where you begin: the earth, where every door is open and no projection lives. They are the part of you that is already safe, where you learn before you dare. |  |  |
| step S | 6-step-s | prose |  | Each floor below is older than the one above. First what you did yesterday; then what you felt as a child; at the bottom, what was there before you had words. Going down is going back in time, inside you. |  |  |
| dig N | 6-dig-n | prose |  | The first five floors grow in the shape of a tree: ten rooms joined by paths, the same shape on every floor, larger each time. Even the deep has an order, and so does a mind. |  |  |
| dig S | 6-dig-s | prose |  | The fifth floor ends in a great pit. Beyond it, the rooms stop following a pattern. Some of what lies deepest in us has no map either: you cross it by walking, one room at a time. |  |  |
| mend N | 6-mend-n | prose |  | The floors below carry the names of Dante's circles: Limbo, the winds, the rain, the weights, the marsh. Nobody is punished in them. They are weathers you may know: waiting, being tossed about, a cold that soaks you, carrying too much, sinking. |  |  |
| mend S | 6-mend-s | prose |  | Then the walls, the rivers, the ditches and the ice. The very bottom is not fire: it is cold, what froze long ago so it would stop hurting. Nobody goes down there to punish it. You go to look at it, at last. |  |  |
| pit N | 6-pit-n | prose |  | Under the ice there is silence. Stand still there and you are carried up, above the great tree. The deepest place and the highest one touch. To rise, sometimes all you need is to stop. |  |  |
| pit S | 6-pit-s | prose |  | Above the roots a giant tree rises: the trunk, the branches, the leaves, and the sky over them. If the depth is what you carry inside, the tree is what grows out of it: what you become when you stop hiding it. |  |  |
| bridge N | 6-bridge-n | prose |  | Above and below are one place seen from two sides. What you clear inside changes how you live outside, and what you see from high up gives you the courage to look further down. |  |  |
| bridge S | 6-bridge-s | prose |  | Past the plain around the tree, the land goes on without end. So does the unknown in you: it is not empty and it is not finished. There is always more of you to explore. |  |  |
| seal N | 6-seal-n | prose |  | You came down here with everything you need. Practices do not give you what you lack: they wake what was asleep. That is why a practice can feel familiar the first time you hold it. |  |  |
| seal S | 6-seal-s | prose |  | Your hidden potential is not a prize waiting at the end. It is in every room: behind every wall you dare to break, and in every wall you dare to mend. |  |  |
| crates N | 6-crates-n | prose |  | Projections wear the masks of what holds you back. Behind each mask there is strength: the fear that stops you is the same force that could carry you, turned the other way. Warm one with good intentions and it turns to your side. |  |  |
| crates S | 6-crates-s | prose |  | You are not the walls, nor the projections, nor the hearts you lose. You are the one who looks, chooses and goes on. Whatever happens on the way down, that one does not break. |  |  |
| spring N | 6-spring-n | prose |  | Every creature down here is a gift you already have: curiosity, rest, warmth shared, lightness. You do not have to earn them. You only have to notice them, and give them a little good. |  |  |
| spring S | 6-spring-s | prose |  | Who are you, really? Not the name you were given, nor what you do, nor what you fear. This game will not answer for you. It gives you places to ask, with your hands. |  |  |
| gift N | 6-gift-n | prose |  | Presences are the parts of you that already know the way. They do not order: they offer. The wisest voice in a person is almost always the quietest one. |  |  |
| gift S | 6-gift-s | prose |  | Each run is a life in small: you begin with little, you learn, you lose, you begin again knowing more. If you can begin again here, you can begin again out there. |  |  |
| door N | 6-door-n | prose |  | Waking up is not a single moment. It is a road walked many times, a little further each time, like this ring of rooms. On every lap you see something that was already there. |  |  |
| door S | 6-door-s | prose |  | Walk the ring once more. The next page is about the practices, and about why this game is made the way it is. |  |  |

## Page 7 (`tutorial-5`), 22 slots

| Slot | Id | Layout | Title | Text (English) | Key | Image |
|---|---|---|---|---|---|---|
| hall N | 7-hall-n | prose |  | A practice is something done many times. Breathing by count, giving thanks, writing down what you think. None of them is magic on the first day. What changes a person is not what they know: it is what they repeat. |  |  |
| hall S | 7-hall-s | lesson | Where practices wait | On pedestals in treasure rooms, in the chest a Boundary keeps, and where a boss was overcome. |  | lesson/practice |
| step N | 7-step-n | lesson | Paths | Every practice follows a path: miracles, body, mind, emotion or will. Its mark tells you which. | inventory | lesson/paths |
| step S | 7-step-s | lesson | The seven chakras | Every practice belongs to one of seven chakras, from the root to the crown. Hold four of one and it opens. |  | lesson/state |
| dig N | 7-dig-n | plate | Body (A path) | Grounding, breathing, moving. The body is the first home: if it is here, you are here. |  | icon/item/grounding |
| dig S | 7-dig-s | plate | Mind (A path) | Sorting what you think, writing it down, asking if it is true. A clear mind aims better. |  | icon/item/secondbrain |
| mend N | 7-mend-n | plate | Emotion (A path) | Giving thanks, accepting, being kind to yourself. Feeling is not a fault: it is information. |  | icon/item/selfcompassion |
| mend S | 7-mend-s | plate | Will (A path) | One small step each day. Will is not brute force: it is beginning again. |  | icon/item/kaizen |
| pit N | 7-pit-n | plate | Miracles (A path) | Going past what seemed impossible. A miracle, here, is a limit that stops being one. |  | icon/item/drlauncher |
| pit S | 7-pit-s | prose |  | No practice is our invention. They come from old traditions and from the therapies of today: Stoicism, meditation, journaling, breathwork. People of many centuries tried them in their own lives before they reached this basement. |  |  |
| bridge N | 7-bridge-n | prose |  | Four practices of one chakra open it. It works the same outside: what you practise often stops being something you do and becomes something you are. |  |  |
| bridge S | 7-bridge-s | prose |  | Three attitudes will take you further than any object. Wanting to grow. Wanting to know yourself. And giving the best of yourself, today, with what you have today. Nothing more is needed. Nothing less will do. |  |  |
| seal N | 7-seal-n | prose |  | Every wall down here you once built to stay safe. That is why you can break it. And that is why you can also mend it: not every wall is one too many. |  |  |
| seal S | 7-seal-s | prose |  | Your intentions are good or bad, and both are needed. The bad ones break what no longer serves; the good ones heal and make things grow. Knowing which one is called for is almost the whole game. |  |  |
| crates N | 7-crates-n | prose |  | To go down you must leave something. It is not a punishment: nobody moves on carrying everything. Choosing what you let go of is part of the road, here and above. |  |  |
| crates S | 7-crates-s | prose |  | When you fall, you come back to the roots. What you carried stays behind. What the roots learned from you does not: their mastery and this page are waiting. Beginning again is not going backwards. |  |  |
| spring N | 7-spring-n | prose |  | You go down floor by floor, from the newest to the oldest in you. It is the road of a life, told inwards. There is no hurry: the slower, the better. |  |  |
| spring S | 7-spring-s | prose |  | This game is made this way on purpose. It could have told you these things. It would rather you did them: break, mend, let go, sit, return. What is done with the hands is understood in another way. |  |  |
| gift N | 7-gift-n | prose |  | A quick gift, or a better one if you stay. Almost everything worth having works like that. |  |  |
| gift S | 7-gift-s | prose |  | The Sanctuary is here for one thing only: for you to stop. If you ever put the game down for a minute to truly breathe, the game will have done its work. |  |  |
| door N | 7-door-n | prose |  | Here the prologue ends. What follows on these walls no longer explains the game. It is a book: stories from a real road, and what they taught. Walk the ring once more, and it begins. |  |  |
| door S | 7-door-s | prose |  | The way down is still here. So is the book. You can do both. |  |  |
