# 01L · motion and motes

[Up](README.md) · [Model catalogue](CATALOGUE.md) · [Tracking issue](https://github.com/yeagob/sotano/issues/1259)

The owner asked on 2026-12-24 for a second pass over every approved model: animations with the personality of its new look, and motes of its own. Particles stay at the bare minimum and performance must not suffer. Bosses matter most.

## Rules

- **Visual only.** Never change a hitbox, damage, reach, timing, state or number. Give a real attack its gesture: the ruler can come down when the Old Rule strikes. A new attack needs the owner's decision first.
- **One idea per being.** Prefer a gesture that says what it means to constant wobble. Rest, wind-up, strike and recovery should each read. The telegraph stays the clearest signal.
- **Every attacker announces its attack (owner, 2026-12-24).** Just before it strikes, a projection or boss makes a wind-up gesture of its own, tied to the real telegraph of each of its attacks. The player should learn to read it: anticipation, then the strike. The game keeps its swell as an extra warning; only the viewer leaves it out.
- **Motes of its own.** Choose colour, size, path and rhythm for that being. Zero is a valid answer. They never look like an attack, a pickup or the player's light: no attack red or yellow, no `light.*` on a hostile being. See the particle rulings in [DECISIONS](../DECISIONS.md).
- **Cost.** At most two extra draw calls for a being and three for a boss. The rig caps motes at 5 a second for a being, 14 for a boss and 40 for the room, each up to 1.4 seconds. Nothing moves past 30 blocks or sheds motes past 20. Reduced motion turns motes off.
- **No clipping.** Check each joint at its extremes and half way, in the three tiers. Feet stay on the floor.

## How it works

`src/render/rig.ts` runs one function per frame for each being near the player. `src/content/bosses/furnace-light.ts` is the worked example.

- `joints` in the definition names each moving group and its pivot, in blocks. A part joins with `joint: 'name'` and keeps its authored position. All plain parts of a joint share one draw.
- `motion` receives the rig. Each frame starts from rest, then `turn`, `shift` (texels) and `grow` pose a joint, `wave` and `every` give rhythm, and `mote` sheds one particle from a joint.
- The rig carries `state`, `stage`, `move`, `act`, `pulse`, `speed`, `health` and `flash` from the live enemy.
- When an attack leaves no trace in those fields, its behaviour may write a visual-only number in `enemy.signs`, which the rig reads as `rig.signs`.
- The viewer runs the same function. An entry's `pose` can return an object with those fields to show a real attack.
- **The Action button plays the main gesture.** It calls `pose` with `action` true and `t` from zero. The wind-up starts within 0.2 seconds, then strike and recovery, in a loop of at most three seconds. Beings of the imagination have one too. The viewer leaves out the telegraph's swell, because the owner found it hid the gesture, so the gesture must read on its own.

## Faces and moods

Owner playtest #1279: Beings of Imagination use an explicit positive-intention joy mood (raised cheeks and upward-arched smiling eyes) instead of the projection's touched/sad face. A negative intention that harms them sets hurt and replaces joy; non-intention flashes cannot trigger anger. Repeated positive hits reset joy even at full health and maximum size. No new body stunts; existing joint motions are preserved. Wonder's previously static dark eyes are registered with the shared face rig; its original two catchlights follow their eyelids (two extra small draw calls, unchanged silhouette). Each eye has one additional horizontal midpoint (8 extra triangles, no extra draw call) for the arch; all creature model budgets remain under 250 triangles. The viewer offers a Happy preview for beings.

The owner asked on 2026-12-24 for expressive eyes: they blink, look about calmly, and the face changes at key moments. `src/render/face.ts` does it for every 01L model with eyes, by reshaping the eyes it already has, at no extra draw call. The bar is the being's life: harm drains it to 0, love fills it to 1, and it starts at 0.5.

| Mood | When | Eyes by default |
|---|---|---|
| `calm` | Nothing is happening | Blink about every 4 seconds, look to one side now and then |
| `attack` | The telegraph of a real attack | Fixed on the player, lids narrow and slant |
| `hurt` | 0.45 seconds after harm | A squint |
| `touched` | 0.8 seconds after love | Wide and surprised, then a slow blink |
| `furious` | Bar under 0.25 | Hard slant, restless glances, few blinks |
| `soft` | Bar over 0.75, almost a friend | Relaxed lids, slow blinks |
| `friend` | It is an ally | A smile from the lower lid |
| `afraid` | A peaceful being badly hurt | Wide, raised inwards, quick glances |

- **Personality:** a definition's `face` sets its own `blink` and `glance` seconds, `reach` and any mood's shape. Inertia should be slow, Panic restless.
- **More than eyes:** `motion` reads `rig.mood`, `rig.hurt` and `rig.touched` to move brows, mouths, hands or posture, and can call `rig.look`, `rig.express` and `rig.blink`. Every boss should show each mood with its face or body, and so should any projection with a face.
- **What counts as an eye:** glowing parts named `tell`, `eye` or `core`. Set `eye: false` on a light that is not one and `eye: true` on an unnamed eye. A look stays inside the dark socket around the eye.
- The viewer's mood menu shows them all.

## Records

Four lanes, each with its own IDs, so no two agents touch the same files:

| Lane | Takes |
|---|---|
| Bosses A | `old-rule`, `grudge`, `furnace`, `resistance`, `inertia`, then `hoard` and `impostor` |
| Bosses B | `insatiable`, `downpour`, `overwhelm`, `threshold-guardian`, `verdict`, then `many-faces` and `shadow`, then projections from the end of the list |
| Beings | The thirteen beings in order, then projections from the middle of the list |
| Projections | The projections in order |

From 2026-12-24 each lane also gives faces and moods to every ID it already moved, without a new state in the table.

Set In progress and push that row alone before you start. States: Waits for its model → Free → In progress → Awaiting owner → Approved.

| ID | Name | Family | State | Motion and motes |
|---|---|---|---|---|
| `resistance` | Resistencia | Boss | Awaiting owner | The lintel lifts and the lock turns, then both slam on the strike. Plaster |
| `inertia` | Inercia | Boss | Awaiting owner | Sprout and moss lag as it rolls and whip forward as it stops. One leaf |
| `insatiable` | El Insaciable | Boss | Awaiting owner | The jaw gapes as it breathes in and snaps shut. Crumbs fly in |
| `downpour` | El Aguacero | Boss | Awaiting owner | The cloud swells and wrings itself out. Fine drops |
| `hoard` | El Acaparador | Boss | Awaiting owner | Hugs its freight, which rattles, and bursts open. Splinters |
| `overwhelm` | Desbordar | Boss | Awaiting owner | The crest rears and breaks over its eyes, the paper boat lurches. Foam |
| `threshold-guardian` | El Guardián del Umbral | Boss | Awaiting owner | The palm thrusts forward to say stop as the portcullis drops. Stone dust |
| `grudge` | El Rencor | Boss | Awaiting owner | The blades work loose, shoot out as it erupts and fall back. Clods of mud |
| `old-rule` | La Vieja Regla | Boss | Awaiting owner | The ruler rises and knocks the floor as the ring lands. Chalk dust |
| `verdict` | El Veredicto | Boss | Awaiting owner | The gavel rises and lands as the sentence goes out. Scraps of paper |
| `furnace` | El Horno | Boss | Awaiting owner | The door clamps and bursts open, the needle climbs, the chimney coughs. Ash |
| `impostor` | El Impostor | Boss | Awaiting owner | Its false smile stretches, then flips into a frown. Pale flakes |
| `many-faces` | Muchas Caras | Boss | Awaiting owner | Gathers and spins its masks, then flings them out. Purple flakes |
| `shadow` | La Sombra | Boss | Awaiting owner | The shadow coils and strikes on its own, the hood nods with each shot. Cold wisps |
| `chirper` | Grillo de sótano | Imagination | Awaiting owner | Stops to listen, antennae up and tilted. A thin pale green spark |
| `mossling` | Musguito | Imagination | Awaiting owner | Snores: cap and tassel rise and fall. One slow spore |
| `rootling` | Raicilla | Imagination | Awaiting owner | Turns its nose and sniffs three times, each side in turn. A crumb of soil |
| `wonder` | Maravilla | Imagination | Awaiting owner | Glides on slow rear wings and flutters as it flees. A paper mote |
| `delver` | Excavador | Imagination | Awaiting owner | Tips its earthen cap in greeting. A blade of grass |
| `leafling` | Hojita de luz | Imagination | Awaiting owner | Lifts the leaf over its eye, peeks and hides again. A drop of dew |
| `star-mite` | Ácaro estelar | Imagination | Awaiting owner | Its constellation turns once over its back. A short pale trail |
| `bubbler` | Burbujeador | Imagination | Awaiting owner | Breathes its bubble up, lets it go and starts another. The bubble |
| `ferryback` | Llevadora | Imagination | Awaiting owner | Signals with its lantern. A fleck of foam as it swims |
| `drifter` | Flotador | Imagination | Awaiting owner | Catches a gust: tail up, wing tips beating. A thread of air |
| `inkmite` | Ácaro de tinta | Imagination | In progress |  |
| `cinderwalker` | Caminaceniza | Imagination | In progress |  |
| `huddler` | Apiñado | Imagination | In progress |  |
| `distraction` | Distracción | Projection | Awaiting owner | Its crystals glance about, open, fold into the dart and hang limp. A violet fleck |
| `autopilot` | Piloto automático | Projection | Awaiting owner | The key on its back winds itself, then spins free in the charge. Metal streaks |
| `avoidance` | Evitación | Projection | Awaiting owner | The lid lifts to aim and slams on its own shot. Two chips of shell |
| `craving` | Ansia | Projection | Awaiting owner | The jaw gapes with each pull and snaps shut on nothing. No motes |
| `critic` | Crítico interior | Projection | Awaiting owner | The quill rises, then slashes across its pages. A torn scrap |
| `doubt` | Duda | Projection | Awaiting owner | The question mark rocks yes and no, falls forward and sags. One pebble |
| `impulse` | Impulso | Projection | Awaiting owner | The bolt is held down trembling, then whips up as the coil shoots. Two sparks |
| `panic` | Pánico | Projection | Awaiting owner | Its seam splits open in three jumps. Popped stitches |
| `procrastination` | Procrastinación | Projection | Awaiting owner | Opens its eyes and heaves the pile, then dozes. A sleepy puff |
| `procrastination-b` | Excusa | Projection | Awaiting owner | The same heave with its smaller pile. No motes |
| `procrastination-c` | Excusa menor | Projection | Awaiting owner | Hides under its flap, which flies open as it flees. No motes |
| `alarm` | Alarma | Projection | In progress |  |
| `comparison` | Comparación | Projection | In progress |  |
| `gloom` | Desánimo | Projection | In progress |  |
| `margin` | El margen | Projection | In progress |  |
| `perfectionism` | Perfeccionismo | Projection | Awaiting owner | Plates bristle row by row and it raises its rule. Broken plates fall. No motes |
| `resentment` | Resentimiento | Projection | In progress |  |
| `rumination` | Rumiación | Projection | Free |  |
| `scarcity` | Escasez | Projection | Free |  |
| `second-guessing` | Inseguridad | Projection | Free |  |
| `undertow` | Agobio | Projection | Free |  |
| `noise` | Ruido | Projection | Free |  |
| `backlog` | Diógenes | Projection | Free |  |
| `dogma` | Dogma | Projection | Free |  |
| `reactivity` | Reactividad | Projection | Free |  |
| `shoulds` | Los debería | Projection | Free |  |
| `sulk` | Enfurruñamiento | Projection | Free |  |
| `dread` | Pavor | Projection | Free |  |
| `not-yet` | Nunca es suficiente | Projection | Free |  |
| `paralysis` | Parálisis | Projection | Free |  |
| `tribunal` | El tribunal | Projection | Free |  |
| `burnout` | Agotamiento | Projection | Free |  |
| `hall-of-mirrors` | La sala de los espejos | Projection | Free |  |
| `pretence` | Fingimiento | Projection | Free |  |
| `shortcut` | La salida fácil | Projection | Awaiting owner | The door slams, rattles and bursts open with the ring. Dust |
| `spark` | Sobresalto | Projection | Awaiting owner | Bristles and tail snap upright and drop with the spark. Tiny sparks |
| `cynicism` | Cinismo | Projection | Awaiting owner | The snuffer lifts, shows the ember and presses down. A thread of smoke |
| `isolation` | Aislamiento | Projection | Free |  |
| `numbness` | Apatía | Projection | Free |  |
| `what-if` | ¿Y si sale mal? | Projection | Free |  |
