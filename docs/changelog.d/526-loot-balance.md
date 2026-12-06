### #526 - Balance potions and meals in chests and crates

- **Chest rewards (src/game/chest-draws.ts)**: Free-standing chests now have a 10% chance to give a potion or a meal; more expensive locks raise those odds if the chest gives no practice.
- **Crate rewards (src/content/tables/crates.ts)**: Eligible crate breaks have a 5% chance to give a potion or a meal as their base reward, replacing other drops where possible.

Issue: https://github.com/yeagob/sotano/issues/526

#### Deployment notes

No deployment action required. The generation version and save format are unchanged.
