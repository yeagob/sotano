[Presences](README.md)

# The Echo

Built. The owner's ruling (binding) sets the rules below: the Echo works like the soul in the Souls games. When the player dies, something of what they carried is kept, and it is recovered at the place where they died, in the next run. Code: `src/content/presences/echo.ts` (its identity, the rule that keeps a thing, the release), `src/content/presences/index.ts` (the placement, the talk record), `src/game/meta.ts` and `src/game/achievement-keeper.ts` (the save's `fade` record), `src/game/game.ts` (`finishDeath` keeps the thing, `updatePresences` and `touchEcho` give it back), `src/i18n/locales/` (`presence.echo.*`).

- **Pattern:** learning from failure.
- **Home outside the Roots (proposed):** [its history and its house](HOMES.md#the-echo).
- **Health:** one point, which nothing removes (as the Listener).
- **Answers to:** nothing. It asks for no part and needs no consent: the touch is the exchange.
- **Kind:** a messenger. It comes once, gives back, and goes. It may never be met at all.

## What a death keeps

When the run ends by death, the game draws at random one of three kinds of thing and stores it in the save:

| Kind | Kept | When it applies |
|---|---|---|
| Bombs | Half of the bombs carried, rounded down | The player carried two or more bombs |
| Keys | Half of the keys carried, rounded down | The player carried two or more keys |
| A practice | One practice of quality one or two | The player carried one such practice |

- **The choice.** The kind is drawn uniformly from the kinds that apply; a practice is then drawn uniformly from the practices of quality one or two that the player carried. The draw uses the run's `echo` stream (`rng.stream('echo')`, see [RNG](../../../architecture/RNG.md)), read only at the death. No other draw moves.
- **Practices kept.** Only quality one and two. A promised piece (the Mender's Thread, which only its source hands out) and an unlock never count.
- **The pool.** A kept practice also keeps its pool: the practices of quality one or two the player had in the previous run. The draw above is stored as `item` and is the first entry of the pool; the others follow in the order they were carried.
- **Nothing to keep.** When no kind applies, nothing is kept and no Echo waits. A death that keeps nothing also forgets the place of an earlier death: the record is always the last run's.
- **No deaths on floor 0.** The tutorial floor records nothing.
- **Older records.** A record saved by an earlier build (a place with no kept thing) reads as no Echo.

The save keeps it as `fade: { floor, kept }`, where `kept` is `{ kind: 'bomb' | 'key', count }` or `{ kind: 'practice', item, pool? }`. The `pool` is optional: a record saved before #518 reads as a kept practice with no pool, and gives its `item` as before. It is kept until the Echo is met. A practice given by the Echo at home ([HOMES.md](HOMES.md)) leaves the `pool`; `item` stays for the Roots.

## Where it is

- **The floor.** The depth where the player died (the deepest floor reached), as before. When a run starts, the stored floor is read once and passed to the floor generator (`echoFloor`). Generation does not read the save.
- **The room.** One quiet normal room of that floor (no projections), never the start room, never a room that already holds a presence. The room is picked by the floor's seed. If the floor has no quiet normal room, any normal room.
- **Once.** The Echo waits only when the record holds a kept thing. Meeting it forgets the place, so it waits only once. A new death writes a new place.
- **It may never be met.** The Echo waits on one floor of one run's death. A player who never reaches that floor, or who dies again first, never meets it.
- **Body.** The player cannot walk through it.

## What the player meets

- **The touch.** Within about two blocks, the Echo gives back what the death kept, with no question and no consent. Bombs or keys come out as one pickup each, in an arc away from the player (`launchGiftPickups`); a practice comes out as one practice (see below). The card shows two lines.
- **Which practice it gives back (#518).** One rule: the Echo gives the first entry of the pool that the player does not hold in the current run. When every entry is held, it gives the death's draw (`item`) again. A pool entry no longer in the catalogue is skipped. No draw is made at the touch (`echoPractice`). A record with no pool gives its `item`. The Echo leaves in the frame the gift appears, and the save forgets the kept thing (`clearFade`). Meeting it counts as the presence's first exchange (the achievement is unchanged).
- **Nothing kept.** The Echo does not spawn without a record. If one is ever met with nothing kept, it says its hint once and gives nothing.

## Lines

| Key | English | Spanish |
|---|---|---|
| `presence.echo.1` | You have recovered a part of yourself, from an earlier journey. | Has recuperado una parte de ti, de un viaje anterior. |
| `presence.echo.2` | What you carried before is yours again. | Lo que llevabas antes vuelve a ser tuyo. |
| `presence.echo.hint` | A faint copy of you waits here. | Una copia tenue de ti espera aquí. |
| `presence.echo.silent` | That does not reach me. Say something kinder. | Eso no me alcanza. Dime algo más amable. |

The lines are a wink at the Souls games: the player has recovered a part of themselves from an earlier journey or an earlier life. They never quote how the run ended.

## Look

A small pale figure of bone that holds a blue thing in both hands: what a death kept. Behind it stand two larger, dimmer copies of the same figure. The figure sways to one side and to the other, and each copy repeats the same movement a moment later.

- **A positive intention** lifts the kept thing, and the answer passes back from copy to copy.
- **A negative intention** bows the figure over what it holds, and the copies draw in behind it.
- **When it leaves** the figure goes first, then the near copy, then the far one, as an echo does.

Code: `src/content/presences/echo-light.ts`.

## Decisions taken (under the owner's ruling)

- **Uniform kind.** The ruling leaves the draw open; the kinds that apply are drawn evenly, so a player with bombs, keys and a quality one practice meets each kind a third of the time.
- **Two or more.** "Half, rounded down, and if it is 0 or 1 use the other kinds" reads as: a player carrying zero or one bomb (or key) has no bomb (or key) kept. Two bombs keep one.
- **Promised and unlock practices are never kept.** Only their own source may hand them out (see [Covenant](COVENANT.md)).
- **A new death clears an old place.** The record holds the last run's death only.
- **First free entry, deterministic (#518, owner's answer).** The Echo prefers a practice the player does not hold, and falls back to the death's draw when every entry of the pool is held. The choice among free entries is deterministic: the first in pool order, the death's draw first, then the others in carried order. The owner approved this over a random pick among the free ones.
- **Release arc.** Each bomb or key is its own pickup, fanned over at most 2.4 radians (launchGiftPickups), so a large count stays in one arc.
- **The hint.** Its line no longer asks for a part, since the Echo asks for nothing.

## Open questions

- **The practice's quality.** The ruling says one practice of quality one or two. Whether a quality three practice should also be kept is for the owner.
- **Frequency.** The Echo may never be met. Whether a run should always carry a place is for the owner.
- **Memory.** The kept thing is the Echo's only save data besides the depth. Counts, codex pages and the rest of [Memory](../../not-built/presences/MEMORY.md) are not built.
