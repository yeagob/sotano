# Review: habitats (friendly creatures outside the rooms)

Subject: [ENTITIES "Habitats"](../architecture/ENTITIES.md). Design: [HABITATS](../design/built/creatures/HABITATS.md). Date: 2026-11-28.

The engineer proposed flocks of the thirteen friendly creatures in the giant tree's seven stories and the outer biomes, bound to habitat areas that stand in for rooms, streamed in near the player. An architect agent critiqued it; a mediator agent fact-checked the critique against the code and ruled.

| # | Critique (architect) | Severity | Ruling (mediator) | Resolution |
|---|---|---|---|---|
| 1 | Every `host.room(e.room)` reader must survive a habitat id; `room: id => this.rooms.get(id)!` | high | Now, narrowed: fall back to the habitat's area, one id per flock, with `hx`/`hz` for the leash; `blockingIn` already returns 0 for an unknown id | `room: id => this.rooms.get(id) ?? this.habitats.area(id)!`; `HABITAT_ID_BASE` + a counter per flock; the area carries `hx`, `hz` |
| 2 | `Enemies.dissolve` leaves game state behind (actors, hooks, contacts) | high | Now: one removal path doing what `dismissAllies` does | `Game.removeHabitatMember` |
| 3 | Draw cost: a mesh and material per part; cap by parts; skip far members; share geometry | high | Now: the creature cap. Later: shared geometry (needs reference counting in `dissolve`) and a perf milestone | `ACTIVE_CAP` 110, flocks removed past `far`; measured 0.25 ms a frame and 60 fps with 30 to 60 creatures. Shared geometry: later |
| 4 | Sky realm, death and new run, saves | high | Now: pause in the sky, clear on a new run, say nothing is saved | The habitats run only `below`; a new run builds a new `HabitatLife`; nothing is saved (ENTITIES) |
| 5 | Growth and the gift roll must survive a removal | medium | Now | Scale and tags kept per member (`memory`), restored at respawn; test |
| 6 | RNG: no runtime randomness; per-flock seeds independent of order | medium | Now | `hash3` of each flock's seed; `fork('tree', story, 'life')` and `fork('habitats')` in RNG.md |
| 7 | Walkers off deck edges; flyers; water; set back out of sight | medium | Now for edges and the set-back, later for water and decks | `holdLedge` for `habitat` walkers; a lost member is set back only when the player is more than 24 blocks away |
| 8 | Pop-in at the spawn distances; rate limit | medium | Now: the gap between near and far, one flock a frame | 48/62 (tree), 64/80 (biomes), one flock a frame |
| 9 | Docs said eleven kinds | medium | Now | Thirteen; the dungeon table and the habitats are separate |
| 10 | Mossling rest and Chirper quiet in a habitat | medium | Rejected as blocking: tuning | Chirpers sing while `quiet` (no projection in the habitat) |
| 11 | `Enemy.face` must stay a drawing field | low | Now | Read only by `draw`, documented on the field |
| 12 | Stub `RoomInfo`s in `rooms` instead | low | Rejected: seal, clear and floor logic would act on habitats | Separate areas |

Later: shared geometry and materials for creature views, a performance milestone with the sandbox; tuning water and decks.

After the review the owner asked for more variety (circles round one member, wide circles, more pairs, each kind unique) and for the genocide route; both are in ENTITIES and HABITATS.
