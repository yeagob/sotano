Up: [Projections (built)](README.md)

# Parts: what a projection leaves behind

Status: built (2026-10-28); the original individual names are in [PART-NAMES](../../not-built/projections/PART-NAMES.md).

A released projection may leave **parts** of itself: its **flesh**, its **heart**, its **mind** or its **essence**. A part is a collectible thing: it is carried in the hand, like a block, and it is not in the inventory.

## Player-facing names

Ordinary bodies, minds, hearts and essences share one item name and icon per kind and ingredient family: Matter, Ideas, Feeling and Drive (Materia, Ideas, Sentir and Ímpetu in Spanish). Each collected specimen keeps its source, visible in the hand tooltip. Exact, lineage and same/different-being recipes and exchanges still use that source, and earlier saves keep their original keys. Named shells and threads keep both their names and art. The same family rule applies to ordinary creature parts and peaceful gifts with a potion affinity. Release odds and deterministic selection are unchanged.

## The chances

Flesh 30 %, mind 12 %, heart 5 %, essence 2 % per release. A rooted projection rolls once more ([ROOTED-VARIANTS](../../not-built/projections/ROOTED-VARIANTS.md)). Converting a projection leaves nothing at that moment: it is not released, it is integrated ([polarity](../intentions/POLARITY.md)).

The 152 parts of the built projection files are in `src/content/parts.ts`. They are rolled once per release on the projection's own random path ([RNG](../../../architecture/RNG.md)), and they drop as pickups.

## On the floor

A part lies on the floor and falls, bobs and stops on solid ground like any loose pickup. Walking into a part you have no room for in your hand **pushes** it, the way a red heart at full health is pushed ([RED](../player/hearts/RED.md)): it slides about two blocks away from you, slows and stops, bounces off walls and falls off ledges. A part you can carry is picked up as before. A pushed part keeps its kind, its source and its use, and a way down opened under it drops it to the floor below, where it stays until you take it. Code: `src/game/game.ts` (`pushesLoose`, `pushLoose`), `src/entities/pickups.ts` (`Pickups.push`). Tests: `tests/part-push.test.ts`.

## Gifts from allied projections

A converted ordinary projection starts remembering when it joined and which closed rooms it overcomes with the player. A room counts once, only when at least one door really sealed and both are present at completion. Empty traversal, a fight finished elsewhere, and converting the last foe at the moment of completion do not count. Normal fights, completed challenges, and sealed boss rooms qualify for companions. Bosses, presences, mended allies and non-projection creatures do not give these gifts.

After **four** such rooms, the ally can toss its own parts onto the ground:

- A positive projectile hitting a real kitchen or alembic gives every eligible nearby ally a **1%** roll for one of its remaining parts, picked uniformly. Each ally has **50** rolls across both stations, no reset on switching stations. A ricochet or phased projectile touching two halves still counts once. Negative shots, misses and melee strokes do not count.
- An unmet nearby exchange is always answered, with no roll (#903): the **first eligible ally in slot order** that can supply the actual missing ingredient gives it, once per demand. The other allies do not offer for that demand, and a demand already answered by any ally is not offered again. Each ally records a demand once. This covers the Listener's heart, the Mender's different kinds, the Cartographer's charting mind and the Cartographer's exact secret shell/silk. The Gardener's materials and Trickster's permanent heart container are not parts the ally can give. An ingredient already held or nearby on the ground is not missing. The normal offer card and player consent are still required.
- The player picks up a tossed gift in the usual way. A projection only gives each of its own available parts once between both routes; no chance is spent when it cannot supply a valid part. Relapse restarts companionship, not the spent opportunities or already given parts.

Play time of conversion, room credit, attempts, donations, and an independent RNG identity survive Continue. A legacy ally starts without credited rooms. Both routes use the dedicated `ally-gift` seed fork, preserving ordinary drops, station recipes and generation.

## In the hand

Collecting a part lifts it into the hand, with the hold-up and no burst. Parts have three uses: the laboratory's alembic brews them into potions, matched by kind and by the pattern's path or lineage ([recipes](../laboratory/recipes/README.md)); some presences take one before they speak ([presences](../presences/README.md)); and on floors 0 to 4 a part in the hand can be given as the way down's toll, like a block ([TOLL](../levels/floors/TOLL.md)), and it does not return. No agreement, gift or shop asks for parts yet ([AGREEMENTS](../../not-built/presences/AGREEMENTS.md)).

## Icons

The [12 × 12 part icons](../../../../src/content/part-icons.ts) use a stepped base for Body, a fork for Mind and a broad, pointed heart for Heart. Ordinary parts use the approved family-specific 12 × 12 icons in `src/content/family-part-icons.json`. Their four kind silhouettes, family shapes and colors are shared by the hand, floor and inventory renders and the recipe book.

The Lectern's silk and Panic's cracked husk keep their own art. The shells of Avoidance, Alarm, Perfectionism and Dread and the threads of Resentment and Paralysis keep their previous generated icons. The Lectern’s blank page, Panic’s closed eyes and Avoidance’s open shell also keep their original images.

## Exterior creature ingredients

Ice giants, goats, eagles, rays and sharks have flesh, mind and heart parts. A genuine defeat pays one deterministic part per stable territory identity; taming or streaming does not. Persisted claims prevent duplicate rewards on Continue, including roaming sharks. Parts use potion-only affinities, not projection paths. Old projection rolls and named recipes are unchanged.
