# HUD and screens

Up: [built feel](README.md)

What the player reads on screen, in the corners and on the screens that open over the world. The HUD is a DOM layer over the game, drawn in the cellar's slate style ([ART](ART.md)). Code: `src/game/hud.ts` and the markup in `index.html`.

## The corner

- **Hearts.** Each heart container is drawn in quarters, filled from the left. The container's full value is eight damage points, and each quarter is two. An invulnerable heart is steady and outlined, and never blinks. When one heart or less is left, the last heart beats (see [FEEDBACK](FEEDBACK.md)).
- **Spirit (in the sky only).** A thin line of light round the hearts row, between dark keylines, with a number out of 100: the spirit left. On the light deck it reads as a dark frame. See [SPIRIT](../sky/laws/SPIRIT.md).
- **Breath.** Eight bubbles, shown only while the breath is not full: under water, or while the breath comes back. The last bubble beats when two or fewer are left.
- **Bombs and keys.** Two counters, capped at 99. Keys and bombs cost no hand slot. When a count rises (a pickup, a drop, a reward) its counter grows to 1.5 times from its left edge, shakes once sideways, damped, and settles in 0.6 s, while up to 8 small square sparks in its colour (the bomb's polarity colour, gold for keys) fly out and fade in 0.5 s, so the eye goes there with the pickup sound (issue #1083). Using a bomb or spending a key does nothing, and the count set by a new run, a save load or the sandbox is only the baseline. Two pickups in a row restart it cleanly. Under the system's reduced-motion setting (the game has no motion option of its own) only the grow plays. The motion and the sparks are provisional art until the gallery gate. Code: `src/game/counter-pulse.ts`, `Hud.showCounter`, `Game.countersEpoch`, `.counter.pulse` in `index.html`.
- **Camera light (issue #899).** A dot of 5 pixels in the bottom-right corner, with no text, label or tooltip anywhere, so the game never explains it. It shows only while the Instant Camera is held, and it is hidden in photo mode so the view stays clear. Lit (bone) when the camera can take a photo on this floor; unlit (an outline) when the floor's photo is taken or the photo wall is full. Code: `Hud.cameraLed`, `cameraLedState` in `src/game/polaroid.ts`, `#camera-led` in `index.html`.
- **Hand slots.** The things you carry: two blocks (one per hand) by default; Second Brain adds one to what you carry and Letters from a Stoic adds three. A part takes a slot like a block. One of them is the **active** item: the next place, throw, drink, alembic or kitchen use takes it, and it is outlined in gold. Choose it with the mouse wheel, the D-pad, the number keys 1 to 9 or a tap on its slot; choosing moves nothing and uses nothing. Code: `Game.chooseCarried`, `Player.active`, `Player.removeAt`.
- **Polarity mark.** A static mark for the loaded intention: a filled circle for good, a ring for bad. The F key switches it, and a short tick sounds.
- **Boss bar.** The boss's name and its health ratio, shown underground while you are alive in the boss room and its boss is alive. It hides at once when you die (under the death screen too), when a reset makes the new world (R or respawn), when the boss falls, and when you leave its room; it shows again only when a fight resumes. A menu, the toll or the pause card leaves it as it is. In the sky the same bar shows a deity's hits.
- **Path chips.** A practice's path is shown as a chip: the path's colour, always with its glyph and its word.

## The minimap

A small map in the top right. Cleared rooms show in gold, the current room in the paper colour, unvisited rooms are faint, and the treasure, vault, boss and challenge rooms have their own marks. A floor label sits above it: the floor number and its circle's name, for example "Floor 3 · The rain". The map turns with the view.

- **One cell per room.** Every room is one cell, however big it is: the map tells how many rooms there are and how they join, never their size or shape.
- **The player is always on it.** Inside a room the arrow sits on the room's cell. Anywhere else on the floor (a doorway, a wall, the rock, a tunnel) it follows the body across the map, at about one map pixel per block. The arrow points where you look. It has a light border so it reads on the dark map: dark on the current room's paper cell, gold everywhere else. The map shows a border of rock around the rooms, so the arrow and the tunnels in the floor's outer rock stay on it.
- **On the surface the map travels.** Out in the grass round the giant tree the rooms of the Roots are the fixed grid under the ground, so the map becomes a window that moves with you. It starts centred on you and holds still while you walk inside it; it moves only when you come within a quarter of its size of an edge, so you always see the way ahead. The rooms you leave behind are cut off at its edge. A quick walk past the window (a teleport, a lift) centres it again. Four letters sit round the window, N at the top, S at the bottom, E on the right and W on the left (O in Spanish), so you can head back in any direction; the arrow shows the way you look. The window is the grid's own size, and the map does not show where you are going: the village is not on it yet. Code: `followView`, `gridPx`, `arrowPoints` in `src/game/minimap.ts`; `Hud.updateMap`, `Hud.mapCompass`; the letters are `map.north`…`map.west` in the catalogs. Tests: `tests/minimap.test.ts`.
- **Explored rooms stay.** The rooms you have been in stay on a floor's map for the whole run: going down a floor, digging into the next floor's band and climbing back, or walking into a room through a dug wall never clears them. A new run starts with empty maps.
- **Dug tunnels.** Every hole you dig that is more than 2 blocks tall (three dug blocks one above the other, still open) is drawn on the map of each floor whose band it reaches, as a light trail (`bone.dim`, at least 2 map pixels per block column), clearly lighter than the map's background. The trail follows the digging a few times a second; a hole you fill back in leaves the map. Blocks broken by bombs, fire and projections count too: the map shows the rock that is gone. Code: `src/game/minimap.ts` (`TunnelLog`, `mapPlace`), `Hud.updateMap`.

Both map views are uncharted when your eyes are underwater outside the initial region's terrain perimeter. The exterior chart returns above water; pools inside the initial region or dungeon keep their usual floor map (#1049).

## The round map

Above the ground the levels are round, so their map is round: one disc per level, seen from above, north up, in the same corner and on the same slate as the minimap, with the minimap's arrow for the player (gold with a light border, pointing where you look). It shows in every story of the giant tree (the four trunk stories, the six branches, the leaves and the stars above the crown) and on every floor of the sky (the arrival deck and the five guardians' halls). Totality's platforms have no map. Under the ground, and on the surface outside the trunk, the minimap of rooms shows instead; at the foot of the tree the round map takes over once you are inside the trunk's wall. Height alone never shows a story of the tree (issue #893): a high jump or a hill in the forest keeps the surface minimap, and a story's round map shows only within that story's reach (the trunk, the branches out to their balls, the crown, the stars' pads).

- **What a level is built of.** The floor you walk on is the minimap's visited-room grey; the trunk's wall is a ring of bough. The branches story draws the eight limbs out to their tips and the six balls of leaves; the leaves draw the crown's dotted outline over its floor of bark and the Leaves (a room of leaves framed in young leaves, its ring of starstone); the stars draw the disc round the last stair and every star pad (the last one with a point above it, as on the star map). A sky hall draws its places (ledges, branches, platforms) faint; the deck draws the trunk standing solid on its disc of cloud.
- **The ways.** The way up is a ring with a point above it (the stair to the next story, the sky's open way through the slab, the deck's foot well); the way you came up is the same ring, dim and without the point. A sky floor's way up that is still closed (its guardian not won) is a ring of brass with no point.
- **Sharp at any size.** The map is drawn at a whole multiple of its own map pixels: the shown width in screen pixels (the map size, and the pixel ratio of the screen), rounded up, at most four times (issue #872). The map stays crisp when its size is raised or on a high-density screen; its layout, colours and marks do not change. Code: `mapBackingScale` in `src/game/minimap.ts`, `Hud.sizeMapCanvas`. Tests: `tests/minimap.test.ts`.
- **Practices still waiting.** A branch's ball or the Leaves that still holds its practice carries the minimap's hollow gold diamond of the treasure room; it goes once the practice is taken.
- **Which level.** A column of small pips beside the disc counts the levels from the bottom (seven for the tree, six for the sky); yours is gold.
- **The player is always on it.** The arrow is at the body's place; beyond the map's reach it stays on the disc's edge, on the side where you are.

The round map draws no word: the label under it already names the place (the tree's zone, the sky's place). Code: `src/game/round-map.ts` (the model and its pixels), `Game.roundMap` (which map shows), `Hud.drawRound`. Look: [DECISIONS §10.2](../../../art/DECISIONS.md). Tested in `tests/round-map.test.ts`.

## Banners and toasts

- **Pickup banner.** When a practice is picked up, a banner shows its icon, its name, its quality in stars, its inspiration line, what it changed, and any new synergy. It stays until the player dismisses it, because information is never on a timer.
- **Toasts.** A short line at the top of the screen, for a notice such as a lock that gives way to a good question. A toast stays for 2.5 seconds.

## The toll window

Going down asks a price. The toll window lists what you carry (keys, bombs, hearts, blocks from the hand, and from the sixth level on, practices). You choose exactly the number the window asks for. The rule is in [MECHANICS](../story/MECHANICS-AND-METAPHOR.md#notes) and the levels documents. The window places a tray beside the player's belongings. Each chosen tile is marked with a tick and appears by name in the tray. Giving a base heart costs one whole red heart, even when its tile is partly filled, but keeps the base container; giving a bonus heart removes that layer whole without reducing base health. The preview states the health before and after the offering, and the primary action refuses a payment that would leave no health. Choosing or unchoosing a tile keeps the window's scroll where the player left it: the window is redrawn, and its scrolling parts (the card, the offering layout, the list of offerings) are put back at their offsets (#600).

When the toll asks for practices, a panel under the tray shows the name of the last practice selected and a paragraph with what it does: the same effect text as the pickup banner, in the player's language. It follows the cursor on every device (pointer, arrows, stick or tap), so a practice can be read before it is chosen. It keeps the last practice while the cursor is on the two decisions. The window has a fixed height, the tiles and the panel scroll on their own, and the tray shows the chosen practices as icons, so nothing moves under the pointer (#1470).

## The screen

The [interface map](INTERFACE.md) lists the title, pause, journal tabs and overlays. In play, Esc opens the pause menu and Tab opens Practices. On touch the tab button opens the pause menu. Menu, Practices and Star map share the tabs with Recipes and Photos when available.

- **Menu.** Play and Options appear on first entry. During a run the actions are Continue, New run and Options. The restart page explains the consequence and lets the player keep the run. The globe opens Language and the speaker opens the two remembered switches for music and effects. Options contains the device-specific controls list, graphics, run journal and credits.
- **Practices.** The inventory: every practice you hold as a tile, and the carried items in your hand above them (the same slots as the HUD's hand). The chosen practice opens below in three blocks, always in this order (issue #202): **the teaching** (a phrase that carries the practice into everyday life, two or three lines on how to live it, and its credit), **in the game** (its description and its effect, with the numbers) and **the stats** it changes (▲ up in gold, ▼ down in cold). Every practice has its teaching, in every language. The tab has the pixel finish of the achievement notice: the name in Pixelify Sans at 28 px, the title at 28 px, the block headings at 20 px. The pause card shows no inventory of its own; the inventory is one tap away on the same screen.

Opening the screen pauses the world on every device. Continue resumes play on touch.

## Graphics settings

Options opens the Graphics section. Its first setting is the **field of view**: how wide the world looks, from 70° to 100° in steps of 5, starting at 75°. The value shows in gold beside its name, and it changes the view at once, with a short tick that rises when the view widens and falls when it narrows. The choice is kept in the browser for the next session; a private window or blocked storage simply starts at 75° again.

It is set with the arrow keys or the mouse (drag the bar, or click − and +), the d-pad left and right on a pad, or a drag or a tap on − and + on a phone, and the line under the bar says how on the device in use. Only the world widens: the hands, the crosshair and the HUD stay where they are, and even at 100° the view never sees through a wall or a ceiling. Code: `src/game/settings.ts`, `Game.setFov`, `#graphics` in `index.html`.

Under the field of view is the **Brightness** bar (*Brillo*), from −50 % (50 % darker) to +50 % (50 % brighter) in steps of 5. It starts at 0 % on a desktop and at +15 % on a phone or tablet, until the player moves it; a saved value always wins. It lifts or lowers the room's ambient light, and above 0 % the torches, fires and practice lights give less light as the room gets brighter, switching off at +40 % ([LIGHTING](../../../art/LIGHTING.md) §3). It moves by the arrow keys, the d-pad, the − and + buttons, or a drag. Under the bar are four switches, all on by default: **Practice light**, **Intention light**, **Torch light** and **Light on objects** (*Luz de las prácticas*, *Luz de las intenciones*, *Luz de las antorchas*, *Luz sobre los objetos*). Torch light is the rooms' darkness and their torches' light below ground (and, with it, the player's own faint near light in the dark places, which no fire reaches: [LIGHTING](../../../art/LIGHTING.md) §5); Light on objects lets moving things (projections, the chest, pickups, loose cubes, the hands) take that light too, with no shadows ([LIGHTING](../../../art/LIGHTING.md) §3). The practices lying in the world give off their own colour, the good intentions in flight give off gold (a bad one gives none), a white bomb and its love explosion give off a burst of light, and the friends (allies, presences, peaceful creatures) give off a slight warm light under Practice light (DECISIONS §15.1). Each switch reads **On** or **Off** and is pressed the same way as the rest of the page: Enter, A or a tap. Off means no work for that kind in the frame. The choice is kept with the field of view. Code: `Game.updateDynamicLights`, `src/render/dynamic-lights.ts`.

**Adaptive quality** is on by default on every device. When play slows down it lowers one thing at a time: the decorations of the rooms, the giant tree and the castles with the sky, wind and decorative particles, or the render scale. It keeps a step only if play improves and gives it back after 15 smooth seconds. Auto starts on with Full as its maximum. The profile button cycles through Full, Balanced, Performance and Minimum. With Auto off the choice is fixed. The page shows the actual render scale and detail setting separately, including when the short side of the screen limits scaling. Only deliberate preference edits are stored.

## The seed

The seed is shown on the pause card, in the inventory and on the death screen. Clicking it copies a share link, and the copy is confirmed with a toast.

## The death screen

The screen fades to night, and the title says that you stopped dreaming. The line under it says what made you stop dreaming, and on which floor: the projection (for example, Panic made you stop dreaming), the element, or the practice by its name. In Spanish each projection has its own phrase with its article (`cause` in the catalogue), and a plural one takes a plural verb. Nothing on it says that you are awake ([the dream](../story/DREAM-OF-AWAKENING.md)). The screen also shows the practices you held and the seed, with a button to dream again. R starts a new run behind a short fade.

## Debug readout

A readout of the game state in the corner. It is off by default. F3 toggles it. It is in English on purpose, because it is for developers.

## Open questions

- The art record lists a house glyph among the minimap marks. The levels say there is no house on the surface, so the glyph should be checked. The owner decides whether the mark stays.
- The rest of the ledger's settings (shake, flashes, head bob, interface scale, reduced motion, skin tone) is not built ([ART-NOT-BUILT](../../not-built/feel/ART-NOT-BUILT.md)). The field of view, the brightness bar and the light switches are built, in the menu's Graphics section.

### Exterior landmarks

In the coastal village and the three outer castles, the corner minimap follows the player and shows a north-up 31 × 31 block slice of live collision at walking height. Walls and openings update as the world changes; reopening a saved game reads its restored terrain. Approaches select the same local map using the saved world’s actual biome, not its compass direction or the player’s height. Light pixels are supported walkable passages, muted pixels are blocked, and dark pixels have no support at this height (drop or open water). The player marker stays centered. Inside the giant tree, the expanded panel uses the current story; in the Sky it uses the deck or current hall, and Totality has no chart. The full-screen map uses the same local slice and does not reveal the locations of chests or practices.

### The way a guide opens (proposed, #1283)

A [guide among the Presences](../presences/HOMES.md#guides-a-way-to-somewhere-else) marks one place on the map, and one arrow with that place's name points to it on the corner map. The arrow uses the look of the Prescience compass and follows the newest place; earlier ones keep their mark. It ends on arrival, and then follows an earlier revealed place still unvisited, if there is one. The arrow shows everywhere above the Roots, the inside of the giant tree included; the marks show on the maps around the castles. Another mark too close to the followed one is not drawn. The names are `map.prescience.*` for the castles and `map.place.*` for the ten homes.

### Map size and close-up (issue #759)

The corner map starts at twice the previous desktop width. Graphics settings provide a 50–250% size slider on desktop and a 50–100% slider on touch (leaving room for touch controls), stored separately. Old settings use the new desktop default and the existing touch size. The corner map never zooms or shows the new loot marks.

The expanded menu map opens on the complete known view of the current level. Its +/− controls zoom independently of the corner size; in the dungeon the room arrows inspect any previously visited room, even one off-screen or unloaded (keyboard/D-pad: horizontal zoom, vertical room selection). From 200%, one mark per loot type highlights uncollected ground items in each explored room on that floor, with brighter marks for practices and exact type counts for the focused room. Room position and Continue use the same live logical pickup and visited-room records; markers do not depend on rendering, distance, current line of sight or whether a chest has rolled a hypothetical reward. Adjacent/only-charted rooms, unseen secrets, unopened containers, and other floors are not exposed. No changes to world generation, discovery or the save format.
