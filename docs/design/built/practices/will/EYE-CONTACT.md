# Eye Contact

Up: [Will folder](README.md) · [all practices](../README.md) · [built design](../../README.md) · [the aim pair](../AIM-PRACTICES.md)

| | |
|---|---|
| Old path tags | Will; also Aim (mechanic tag) |
| Path (chakra) | [Throat](../chakras/THROAT.md) |
| Quality | 3 of 4 |
| Found in | treasure rooms |
| Inspired by | Eye contact in exposure and assertiveness training |
| Code | `src/content/items/eyecontact.ts` |

## What it means

Looking at what you fear instead of away from it.

## What it does

Intentions curve toward the nearest projection within 8 blocks. If you also carry Dowsing, the one you got last is the one that guides. Dowsing is paused until its redesign (#997), so for now Eye Contact always guides.

## Stats and events

- homing: 10 (set in the `fire` hook; strong enough to bend a shot into a projection a few blocks off the line, where 3 only grazes it in the lab). Dowsing sets 3. Whichever of the two was gained last sets both the strength and the target.
- when an intention is fired: its homing target is a projection (`homingTarget` = `projection`), within 8 blocks. A positive intention steers toward any projection it can meet; a negative one only toward hostile projections.

## Positive outcome

It only adds steering. Damage, mining and the shot's size stay as they are; a positive intention steered toward a projection still mends it, as before.

## Two aims, one guide

While [Dowsing](../mind/DOWSING.md) is paused (#997), Eye Contact guides alone. When Dowsing is live, the two cannot both guide: the one gained last writes the target of the shot. The rule and its tests are in [AIM-PRACTICES](../AIM-PRACTICES.md).

## Synergies and chakra

- [Throat path](../chakras/THROAT.md) (counts the throat tag; four practices open the path)

## Open questions

- The Spanish name *Contacto visual* is a plain translation of the technique; the owner confirms it (see [AIM-PRACTICES](../AIM-PRACTICES.md)).
