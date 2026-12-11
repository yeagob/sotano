# Audio (not built)

Up: [not-built feel](README.md)

Status: proposal (issue #217 listed these; sound pass 2 built the rest, see [AUDIO](../../built/feel/AUDIO.md))

The sound effects that the game still lacks after sound pass 2. Every one is synthesised in code like the built cues, keeps to the built voice budget, draws its variation from the sound stream (`soundFx`), and goes through the effects bus so the player's mute reaches it.

## Element loops

Water, lava and fire would each have a continuous, quiet loop while one is close: water a low, moving wash, lava a slow bubbling under a deep hum, fire a crackle over a soft roar. One loop per element at most, placed at the nearest cell of that element and faded in and out with distance, never one per cell. The pass did not build them because the game has no cheap way yet to find the nearest element cell every frame: reading the element simulation around the player each frame would cost more than the budget allows. A build would need the element simulation to keep a short list of active cells near the player.

## Ambience per floor

A subtle layer per floor: peaceful in the Roots, darker and more complex in the deeper circles, nothing in the silence at the bottom. It would be a slow, quiet bed under the effects, on the effects bus. Open: whether this belongs to the effects or to the music, which has its own bus.

## Creatures: movement and interaction

The creatures' idle calls are built. Their steps, their flight and a sound when the player touches or feeds one are not: they would follow the same near-voice scheduler as the calls.

## Swimming and ducking

The game-feel pass built the splash, the way out of the water and the retrigger rule. Two ideas it left out:

- **Swim strokes.** A soft stroke of water each time the player swims up (Space under water). There is no stroke event today, only a held key.
- **Ducking under a big impact.** A blast, a long-fall splash or a boss strike would lower the rest of the effects for a moment so it stands out. The master's level is eased every frame toward the world's volume (the silence), so a duck would need its own gain after it, not a change to that ease.

## Inventory

A slot switch, an item comparison and a sound when the inventory opens and closes. The menu sounds (a move between tabs, a confirmation, a step back, a toggle) and the synergy sound are built.

## The lion's own voice

The sky's lion speaks with the game's spatial cues (a windup, a ring, a pull). Its own roar and purr wait for a dedicated voice, as its sound part says.

## Decided against

- **Volume sliders.** The owner decided that the only sound options are the two mute switches (music and effects). No sliders for effects, ambience or meditation.

## Open questions

- Should the ambience per floor be an effect or part of the music?
- Should the meditation path's sounds outside the Sanctuary (the ascent's blocks, a friend's chime) follow the effects mute? See [AUDIO](../../built/feel/AUDIO.md), open questions.
