# Controls, as the player meets them

The actions the player has, what each one does in the world, and nothing about which key or button triggers it.

Part of [the player](README.md).

## What the player can do

- **Move** walks you around. In water it wades or swims.
- **Look** turns your view and aims your intentions. Its sensitivity is set in Options, Controls. On touch and gamepad an aim assist slows the view over a projection and turns a near miss toward it ([input](../../../architecture/input/README.md)).
- **Jump** jumps. With the auto-jump on (Options, Controls), walking straight into a block jumps too ([MOVEMENT.md](MOVEMENT.md)). In water it swims up, and at the surface it lifts you out.
- **Cast** fires intentions while held. A weapon that replaces the intention charges while held and fires when released ([intentions](../intentions/README.md)).
- **Place** puts the top block of your hand on the face you aim at. If there is no face in reach to place it on, it throws the block instead; a face whose cell takes no block (a doorway) is refused with a sound, and it is never thrown. Never thrown because you are in the way: you end up on top of the block, or are pushed back when there is no room ([PLACING.md](../blocks/PLACING.md)); on touch, a tap places on the block under the tap and a tap with nothing to place on is refused.
- **Throw** throws the top block or part of your hand forward.
- **Bomb** drops a fused bomb at your feet ([BOMBS.md](../blocks/BOMBS.md)).
- **Polarity** switches the loaded intention between positive and negative ([POLARITY.md](../intentions/POLARITY.md)).
- **Inventory** opens the screen. It has two tabs, Menu and Practices. The world stops while it is open.
- **Pause** opens the menu. The world stops.
- **Restart** starts a new run at once. See [DEATH.md](DEATH.md).
- **Confirm** dismisses an information banner, and confirms on the death screen and in the way-down window.
- **Navigate** moves through the practices screen and the way-down window; **Back** closes them.

The menu's Continue, Save to file and Load from file (issue #504) are menu buttons: the mouse, a tap, Tab and Enter, and the pad's Navigate and Confirm reach them like the others. Load from file opens the system's own file picker; a player on a gamepad alone may need the system's pointer or keyboard to choose the file there.

## The rule behind it

Every action is defined once and every device reaches it. The three control schemes, keyboard and mouse, gamepad and touch in landscape, all ship complete, so a player can switch device at any time and keep playing. The design text settled this as a decision ([first draft, section 13, question 7](../README.md)).

The device mapping, the contexts in which each action is live, and the words shown for each device are in [the input document](../../../architecture/input/README.md).

## The controls list

The pause card lists the controls the player has. The basic controls always show: moving, looking, jumping, casting, polarity, picking up, placing, throwing, drinking, dropping a bomb, doors, choosing carried items, the practices tab, a new run and the menu. A control that needs a practice, a potion or the star map shows only once the player has it: running, crouching, dashing, the recipe book, the miracle and the star map. No row says that a control is missing. The list is the same on every device (issue #349).
