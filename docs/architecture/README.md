# Architecture

How the code that exists today works. Proposals are marked explicitly.

| Document | Contents |
|---|---|
| [OVERVIEW.md](OVERVIEW.md) | Module map, runs and floors, frame order, core systems (event bus, stats, damage, RNG), world, physics, entities, rendering, HUD, debug console, tests |
| [ADAPTIVE-GRAPHICS.md](ADAPTIVE-GRAPHICS.md) | V2 implementation #1341, on for every player, CPU and GPU costs, startup profiles, trial policy and verification |
| [WEAPONS.md](WEAPONS.md) | Weapons that replace the intention (Isaac-style): the active weapon, the `strike` event, the blade, the beam and the great cut, budgets |
| [ITEMS.md](ITEMS.md) | Items, synergies and exceptions: defining an item, the stat and event contract, priorities and chain reactions, synergies and suppression, installing (`Inventory.rebuild`), storing, debugging, deferred decisions |
| [ROOMS.md](ROOMS.md) | Floors and rooms: the Isaac-style plan, from plan to voxels, doors and keys, the room template format and rules (height, layers, elements, floor ranges), how to add a template |
| [ENTITIES.md](ENTITIES.md) | Stacked floors (going down by gravity), health, pickups and counters, bombs, enemies (projections): definitions, spawning, flow-field navigation, combat events |
| [RNG.md](RNG.md) | Seeds and randomness: seed codes, the three classes (structure, runtime, cosmetic), the path table, weighted tables, what varies per run, item pools, guarantees |
| [ACTORS.md](ACTORS.md) | Actors, factions, one damage pipeline (points), split actor/block damage, chain safety for explosions and deep event chains |
| [input/](input/README.md) | Input, a folder: the action table and contexts (README), then one document per scheme: [keyboard and mouse](input/KEYBOARD.md), [gamepad](input/GAMEPAD.md), [touch](input/TOUCH.md) |
| [LOCALIZATION.md](LOCALIZATION.md) | Localization: English source and Spanish, `t()` and catalogs, content texts by id, item messages, numbers, choosing the language, live switching, death causes, tests, how to add text or a language |
| [ELEMENTS.md](ELEMENTS.md) | Elements: the element layer, flow, reactions, rendering and projections in fire, water and lava (built); electricity and block entities (chests, furnaces, barrels) still plan |
| [DISCOVERABILITY.md](DISCOVERABILITY.md) | Discoverability: the canonical address, search and social metadata, JSON-LD, robots.txt, sitemap, llms.txt for AI assistants, the social card and how to keep them in step |
| [SANDBOX.md](SANDBOX.md) | The sandbox and the lab: one room built from a scenario (any layout, blocks, elements, projections, practices), the creative room (`?sandbox`, `S.sb`) and the deterministic lab (`npm run sandbox`) with its text reports |
| [SANDBOX-DRIFT.md](SANDBOX-DRIFT.md) | Why saved lab reports differ from the code: each group's cause (bisected), its verdict, and which reports were regenerated (issue #645) |
| [LEVELS.md](LEVELS.md) | Levels: the ten floors and the tutorial roots (L1, built), and the milestones to the Tree-of-Life maps, multi-cell rooms, the circles, silence and heaven, and the giant tree (L2–L6) |
| [PRESENCE-HOMES.md](PRESENCE-HOMES.md) | The ten homes of the Presences in the world: data, generation 66, the Boundary's door, decoration and checks |
| [REALMS.md](REALMS.md) | Realms: one world in memory, the realm loader (release before build), the spinner as the only loading screen, the dimension's frame and its link, the round-trip test |
| [SKY.md](SKY.md) | The upper world (accepted with changes, [review](../reviews/sky.md); not built): two worlds in one run, the sky realm as a formula world with exceptions, the sky laws as systems, the deity and minion frameworks, the eight hindrances, the five guardian floors, Totality and the Triple Jump, the staircase and the saved unlock, work packages |

Related: the target architecture and the reasoning behind it are in [../research/TECHNICAL.md](../research/TECHNICAL.md); reviews of these designs are in [../reviews/](../reviews/README.md).
