# Spiral Growth

Up: [practices (not built)](README.md) · [built design](../../built/README.md)

Status: built in code (`src/content/items/spiralgrowth.ts`); this document waits here until the owner accepts it, then it moves to `built/practices/body/`.

| | |
|---|---|
| Path | Body |
| Quality | 4 of 4 |
| Found in | boss rooms, vault rooms |
| Inspired by | The spiral of growth: the turning spirals of shells, leaves and seed heads (phyllotaxis) |
| Code | `src/content/items/spiralgrowth.ts`; the helix in `src/combat/intents.ts` (`strandOrbit`, `Intents.update`); the synergy in `src/content/synergies.ts` |

## What it means

Growth rarely goes in a straight line. It turns around its own centre and moves on.

## What it does

- **Fire rate ×2**, and the hands take turns (as Bilateral Stimulation does).
- **Each intention becomes a helix**: three strands 120 degrees apart, on a circle of 0.3 blocks around the flight line, turning five times a second. The radius eases in over the first 0.08 s, so a strand never starts inside a wall.
- **Damage**: strand 0 deals the full damage and mining; strands 1 and 2 deal 40% each.
- **Every later shot spirals**; effects attached to an intention are copied to its strands. For projectile shots, fire hooks run once for the cast, before it splits; hit and bounce hooks run on each strand that hits or bounces. The beam resolves impacts by its own rules. Effects unrelated to intentions keep their own rules.

Alone it works on its own. Under Triangulation each direction is a helix of its own.

Positive outcome: the rate doubles, and a helix hits from three sides at once.

## Stats and events

- `fireRate`: mul 2
- `twinCast`: add 1 (the hands take turns)
- `spiral`: add 1 (a flag, held at 0 or 1)
- Strands live 3 seconds, as in Rule of Three.
- Hooks: none.

## Synergies and states of being

- **Helix of Life** (`doublehelix`, with [Bilateral Stimulation](BILATERAL-STIMULATION.md)): it only adds (owner, 2026-12-25, #1268). Every ordinary shot, its aim, its effects and its damage stay, and each cast also launches two opposite strands that converge on the aimed point. Bilateral Stimulation and Spiral Growth each double the fire rate; the synergy holds the pair at ×2, the rate either practice already gives alone, so the total is 2.7 × 2 = 5.4 casts a second. It does not multiply damage. The synergy's text is "Your intentions keep everything they had, and two strands fly with them. Each strand can affect projections it touches."
- With [Rule of Three](RULE-OF-THREE.md) the triangle turns.

The [compatibility inventory](SPIRAL-GROWTH-COMPATIBILITY.md) lists the current practices, their event hooks and stats, and what remains unverified.

## Open questions

- None recorded beyond the ones in Rule of Three (how the shares combine).
