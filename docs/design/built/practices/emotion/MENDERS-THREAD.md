# Listening to the Heart

Up: [Emotion folder](README.md) · [all practices](../README.md)

The Mender gives the Covenant's Thread as an inventory practice, promised and protected from loss. It appears only from the Mender, never in the general pools or as an uncollected reflection. After it is held, the Twinning Draught can duplicate it (owner, 23 December 2026). Its stable id remains `menders-thread`.

Each copy adds a heart container, fills the container actually gained and heals one further heart. The first adds 0.5 seconds of invulnerability; subsequent copies add 0.25 seconds each, subject to normal stat limits. At the 15-container cap no extra container is created; one heart is healed. Healing happens once on gain, never on restore. Chakra: Heart; body: emotional; tier 3.

Code: `src/content/items/menders-thread.ts`, `src/items/pool.ts`; tests: `tests/menders-thread.test.ts`.
