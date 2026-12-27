### #1283 — The bestiary shows only what you have really seen

- **Seen for real (src/game/true-sight.ts)**: a being unlocks in the bestiary when it comes into your view, not when its floor wakes. What you had already discovered stays unlocked. The percentage and the achievements do not change.
- **Card buttons do not shoot (src/game/hud.ts)**: pressing Continue listening with the Elder, or any button of a Presence's card, no longer fires your intention.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required. The save gains one optional field, `seen`; an older build ignores it.
