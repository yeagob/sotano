Up: [Projections (built)](README.md)

# Parts: what a projection leaves behind

Status: built (2026-10-28); the original individual names are in [PART-NAMES](../../not-built/projections/PART-NAMES.md).

A released projection may leave **parts** of itself: its **flesh**, its **heart**, its **mind** or its **essence**. A part is a collectible thing: it is carried in the hand, like a block, and it is not in the inventory.

## Player-facing names

Body, Mind and Heart identify their source projection in English and Spanish. The existing named shells and threads retain their original names, including the cartographer's shell and silk thread; Essence keeps its existing names. Only display names change: stable part IDs, drops, probabilities, recipes and saves stay unchanged. `second-guessing` is Insecurity / Inseguridad; `what-if` is What If It Goes Wrong? / ¿Y si sale mal?.

## The chances

Flesh 30 %, mind 12 %, heart 5 %, essence 2 % per release. A rooted projection rolls once more ([ROOTED-VARIANTS](../../not-built/projections/ROOTED-VARIANTS.md)). Converted allies leave nothing: they are not released, they are integrated ([polarity](../intentions/POLARITY.md)).

The 152 parts of the built projection files are in `src/content/parts.ts`. They are rolled once per release on the projection's own random path ([RNG](../../../architecture/RNG.md)), and they drop as pickups.

## In the hand

Collecting a part lifts it into the hand, with the hold-up and no burst. Parts have three uses: the laboratory's alembic brews them into potions, matched by kind and by the pattern's path or lineage ([recipes](../laboratory/recipes/README.md)); some presences take one before they speak ([presences](../presences/README.md)); and on floors 0 to 4 a part in the hand can be given as the way down's toll, like a block ([TOLL](../levels/floors/TOLL.md)), and it does not return. No agreement, gift or shop asks for parts yet ([AGREEMENTS](../../not-built/presences/AGREEMENTS.md)).

## Icons

Twelve icons, those of the first three projections, are by the art agent and pass the gate in `src/content/part-icons.ts`. The other parts use a generated fallback (`bestiaryPartIcon`: the kind's shape, the source's colour) that has not passed the art gate.

## Exterior creature ingredients

Ice giants, goats, eagles, rays and sharks have flesh, mind and heart parts. A genuine defeat pays one deterministic part per stable territory identity; taming or streaming does not. Persisted claims prevent duplicate rewards on Continue, including roaming sharks. Parts use potion-only affinities, not projection paths. Old projection rolls and named recipes are unchanged.
