# The photo wall and the Instant Camera

Up: [the Roots](README.md) · Status: built (issue #355), waits for the owner's acceptance. The practice itself is [INSTANT-CAMERA](../../practices/mind/INSTANT-CAMERA.md).

From mastery level 7 the Roots give the **Instant Camera**. Each time the player pays a toll to go down, below the Roots, the view turns into a square camera for one photo. The photos are kept between runs and hang on a **photo wall** in the start room, to the right of the page panel the player faces on waking. At most 24 photos hang there; the menu shows them and lets the player enlarge one or delete it for ever. Filling the wall unlocks one achievement.

## 1. The practice and where it lies

- `instant-camera` (`src/content/items/instantcamera.ts`), quality 1, path Mind, no stats. Named "Instant Camera" (Spanish "Cámara instantánea"), not after a brand: the items skill keeps trademarks out of names.
- **From no pool**: `pools: { roots: 1 }`, so it is never drawn by a chest, a pedestal, a vault or a boss reward, and the Shadow's mirror skips it (`loot`, SHADOW.md).
- **Where**: it floats, with no pedestal, over tile (2, 4) of the start room (`roots-hall`), on the approach to the west door (`POLAROID_SPOT`, `polaroidSpot` in `src/game/polaroid.ts`). No generated thing takes that tile, in the teaching or the easy layout, at any level (`tests/polaroid.test.ts`).
- **When**: every run whose mastery level is 7 or more (`polaroidGranted`, `POLAROID_AT`). It is laid by the game after floor 0 is built (`placePolaroid` in `src/game/game.ts`), after the Roots' call, so the call never flies it to the player, and it draws nothing from the seed: floor 0's generation, `GEN_VERSION` and every seed pin are unchanged. It is not a step of the mastery table ([REWARDS](REWARDS.md)): that table keeps one named step per level.

## 2. Photo mode

- **The toll**: when a toll is paid and the hole opens on floors 1 and deeper, photo mode turns on by itself, if the camera is held, the wall has room and this floor's photo is not yet taken (`tollOpensPhoto`). On the Roots (floor 0) it never does. The camera comes up once the block-break effects have settled (issue #1090), and it still comes up if the player falls through the hole before that: it then shows the floor it was paid on.
- **The photo key**: P (keyboard, in play), RB on the pause card (gamepad: every pad button is taken in play) and the "Take this floor's photo" button on the pause card or the menu tab (touch, and any device by click). It opens photo mode once per floor. Each time the player changes zone, the floor's photo is given back: one more may be taken there (`rechargeOnZoneChange`, issue #899). The zone is the place the body is in: its realm (the dungeon, the sky, the dimension, the Ego realm) and, in the dungeon's outer world, its outer zone (`exteriorMapZone`: the desert, the ice, the mountain, the port or the open land). A teleport to a checkpoint, a portal, the test bench or a realm change counts too, as long as it lands in another zone. Staying in one zone recharges nothing. Teleports within one zone, and floor changes below the Roots, recharge nothing: each floor already has its own photo. The camera's charge light (see [HUD](../../feel/HUD.md)) is lit while the floor's photo can still be taken. A second press puts the camera away without a photo. Refused with a toast when this floor's photo is taken ("This floor's photo is taken.") or the wall is full ("The photo wall is full.").
- **The view**: a 1:1 first-person camera. The screen keeps the game's field of view; a square of `min(width, height)` in the middle stays clear and the rest is masked dark, with corner marks and a one-line hint (the **Viewfinder**, `#viewfinder`, the popups skill). The hand, the crosshair, the status and the corner HUD hide; the player can still look around, but does not move. The world holds still while the viewfinder is up, as it does while Kairos stops time: no projection, element or timer moves, so a photo is never paid for with a hit.
- **The zoom** (issue #499): the wheel, + and - (or =), the d-pad's up and down, and a pinch of two fingers on the right side bring the view closer or farther, a quarter a step, from 1 to 4 times the player's own view (`ZOOM_STEP`, `ZOOM_MIN`, `ZOOM_MAX`, `zoomedFov` in `src/game/polaroid.ts`). The zoom is kept while the camera is out and starts again at 1 each time it opens. While the camera is out the wheel does not switch the carried item, the d-pad's down does not open the recipe book, and two fingers that pinch do not turn the view. The zoom is not kept between photos.
- **The shutter** is the cast action: left click, RT, the bead of light. One press takes one photo (the cast that press would make is suppressed), closes photo mode, flashes the screen in `bone.paper`, plays the shutter and shows "The photo hangs on the Roots wall."
- **When the wall is full** the camera never opens: neither the toll nor the key.

## 3. The photo

- Taken once the block-break effects alive at the press have ended, with a cap of 1.0 s of game time after the press (issue #1090, `src/game/photo-wait.ts`), so the hole stays and the effects are gone; the sound, the flash and the toast stay at the press. The automatic camera of a toll hole waits the same way. The camera is the press's pose (its bob, its shake and its zoom), with a square aspect and the field of the square of the view the viewfinder shows (`photoFov`: the same field in landscape, narrower in portrait), to a native 640 × 640 target, read back and kept as a JPEG data URL (`capturePhoto`, `src/render/photo-capture.ts`). Encoding starts at quality 0.88 and increases compression only as needed to fit 88 KiB of data URL per new photo, never reducing its dimensions. Older photos are left at their original resolution and encoding (#573). What the photo shows is what the clear square of the viewfinder showed when the shutter was pressed.
- Each photo keeps its id, its slot on the wall, its floor and its time.

## 4. The cache

- `localStorage` key `the-roots.photos`, JSON version 1: `{ v: 1, photos: [{ id, slot, floor, at, src }] }` (`PhotoAlbum`, `parsePhotos`, `serializePhotos`). It is its own key, apart from the save record ([SAVE](../../progression/SAVE.md)), so a large cache never risks the achievements.
- Kept across runs and reloads. At most 24 photos; a bad entry, a repeated slot or id, or a source that is not an image is dropped on reading.
- The sandbox never takes a photo and never writes the cache.

## 5. The wall in the Roots

- On the **south wall of the start room**, the wall the player faces at spawn, centred at `x0 + 2.0`, `y0 + 2.5`, `z0 + 6.98`, 3.7 × 2.9 blocks, facing north (`PHOTO_BOARD`, `photoBoardMount`). Its look is the tutorial panels' projected sheet (a hologram from a seed of light, `holoSheet` in `src/render/panel-holo.ts`, since 2026-12-08, issue #601): the prints are shown through the sheet, and the empty slab shows the wall faintly through it. The page panel of that wall hangs at `x0 + 11.0`: on the screen the photo wall is to its **right**, in the free part of the wall, without overlapping it or moving it. The map of the seven paths (issue #362) is on the back (north) wall, to the right of the page number, and appears path by path as the path achievements unlock ([chakras](../../practices/chakras/README.md#where-the-player-sees-them)).
- It appears only once the first photo exists, and hides with the wall when a block behind it breaks, as a panel does.
- A grid of 6 columns by 4 rows. Photos **fill the sides first**: the outer columns, then inward (columns 0, 5, 1, 4, 2, 3), each column top to bottom (`slotOrder`). A deleted photo frees its slot, and the next photo takes the first free slot in that order.
- Each photo is a print: the image on a `bone.paper` border with a wider bottom edge, a small seeded tilt, a shadow and a gold pin (`carvePhotoBoard`, `src/render/photo-board.ts`), on a limestone slab like the panels'. A print is 1.5 times the size it was (`PRINT_SCALE`, #500): neighbours overlap a little, and the print drawn last is on top.
- **A positive intention on the wall opens the photos tab with the nearest photo selected** (#500, #529): the shot must come from in front of the board and meet the board's own block. The print under the point it hits opens (`printAt`, top print wins); a point on the margin or in a gap takes the print whose centre is nearest (`nearestPrint`, `boardPx`). The grid opens with that photo selected, not enlarged (`Hud.openWallGrid`). Nothing is deleted. Back from the grid returns to play.
- **A negative intention never damages the board** (`Game.intentHitsBlock`): its blocks refuse it as the kitchen's do, so the board stays, the prints stay, and the wall does not hide. The shot still stops at the board's face, as it stops at any block it does not break; no print opens and nothing is deleted.

## 6. The menu

- The **menu tab** shows a strip of the photos under the tagline ("Your photos"), shown only while the cache holds one; it opens the photos tab.
- The **photos tab** of the screen ("The photo wall", "n of 24 photos") draws the wall's grid. The arrows, the d-pad or the stick move the selection.
- **The good intention enlarges** a photo: a click, Enter, A or a tap. The enlarged photo is **full-screen** (issue #529): the photo fills the largest square in the space above a bottom bar, on a dark backdrop that covers the screen. The paper border scales with the print, not the window, and the controls wrap on narrow screens without cropping the photograph (#565). It is the photos tab in a full-screen mode, not the browser's Fullscreen API. From play, a positive intention on the wall opens the grid with the nearest photo selected (§5); Enter or A on it enlarges it.
- **Zoom and pan** (enlarged only): zoom 1 to 3, starting at 1 for each photo. The wheel zooms by 1.15 a notch about the cursor; a drag pans when zoomed; a double click toggles 1 and 2 about the point. + and - (and the pad's RT and LT, held to repeat) step 0.5 about the centre; the arrows and the d-pad pan a tenth of the window a press. On touch, a pinch zooms about the fingers, one finger pans, a double tap toggles, and the + and - buttons serve players who cannot pinch. The pan never shows an empty edge; at zoom 1 it is 0. The photo keeps its paper border at every zoom.
- **Share and download** (enlarged only, the Share and Download buttons, S and D, RB and LB; issue #529): Download saves `the-roots-floor-{floor}-{id}.jpg` to the downloads and says "The photo is in your downloads." Share, in order: the system sheet with the photo as a JPEG and the game's name and link; else the clipboard as a PNG ("The photo is copied."); else a download with "This browser cannot share it; the photo is in your downloads." A cancel of the sheet is silent. Only the player's press shares. The sharing helper is `src/game/photo-share.ts`; #486 extends it.
- **Closing**: only Back (the button, Esc, B), or the X in the corner. Back from the enlarged photo returns to the grid; Back from the grid returns to play. A click on the backdrop, and Enter on the enlarged photo, do not close it (Enter toggles the zoom). The enlarged photo has Share, Download, "Delete for ever" and Back.
- **The bad intention deletes** it for ever: a right click, Delete or Backspace, X, or the "Delete for ever" button. There is no confirmation and no undo. It plays `sfx3.photoGone` and shows "The photo is gone for ever."; the selection moves to the next photo.

## 7. Sound

| Event | Sound |
|---|---|
| The shutter | `sfx3.shutter` (feedback): a high click, two square clacks, a low knock, the whir of the print |
| A photo deleted | `sfx3.photoGone` (ui): a tick, a falling tone, a breath |
| Photo mode opens (toll or key), the camera put away | silent by decision: the toll and the key already make their own sound, and the viewfinder is a quiet moment |
| A zoom step (wheel, keys, d-pad, pinch) | silent by decision: the view itself moves, and a tick on every wheel notch would ring through a zoom |
| A photo downloaded, or shared | `sfxUi.play('confirm')`, the menu's confirm sound (#529) |
| A photo enlarged or closed | the menu's own sounds |
| The wall full | the achievement's fanfare |

Music: no special moment. The floor's music goes on.

## 8. The achievement

`photos.panel.full`, "Good memories" ("Buenos recuerdos"): fill the photo wall, 24 photos. The event `photoPanelFull` is emitted when a photo fills the last slot ([ACHIEVEMENTS](../../progression/ACHIEVEMENTS.md)). Deleting a photo later does not take it back.

## Code

`src/game/polaroid.ts` (the rules, the cache, the wall's geometry), `src/game/photos-view.ts` (the menu's markup), `src/game/photo-viewer.ts` (the zoom and pan, pure), `src/game/photo-share.ts` (the share and the file name, issue #529), `src/game/download.ts` (the shared download helper, also the save file's), `src/render/photo-board.ts` (`nearestPrint`), `src/render/photo-capture.ts`, `src/content/items/instantcamera.ts`, the photo branch of `src/game/game.ts` and `src/game/hud.ts`, `index.html` (`#photos`, `#photostrip`, `#phototake`, `#viewfinder`). Tests: `tests/polaroid.test.ts` (the rules, the zoom, the wall's geometry, the nearest print), `tests/photo-wall-intention.test.ts` (a shot on the wall in a real Game), `tests/photo-viewer.test.ts` (zoom and pan), `tests/photo-share.test.ts` (the share order and outcomes) and `tests/photos-view.test.ts` (the enlarged markup and its words).
