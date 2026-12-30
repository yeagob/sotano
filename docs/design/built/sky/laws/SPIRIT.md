# Spirit, capture and the fall underground (law 3.10, built)

Up: [The laws of the sky (built)](README.md)

Spirit is the outline of the hearts: the reserve a deity's special attack can dim without touching life. At zero the player is sent underground.

## What the player sees and feels

- **Arrival in the sky.** The existing arrival toast explains the loss of spirit instead of health, the return home at zero with half the unprotected practices lost, and replenishment only in the Roots. It lasts 12 seconds so the player can read it even after the passage fade (owner, 2026-12-30).
- **The ring.** In the sky (and briefly during a genuine recharge in the Roots), a thin line of light runs round the hearts row, between two dark keylines, with a whole number out of 100 beside the row's end. The line's length is the spirit left, drawn clockwise from the top left; a drain slides it shorter over 0.3 s. Ordinary drains never flash, pulse or shake. On the light deck the light line almost vanishes against the pale ground, so the ring reads there as a **dark frame**; the owner accepted that look (2026-11-06). The look is in [DECISIONS §10.7](../../../../art/DECISIONS.md).
- **A drain.** A deity's special attack drains a set amount of spirit when it lands, never at its telegraph. Each deity's drains are listed in its document ([guardians](../guardians/README.md)): from 6 on the panda's floor to 18 on the koala's and the horse's.
- **Contact.** A hostile guardian or minion that touches the player drains 4 spirit, through the same gate: never while the player is held or shielded, and at most once every 1.5 s across all creatures. It does not wait for the 6 s gap of the attacks, so a contact never takes a special attack's drain.
- **When a drain may land.** At most once per attack; at least 6 s after the last drain; never while the player is held in any way, nor within 1 s after a hold. A deity does not even begin a drain attack's telegraph while the gate would refuse it.
- **A capture.** A deity's capture holds the player for 3 s: they cannot move or jump, and can still look and shoot. It takes one practice the player holds, chosen at random, for the rest of the run; it is not returned (provisional). A guardian's practice is never taken by a capture (owner, 2026-12-05, issue #387): the draw is over the others, and if the player holds only guardian practices, the capture takes nothing. A capture comes at most once every 30 s on each floor that has one.
- **At zero.** The player is sent back to the Roots, floor 0, through the realm gate's fade. The number reads 0 through the fade and stays 0 on arrival, until the player reaches the roots (issue #387).
- **The fall takes half.** At the fall the player loses half of what they carry, rounded up, for good (owner, 2026-12-01): every practice held, every key and every bomb, and every block, part or flask in hand. Hearts and layers are health, not carried things, and are not counted. The promised pieces are never taken, and neither are a guardian's practices (the five gifts a deity hands out when it is won), so they are not counted either. Each lost practice goes back into the pool of practices, so a chest or a pedestal may give it again; the player cannot take it back. The choice is random within each group: half the eligible practice copies, rounded up, are selected first; the rest of the same total half is drawn from eligible keys, bombs and carried objects. Thus mixed inventories always lose half their unprotected practices without increasing the total penalty (#1359). The fall has no sound of its own: the passage's rumble plays. Only after the player actually arrives inside the Roots, one localized toast reports the actual practices and other objects lost, or that nothing was lost; it never claims practice loss when there were no eligible copies. Voluntary descents never cause this loss or notice.
- **The roots refill spirit.** Every genuine arrival inside the Roots (floor 0) refills depleted spirit to full, after any passage fade. The crown, surface, exterior rock at the same height, other floors and other realms never refill it. The new ring briefly shows the old reserve filling and glowing softly, with the localized restoration message and a shimmer cue; sparse warm motes appear in the player's view. Reduced motion keeps the completed ring and message, without the moving motes. No effect plays when already full. Continuing or importing a run follows the same physical arrival rule; a new run starts full (owner, 2026-12-29, #1359).
- **When a deity is won**, its way up opens. Spirit does not refill (owner, 2026-12-01).
- Hindrances never drain spirit or capture (provisional, owner to confirm). Minions drain only by contact (see the contact rule above). Health is never touched in the sky ([NO-HARM](NO-HARM.md)).

## The rule

The player cannot die in the sky (owner, 2026-11-03): a capture takes one practice; spirit at zero sends the player back to the Roots, floor 0 (issue #387). Spirit is a number out of 100, and each drain a number on that scale (owner, 2026-11-05). The owner accepts the proposed drain amounts for now, to adjust later.

**Decided (owner, 2026-12-05, issue #387; final).**
1. The fall takes half of everything carried, rounded up (the 2026-12-01 rule above, as built). The issue's earlier proposal of half of the practices only, rounded down, is superseded.
2. A guardian's practices are never lost: not in the fall, and not to a capture.
3. Spirit at zero sends the player to floor 0, the roots, through the existing `sendUnderground` path.

## Not built

- The art gate's colour-blindness and fog captures of the ring are not taken (see [guardians](../guardians/README.md), the shared gaps).
- What a captured practice looks like as it is taken, beyond the deity's own toast, is not designed.

Code: `src/sky/laws/spirit.ts` (`SpiritLaw`, `DRAIN_GAP` 6 s, `DRAIN_CALM` 1 s, `UNDERGROUND_FLOORS`), the host verbs (`drainSpirit`, `takeRandomPractice`, `sendUnderground`) in `src/game/game.ts`, where `Game.loseHalf` takes the fall's loss and `rechargeSpiritAtRoots` checks the actual occupied room in the dungeon on a live frame, and the zero-spirit fall is owed at most once until replenishment; the loss's choice in `src/items/fall-loss.ts`, the pool's give-back in `src/items/pool.ts` (`ItemPools.giveBack`); the ring in `src/render/spirit-ring.ts` and `index.html` (`.spirit-ring`); tests in `tests/sky-spirit.test.ts`, `tests/spirit-fall-loss.test.ts` (the fall and the capture's guardian rule) and `tests/fall-loss.test.ts`.
