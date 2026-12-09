### #185 - Friendly actors respond to intentions

- **Friendly intentions (src/entities/growth.ts)**: warm intentions reach and grow creatures and converted allies up to three times their original size, with a matching hitbox and clear feedback.
- **Creature harm (src/game/game.ts)**: player-caused harm can release a friendly creature; a converted projection turns hostile before it can be released.
- **Sky allies (src/sky/creatures/system.ts)**: converted guardians and minions grow with their hitboxes; hits flash visibly and safely push supported minions, without dealing damage or moving fixed guardians.

Issue: https://github.com/yeagob/sotano/issues/185

#### Deployment notes

No deployment action required.
