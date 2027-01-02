# Achievements

Up: [progression](README.md) · Status: built. The [numbered catalogue](../../../../src/content/achievements.ts) has 100 active definitions for 0.5.1 beta. The register is #363; earned historical badges keep their dates without filling a board slot.

An achievement is a moment the game recognises once and keeps for ever: the first time a boss is destroyed or turned to your side, a meditation sat three times, a first potion, a first meal, a page of the hidden book reached. Each one raises the Roots' [mastery level](MASTERY.md) by one and tells the player what the Roots gained.

## 1. Active achievements

Ids are stable: the save refers to them. Names follow `sotano-lore`: each names what the moment means, not the mechanic.

### Bosses: destroyed, and turned to your side (28)

Each boss has two achievements, independent of each other (owner, 2026-11-12):

- **Destroyed**: the boss's health reaches zero. Good intentions only fill a projection's bar and never harm it (`src/combat/polarity.ts`), so zero is always the work of harm: bad intentions, bombs, kicked or thrown blocks, weapons.
- **Turned to your side**: good intentions fill its bar to twice its life and it converts (`convert` in `src/game/game.ts`), staying in the room as an ally. Destroying and turning cost the same damage.

A player who only converts a boss gets only that boss's conversion achievement; holding both means doing each at least once, in different runs (a boss is overcome once per run). Every first time counts, several in one run too.

**The Shadow's own ending.** Standing still beside the Shadow for three seconds ends its fight (`src/content/bosses/shadow.ts` ends it through its behaviour, not through damage). The design counts it as **turning it to your side**, not as destroying it: its pattern wants "to be seen, and to come home", and the stillness ending is the game's integration of the Shadow, the opposite of breaking it. So `boss.shadow.converted` unlocks by a conversion or by the stillness ending, and `boss.shadow.destroyed` only by bringing its health to zero.

The event says how: `bossOvercome { boss, floor, how, mastery }` with `how` one of `destroyed`, `converted`, `stillness`, and `mastery` the level the run was carved with (section 2).

#### Destroyed (14)

| Id | Boss | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `boss.resistance.destroyed` | Resistance | The Work Begins | Empieza la obra | Destroy Resistance: bring its health to zero. | Destruye a la Resistencia: deja su salud a cero. |
| `boss.inertia.destroyed` | Inertia | The First Push | El primer empujón | Destroy Inertia: bring its health to zero. | Destruye a la Inercia: deja su salud a cero. |
| `boss.insatiable.destroyed` | The Insatiable | The Cup Breaks | La copa se rompe | Destroy the Insatiable: bring its health to zero. | Destruye al Insaciable: deja su salud a cero. |
| `boss.overwhelm.destroyed` | Overwhelm | One Wave at a Time | Ola a ola | Destroy Overwhelm: bring its health to zero. | Destruye a Desbordar: deja su salud a cero. |
| `boss.hoard.destroyed` | The Hoard | Open Hands | Manos abiertas | Destroy the Hoard: bring its health to zero. | Destruye al Acaparador: deja su salud a cero. |
| `boss.downpour.destroyed` | The Downpour | After the Rain | Después de la lluvia | Destroy the Downpour: bring its health to zero. | Destruye al Aguacero: deja su salud a cero. |
| `boss.threshold-guardian.destroyed` | The Threshold Guardian | Across the Threshold | Al otro lado del umbral | Destroy the Threshold Guardian: bring its health to zero. | Destruye al Guardián del Umbral: deja su salud a cero. |
| `boss.verdict.destroyed` | The Verdict | Free to Be Wrong | Libre para equivocarse | Destroy the Verdict: bring its health to zero. | Destruye al Veredicto: deja su salud a cero. |
| `boss.grudge.destroyed` | The Grudge | Letting Go | Soltar | Destroy the Grudge: bring its health to zero. | Destruye al Rencor: deja su salud a cero. |
| `boss.old-rule.destroyed` | The Old Rule | A Rule Outgrown | Una regla que se quedó pequeña | Destroy the Old Rule: bring its health to zero. | Destruye a la Vieja Regla: deja su salud a cero. |
| `boss.furnace.destroyed` | The Furnace | Already Enough | Ya es suficiente | Destroy the Furnace: bring its health to zero. | Destruye al Horno: deja su salud a cero. |
| `boss.impostor.destroyed` | The Impostor | Nothing to Hide | A cara descubierta | Destroy the Impostor: bring its health to zero. | Destruye al Impostor: deja su salud a cero. |
| `boss.many-faces.destroyed` | The Many Faces | One Face | Una sola cara | Destroy the Many Faces: bring its health to zero. | Destruye a Muchas Caras: deja su salud a cero. |
| `boss.shadow.destroyed` | The Shadow | Light on the Shadow | Luz sobre la sombra | Destroy the Shadow: bring its health to zero. | Destruye a la Sombra: deja su salud a cero. |

#### Turned to your side (14)

| Id | Boss | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `boss.resistance.converted` | Resistance | A Steady Door | Una puerta firme | Turn Resistance to your side with good intentions. | Pon a la Resistencia de tu lado con intenciones buenas. |
| `boss.inertia.converted` | Inertia | Rest, Not a Stop | Descanso, no parada | Turn Inertia to your side with good intentions. | Pon a la Inercia de tu lado con intenciones buenas. |
| `boss.insatiable.converted` | The Insatiable | Full Enough | La justa medida | Turn the Insatiable to your side with good intentions. | Pon al Insaciable de tu lado con intenciones buenas. |
| `boss.overwhelm.converted` | Overwhelm | A Tide That Holds | Una marea que sostiene | Turn Overwhelm to your side with good intentions. | Pon a Desbordar de tu lado con intenciones buenas. |
| `boss.hoard.converted` | The Hoard | Enough to Share | Bastante para compartir | Turn the Hoard to your side with good intentions. | Pon al Acaparador de tu lado con intenciones buenas. |
| `boss.downpour.converted` | The Downpour | Rain That Waters | Lluvia que riega | Turn the Downpour to your side with good intentions. | Pon al Aguacero de tu lado con intenciones buenas. |
| `boss.threshold-guardian.converted` | The Threshold Guardian | A Guide at the Edge | Un guía en el borde | Turn the Threshold Guardian to your side with good intentions. | Pon al Guardián del Umbral de tu lado con intenciones buenas. |
| `boss.verdict.converted` | The Verdict | A Fair Judge | Un juez justo | Turn the Verdict to your side with good intentions. | Pon al Veredicto de tu lado con intenciones buenas. |
| `boss.grudge.converted` | The Grudge | A Lighter Heart | Un corazón más ligero | Turn the Grudge to your side with good intentions. | Pon al Rencor de tu lado con intenciones buenas. |
| `boss.old-rule.converted` | The Old Rule | The Rule, Rewritten | La regla, reescrita | Turn the Old Rule to your side with good intentions. | Pon a la Vieja Regla de tu lado con intenciones buenas. |
| `boss.furnace.converted` | The Furnace | A Fire That Warms | Un fuego que abriga | Turn the Furnace to your side with good intentions. | Pon al Horno de tu lado con intenciones buenas. |
| `boss.impostor.converted` | The Impostor | You Belong Here | Este es tu sitio | Turn the Impostor to your side with good intentions. | Pon al Impostor de tu lado con intenciones buenas. |
| `boss.many-faces.converted` | The Many Faces | Loved as You Are | Que te quieran como eres | Turn the Many Faces to your side with good intentions. | Pon a Muchas Caras de tu lado con intenciones buenas. |
| `boss.shadow.converted` | The Shadow | Coming Home | Volver a casa | Turn the Shadow to your side, or stay still beside it until it comes home. | Pon a la Sombra de tu lado, o no te muevas de su lado hasta que vuelva a casa. |

Why these names: each answers the boss's pattern (`pattern` in its definition), once as the pattern broken and once as the pattern befriended. Resistance stops creative work: broken, the work begins; befriended, it is a door that holds steady. Inertia is rest that became a stop: pushed, it moves; befriended, it is rest again. The Insatiable wants to be full: its cup breaks, or it learns the right measure. Overwhelm is too much at once: taken a wave at a time, or a tide that holds you. The Hoard holds on to everything: open hands, or enough to share. The Downpour keeps the room grey: after the rain, or rain that waters. The Guardian keeps the edge of change: crossed, or a guide at the edge. The Verdict wants to be beyond reproach: free to be wrong, or a fair judge. The Grudge never wants to be hurt again: letting go, or a lighter heart. The Old Rule is a belief from childhood: outgrown, or rewritten. The Furnace wants to be enough: already enough, or a fire that warms instead of burning. The Impostor fears being found out: nothing to hide, or belonging. The Many Faces wants to be loved: one face, or loved as you are. The Shadow wants to be seen and to come home: light on it, or bringing it home.

### Beginning the Ascent

`climb.boss-current` is awarded the first time the player rides a converted dungeon boss’s current all the way to the previous floor. Opening the current without riding it, an incomplete ride, falling through the shaft, or traveling upward another way does not count. This is separate from the first surface arrival. It occupies the numbered slot of `chakra.all-in-run`, which remains in earned history only; its old date never awards the new achievement.

### The deities of the sky won (5, issue #361)

The five deities of the sky (`DEITIES` in `src/sky/creatures/deities`) take no harm: a negative intention only puffs on them, and good intentions are their only way down. Winning one (its alliance full, it turns to your side, `win` in `src/sky/creatures/deity.ts`) is their single achievement, the owner's "derrota". The win reaches the game through `onWon` (deity, then `SkyCreatures`, then `SkyRealm.onDeityWon`), which emits **`deityWon { animal, floor }`** in every kind of run; a win restored from the run save (`restoreWon`) emits nothing. They count in the completion's bosses part beside the 14 floor bosses ([COMPLETION](COMPLETION.md) §2).

| Id | Deity | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `sky.panda.won` | The giant panda | Wide Awake | Bien despierto | Win the giant panda of the sky: turn it to your side with good intentions. | Gana al panda gigante del cielo: ponlo de tu lado con buenas intenciones. |
| `sky.koala.won` | The koala | Holding On Lightly | Sostener sin aferrarse | Win the koala of the sky: turn it to your side with good intentions. | Gana al koala del cielo: ponlo de tu lado con buenas intenciones. |
| `sky.elephant.won` | The elephant | The Weight Set Down | El peso en el suelo | Win the elephant of the sky: turn it to your side with good intentions. | Gana al elefante del cielo: ponlo de tu lado con buenas intenciones. |
| `sky.lion.won` | The lion | Pride at Rest | El orgullo descansa | Win the lion of the sky: turn it to your side with good intentions. | Gana al león del cielo: ponlo de tu lado con buenas intenciones. |
| `sky.horse.won` | The horse | The Wind Drops | Amaina el viento | Win the horse of the sky: turn it to your side with good intentions. | Gana al caballo del cielo: ponlo de tu lado con buenas intenciones. |

Why these names (proposed, for the owner to confirm): each echoes the deity's own won line. The panda wakes and settles, the koala lets go of its branch, the elephant sets its weight down, the lion's pride lies down, and the horse stops leaping as the wind drops.

Renamed from the first draft, whose single boss achievement became the "destroyed" one: the Insatiable's was "Full Enough" (now its conversion name), it is "The Cup Breaks"; the Shadow's was "Coming Home" (now its conversion name), it is "Light on the Shadow". The ids changed from `boss.<id>` to `boss.<id>.destroyed` and `boss.<id>.converted`; nothing was saved under the old ids.

### Meditations: each one completed three times (6)

"Completed" is the Sanctuary's own outcome `complete`: the timer of the chosen sitting reached zero and the player received the better reward ([MEDITATION-APP](../../built/presences/MEDITATION-APP.md)). A quick reward or a cancel does not count. The count is kept across runs, per meditation. Only a Sanctuary opened by a Boundary counts (the Roots' chest or a vault's); the debug console's `S.sanctuary()` does not.

| Id | Meditation | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `meditation.ground` | Grounding | Rooted | Con raíces | Complete the Grounding meditation three times. | Completa tres veces la meditación de Enraizamiento. |
| `meditation.dusk` | Gratitude | Lanterns at Dusk | Faroles al anochecer | Complete the Gratitude meditation three times. | Completa tres veces la meditación de Gratitud. |
| `meditation.night` | Visualization | Seen Before Done | Visto antes de hecho | Complete the Visualization meditation three times. | Completa tres veces la meditación de Visualización. |
| `meditation.box` | Box Breathing | Four Sides | Cuatro lados | Complete the Box Breathing meditation three times. | Completa tres veces la meditación de Respiración cuadrada. |
| `meditation.warm` | Self-Compassion | A Kinder Voice | Una voz más amable | Complete the Self-Compassion meditation three times. | Completa tres veces la meditación de Autocompasión. |
| `meditation.river` | Listening to the River | By the River | A la orilla del río | Complete the Listening to the River meditation three times. | Completa tres veces la meditación de Escuchar el río. |

**The hour of meditation** is one achievement counted in seconds, not in sittings: `{ id: 'meditation.hour', on: 'meditationComplete', amount: 'seconds', times: 3600 }`. Every finished Sanctuary sitting adds its full length (from the Roots' chest or a vault's, added time included) to a count kept across runs, and it unlocks at one hour.

| Id | Meditation | Name | Nombre | Description | Descripción |
|---|---|---|---|---|---|
| `meditation.hour` | Any, in total | An Hour of Stillness | Una hora de quietud | Sit for one hour in total, across every finished meditation. | Medita una hora en total, sumando todas las meditaciones terminadas. |

The ids use the meditation ids of `src/content/presences/meditations.ts` (`ground`, `dusk`, `night`, `box`, `warm`, `river`). The names come from each sitting's scene (lanterns rising at dusk, the square of the breath, the river) or its practice.

**What these achievements open.** The three secret sittings of the Sanctuary (Mula bandha, the Sufi circle and the Breath of fire, [MEDITATION-APP §3a](../presences/MEDITATION-APP.md), issue #1077) open when the save holds all six meditation achievements above, or `meditation.hour`. The unlock reads the achievements the save keeps (`secretMeditationsOpen`, `src/content/presences/meditations.ts`); it is not an achievement and adds none. The three secret sittings have **no achievement of their own**: a finished one matches no `where: { meditation }` entry, though its seconds still count toward `meditation.hour`. Tested in `tests/secret-meditations.test.ts`.

### Stations: the first brew, the first meal and the Rebirth Draught (3)

| Id | Rule | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `brew.first` | The first potion brewed in an alembic (the `brew` event, any potion, the Plain Tonic included) | First Distillation | Primera destilación | Brew a potion in an alembic for the first time. | Destila una poción en un alambique por primera vez. |
| `cook.first` | The first meal cooked in a kitchen (a new `cook` event) | A Warm Meal | Un plato caliente | Cook a meal in a kitchen for the first time. | Prepara una comida en una cocina por primera vez. |
| `brew.rebirth` | The Rebirth Draught brewed in an alembic, by either of its two recipes (the `brew` event with `potion: 'rebirth-draught'`, first time only) | R Key | Tecla R | Brew the Rebirth Draught once, by either recipe. | Elabora una vez el Brebaje del renacer, por cualquiera de sus dos recetas. |

### The book and the three landmarks

The tutorial, achievements guide and practices guide each give one achievement on legitimately advancing to the last displayed page of that section. There is no requirement to unlock any achievements, acquire any practices, or inspect every panel. The full book still finishes when a legitimate run advances the saved current page to the last authored page. If the last authored page was already unlocked, revisit every Roots room including the descent while showing that last page, then end a normal run. Imported or loaded visit flags alone do not count as that new visit. The original achievement for reading backwards remains active.

| Id | Rule | English | Español |
|---|---|---|---|
| `book.section.tutorial` | Last Tutorial page on advancing | The Art of First Steps | El arte de los primeros pasos |
| `book.section.achievements` | Last Achievements page on advancing | The Art of Platinum | El arte de platinar |
| `book.section.practices` | Last Practices page on advancing | The Art of Practice | El arte de practicar |
| `meditation.kundalini` | Three full completions of each of Mula Bandha, Sufi Circle and Breath of Fire across runs | Kundalini Yoga | Kundalini Yoga |
| `book.complete` | `pageReached.final === true` | The Last Page | La última página |
| `landmark.ice` | Physical pickup `ice:thoughtstopping` (Thought Stopping) | A Quiet Mind | Una mente en calma |
| `landmark.port` | Physical pickup `port:freediving` (Wu Wei, previously Freediving) | Below the Noise | Bajo el ruido |
| `landmark.desert.journey` | Physical pickup `desert:journey` (Journey) | Traveler of the Dunes | Viajero de las dunas |
| `journey.cloud` | Real Journey glide with movement on eligible solid Sky cloud | Journey Through the Clouds | Viaje entre las nubes |
| `landmark.mountain` | Physical pickup `mountain:selfefficacy` (Faith) | I Can Take the Step | Me atrevo a dar el paso |

The old page 7 and 69 milestones and the 100 destroyed/converted projections are retired. Earned timestamps remain visible in history but do not grant any replacement or count toward current mastery. The board keeps its 100 active slots.

Retired: book pages 54 and 100, Face to Face, Mind Crafter, Made Omh, and A Little Longer (`meditation.another`, #1434). The save keeps their IDs and dates. They appear in history if previously earned; they do not fill active slots or count toward mastery, completion, or Platinum.

A landmark achievement requires the exact generated pickup object and matching practice/source IDs; only world generation marks that object. The mark survives a normal resume of a moved, uncollected pickup and cannot be added by a copy. Generic gains, copies, entering a zone, and restoration do not award it. A legitimate untouched source can still be found after Continue; a previously collected source does not return. Usual no-achievement rules for debug runs, sandbox, lab and read-only profiles apply.


### The way up, the crown, the Listener, the book and bedrock (5, issue #179)

`death.roots` (Down to the Roots, a death on floor 0) was removed by the owner (issue #361); a save that earned it keeps the id, which no longer counts.

| Id | Rule | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `climb.surface` | `surfaceEnter` on first genuine arrival at the surface | Root to Crown | De la raíz a la copa | Reach the surface for the first time. | Llega a la superficie por primera vez. |
| `outer.hell` | `hellEntered`: reach the lava sea beneath the exterior, whether or not you survive | Persephone | Perséfone | Reach Hell, the lava sea beneath the exterior. | Llega al infierno, el mar de lava bajo el exterior. |
| `book.back` | `bookBack`: the shown page of the tutorial book (pages 1 to 5) turned back one page | Turning Back | Volver la página | Turn the tutorial book back one page. | Pasa hacia atrás una página del libro del tutorial. |
| `climb.crown` | `treeStory` with `story` `canopy`: the body, above the surface, enters the giant tree's canopy (the crown) | Into the Crown | Hasta la copa | Climb the great tree into its crown, the canopy of leaves. | Sube el gran árbol hasta su copa, el dosel de hojas. |
| `bedrock.touch` | `bedrockTouch`: the body touches bedrock on any side | The Unbreakable Floor | El suelo que no cede | Dig until you touch bedrock, from any side. | Excava hasta tocar el lecho de roca, desde cualquier lado. |
| `completion.floors` | `completionPart` with `part` `floors`: the Places part of the percentage reaches 100 (issue #361, COMPLETION.md §2) | The Camino de Santiago | El Camino de Santiago | Reach 100% of Places: every floor of the descent including floor 10, of the giant tree and of the sky, each outer zone of the surface, and the Sun. | Llega al 100% de Lugares: cada piso del descenso incluido el 10, del árbol gigante y del cielo, cada zona exterior de la superficie y el Sol. |
| `completion.bosses` | `completionPart` with `part` `bosses`: the Bosses part reaches 100 (every boss destroyed or turned, COMPLETION.md §2) | No Boss Left Uncanonized | No queda jefe por canonizar | Reach 100% of Bosses: destroy or turn to your side every boss at least once. | Llega al 100% de Jefes: destruye o pon de tu lado a cada jefe al menos una vez. |
| `completion.practices` | `completionPart` with `part` `practices`: the Practices part reaches 100 | Knowledge Never Weighs Down the Kamino | El saber no ocupa Kamino | Reach 100% of Practices: hold every practice at least once. | Llega al 100% de Prácticas: ten cada práctica al menos una vez. |
| `completion.recipes` | `completionPart` with `part` `recipes`: the Recipes part reaches 100 | The Hearth's Compostela | La Compostela del fogón | Reach 100% of Recipes: make every potion and every meal at least once. | Llega al 100% de Recetas: elabora cada poción y cada comida al menos una vez. |

The category achievements (issues #361 and #360) unlock once each, when their part of the completion percentage reaches exactly 100 (`completedCategories` in `completion.ts`, emitted by `Game.showCompletion`). They read the same part the menu shows. The bestiary's category is `bestiary.full` (Know Thyself): its part at 100% is every creature, presence, guardian and herd, and every variation of every projection. The names are proposals pending the owner's confirmation (#361).

The names are proposals, for the owner to change, as the others are. `mind.crafter` counts only after the **first pact with the Listener**, which is accepting its heart offer (`resolvePresenceOffer`); the pact is saved in the record as `pact` (SAVE.md), so the count holds in later runs. A reset of the Roots forgets it, like the other unlocks.

### Projections and the seven chakras (9; the four states of the owner's request of 2026-11-22 became the seven chakras in #362)

Names are proposals, pending the owner's word. Each one is a first time or a count kept across runs, saved at once like the others. `blocks.placed` (Brick by Brick, 1000 blocks across runs) was removed by the owner (issue #361); `mind.crafter` stays.

| Id | Rule | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `chakra.root` | `synergyOn` with `synergy` `chakra_root`: the first time the chakra opens | Feet on the Ground | Los pies en la tierra | Open the Root chakra: hold four Root practices at once. | Abre el chakra Raíz: lleva a la vez cuatro prácticas de la Raíz. |
| `chakra.sacral` | `synergyOn` with `synergy` `chakra_sacral`: the first time the chakra opens | The River Within | El río de dentro | Open the Sacral chakra: hold four Sacral practices at once. | Abre el chakra Sacro: lleva a la vez cuatro prácticas del Sacro. |
| `chakra.solar` | `synergyOn` with `synergy` `chakra_solar`: the first time the chakra opens | A Steady Flame | Una llama firme | Open the Solar plexus chakra: hold four Solar plexus practices at once. | Abre el chakra del Plexo solar: lleva a la vez cuatro prácticas del Plexo solar. |
| `chakra.heart` | `synergyOn` with `synergy` `chakra_heart`: the first time the chakra opens | An Open Heart | Un corazón abierto | Open the Heart chakra: hold four Heart practices at once. | Abre el chakra del Corazón: lleva a la vez cuatro prácticas del Corazón. |
| `chakra.throat` | `synergyOn` with `synergy` `chakra_throat`: the first time the chakra opens | Finding Your Voice | Encontrar la voz | Open the Throat chakra: hold four Throat practices at once. | Abre el chakra de la Garganta: lleva a la vez cuatro prácticas de la Garganta. |
| `chakra.brow` | `synergyOn` with `synergy` `chakra_brow`: the first time the chakra opens | Seeing Clearly | Ver con claridad | Open the Third eye chakra: hold four Third eye practices at once. | Abre el chakra del Tercer ojo: lleva a la vez cuatro prácticas del Tercer ojo. |
| `chakra.crown` | `synergyOn` with `synergy` `chakra_crown`: the first time the chakra opens | Beyond the Self | Más allá de uno mismo | Open the Crown chakra: hold four Crown practices at once. | Abre el chakra Coronal: lleva a la vez cuatro prácticas Coronales. |

The choices made for this set, for the owner to confirm (also in *Not decided*):

- **Bosses do not count** toward the 100 conversions or the 100 destructions. A boss already has its two achievements.
- **Destroyed** is a hostile projection whose health is at zero after a harm (`onEnemyDeath` in `game.ts`, with `e.hp <= 0` and the faction still hostile). A good intention never takes the last point (`src/combat/polarity.ts`). A projection that ends on its own (an alarm's blast, a fall out of the world) keeps its health above zero and does not count. An ally killed by harm does not count: it is no longer a projection.
- **Converted** counts each turn to your side. A projection that relapses and is converted again counts again.
- **The paths** are the seven chakras: one achievement for each, the first time its synergy turns on in the save (#362). They replace the five `state.*` achievements of the old paths. A save from before loads without error; its `state.*` ids stay in the record and no longer count, so their mastery is lost (accepted by the owner for the alpha). Each path achievement also reveals its path on the map of the Roots' back wall. Opening a chakra and unlocking it are the same moment, so there is one achievement per chakra ([chakras](../practices/chakras/README.md)). The event `synergyOn` is emitted by `Game.give` for each synergy a practice gained turns on (`Inventory.gain` lists them as `newSynergies`).
- **Completion.** The completion percentage counts every active catalogue entry in its achievements part, including Platinum (`src/game/completion.ts`), so these seven, and the sixteen below, raise that count's total.

### Six synergies and nine presences (15, the owner's approved list of issue #179; its Transcendence entry is now the Crown chakra above)

The owner approved these ids, names and events as a list. The names are the owner's; the descriptions are written in the style of the rest. Each synergy is its first time on (`synergyOn`, the synergy's id); each presence is its first exchange (`presenceMet`, once per presence and encounter, counted once in the save).

| Id | Rule | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `synergy.one-clear-cut` | `synergyOn` with `synergy` `one_clear_cut` | One Clean Cut | Un corte limpio | Hold Cut Ties with Toxic Relationships and Remember Breathing together: the synergy One Clear Cut turns on. | Lleva a la vez Corta con las relaciones tóxicas y Recuerda respirar: se activa la sinergia Un corte claro. |
| `synergy.kali` | `synergyOn` with `synergy` `kali` | Kali | Kali | The goddess who destroys ignorance. Hold two copies of Daily Meditation. | La diosa que destruye la ignorancia. Consigue dos copias de Meditar cada día. |
| `synergy.compound-effect` | `synergyOn` with `synergy` `compound_effect` | Don’t Let Anything Distract You | Que nada te distraiga | Hold Patience and Mindful Focus together to activate Spectral Intentions. | Lleva a la vez Paciencia y Atención plena para activar Intenciones espectrales. |
| `synergy.flooding` | `synergyOn` with `synergy` `flooding` | Facing It All | Afrontarlo todo | Hold Exposure and Habit Stacking together: the synergy Total Expansion turns on. | Lleva a la vez Exposición y Apilar hábitos: se activa la sinergia Expansión total. |
| `synergy.hearth` | `synergyOn` with `synergy` `hearth` | By the Fire | Junto al fuego | Hold three fire practices at once: the synergy Hearth turns on. | Lleva a la vez tres prácticas de fuego: se activa la sinergia Hogar. |
| `synergy.doublehelix` | `synergyOn` with `synergy` `doublehelix` | Twin Strands | Dos hebras | Hold Little Dance and Spiral Growth together: the synergy Helix of Life turns on. | Lleva a la vez Pequeña danza y Espiral de crecimiento: se activa la sinergia Hélice de vida. |
| `presence.cartographer` | `presenceMet` with `presence` `cartographer` | A Map Offered | Un mapa ofrecido | Meet The Cartographer: finish your first exchange with it. | Conoce al Cartógrafo: termina tu primer intercambio con él. |
| `presence.child` | `presenceMet` with `presence` `child` | The Child Within | El niño interior | Meet The Child: finish your first exchange with it. | Conoce al Niño: termina tu primer intercambio con él. |
| `presence.echo` | `presenceMet` with `presence` `echo` | Your Own Voice | Tu propia voz | Meet The Echo: finish your first exchange with it. | Conoce al Eco: termina tu primer intercambio con él. |
| `presence.elder` | `presenceMet` with `presence` `elder` | Old Wisdom | Sabiduría antigua | Meet The Elder: finish your first exchange with it. | Conoce al Anciano: termina tu primer intercambio con él. |
| `presence.gardener` | `presenceMet` with `presence` `gardener` | Tending | Cuidar el jardín | Meet The Gardener: finish your first exchange with it. | Conoce al Jardinero: termina tu primer intercambio con él. |
| `presence.listener` | `presenceMet` with `presence` `listener` | Someone Listens | Alguien escucha | Meet The Listener: finish your first exchange with it. | Conoce a La Escucha: termina tu primer intercambio con ella. |
| `presence.mender` | `presenceMet` with `presence` `mender` | Mended | Remendado | Meet The Mender: finish your first exchange with it. | Conoce al Sanador: termina tu primer intercambio con él. |
| `presence.trickster` | `presenceMet` with `presence` `trickster` | A Sly Grin | Una sonrisa pícara | Meet The Trickster: finish your first exchange with it. | Conoce al Embaucador: termina tu primer intercambio con él. |
| `presence.wanderer` | `presenceMet` with `presence` `wanderer` | Fellow Traveller | Compañero de camino | Meet The Wanderer: walk one full lap beside it. | Conoce al Caminante: recorre una vuelta completa a su lado. |

**Removed (owner's decision, 2026-12-02).** The presences of the Boatman, the Star-reader and the Witness left the game, and their three achievements (`presence.boatman`, `presence.star-reader`, `presence.witness`) left the catalogue with them. A save that holds one of those ids keeps it and does not count it (`mastery` counts only the catalogue's ids).

**The six branches of the giant tree (issue #329, the owner's criterion).** One achievement. Its name is a proposal and the owner may change it.

| Id | Unlocks on | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `tree.branches.all` | `branchPracticesAll` | Every Way Out | Todos los caminos | Hold the six practices of the branches of the giant tree in the same run. | Ten a la vez las seis prácticas de las ramas del gran árbol en la misma partida. |

The owner says it "enables" Camina Despacio (#340, item id `walk-slow`). That practice is not built here. The hook is built: at the moment the achievement fires, the game puts `walk-slow` on a pedestal at the centre of the branch story's hall, if the build has the item (`src/game/branch-gifts.ts`, BRANCHES.md). Two of the six practices, the double jump (#293) and the wall jump (#294), are built too (both merged in iteration 0.2.10), so the six can be held together.

### All seven chakras (1, issue #362)

| Id | Rule | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `chakra.all` | `chakrasAll`, emitted on the completion screen of a live run when the seven `chakra.*` achievements are unlocked (in any runs) and `chakra.all` is not | The Serpent Wakes | Despierta la serpiente | Open all seven chakras, each one at least once, in any runs. | Abre los siete chakras, cada uno al menos una vez, en las partidas que sea. |

Unlocking it gives the [Kundalini Serpent](../practices/chakras/KUNDALINI-SERPENT.md) at once (once no banner is open) and at the start of every later run, and completes the map of the seven paths on the back (north) wall of the Roots' start room, which each path achievement fills in one path at a time. The sandbox never emits `chakrasAll`.

### The ending of illumination (1, issue #351)

The owner's achievement for becoming light. The names are the owner's, provisional ("Turned to light" / "Convertido en luz"). See [ILLUMINATION](../levels/totality/ILLUMINATION.md).

| Id | Unlocked by | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `sun.illumination` | `illumination` | Turned to Light | Convertido en luz | Win the five guardians of the sky and ride the last platform into the Sun. | Gana a los cinco guardianes del cielo y sube en la última plataforma hasta el Sol. |

#1373: both routes share this achievement. Its first unlock is presented within the ending, before the next game, with the message that the light will always accompany the player whatever they do. It no longer unlocks or grants a practice (#1502). There is no duplicate queued notice. No criteria or mastery changes.

| Id | Unlocked by | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `ending.peace` | `illumination` with `peaceful: true` | The Path of Peace | El camino de la paz | Reach any ending without ever switching to negative intentions. | Llega a cualquiera de los finales sin cambiar nunca a intenciones negativas. |

**The Path of Peace** (owner, 2026-12-31, #1434) takes the numbered slot of A Little Longer. A run starts positive and is peaceful until its first switch to negative, wherever it happens, the Ego cave included; switching back does not restore it. Both endings count, because both emit `illumination`. The run save keeps the flag only while it holds, so a run saved before this rule, which cannot prove it never switched, does not count; a new run does. A Rebirth Draught starts a new run.

### The bestiary complete (1, issue #360)

| Id | Criterion | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `bestiary.full` | `completionPart` with `part` `bestiary`: the Bestiary part of the percentage reaches 100 (every creature, presence, guardian and herd, and every variation of every projection: its three tiers, hostile and as an ally, COMPLETION.md §2) | Know Thyself | Conócete a ti mismo | Complete the bestiary: meet every creature, presence, guardian and herd, and see every projection in black, yellow and red, hostile and as an ally. | Completa el bestiario: conoce cada criatura, presencia, guardián y manada, y ve cada proyección en negro, amarillo y rojo, hostil y como aliada. |

### The deep desert's worm (2, issue #354)

The owner's criteria: two ways, one per run, each with its own achievement and its own practice ([WORM](../levels/worm-desert/WORM.md)): the dismount gives Prescience, the kill lays Cut Ties with Toxic Relationships on a pedestal by the worm's mouth. Ridden: stepping off the worm after calming it (the grant is on the dismount, not on the taming). Slain: its death by the third explosion in its mouth. A worm that gave its dismount cannot be slain, and a dead one gives no dismount. Both names are provisional.

| Id | Criterion | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `desert.worm.ridden` | `wormDismount`: the rider stepped off a tame worm onto the ground, once per run | Rider of the Sands | Jinete de las arenas | Calm the great worm of the deep desert from its head, then step off its back. | Calma al gran gusano del desierto profundo desde su cabeza y luego baja de su lomo. |
| `desert.worm.slain` | `wormKilled`: the worm died of the third explosion in its mouth, once per run | Bane of the Deep | Azote de lo profundo | Make the great worm of the deep desert swallow three explosions. | Haz que el gran gusano del desierto profundo se trague tres explosiones. |

The owner's direction (#360): completing the bestiary is an achievement. The bestiary and the achievement read the same record, `firsts.bestiary`, and the same moment a variation counts as seen ([COMPLETION](COMPLETION.md) §2). The name is a proposal, pending the owner's word: the old maxim, because every projection is a pattern of one's own, met in all its forms and turned to one's side.

**What "met" means.** A presence is met when the player finishes its first exchange with it: the gift taken, the choice answered, the toll paid, the ore given, or the Child's build finished. This is the rule the codex already keeps (`meet` in `game.ts`, CODEX.md): the tag `met` is set only there, so the event `presenceMet` is emitted at the same point, the first time that enemy is met. The presence's card opening is not the moment, because a player can open a card and decline it.

### The full photo wall (1, issue #355)

The owner's criterion: filling the photo wall of the Roots (24 photos, the most it holds) unlocks one achievement ([PHOTOS](../levels/roots/PHOTOS.md)). It fires each time a photo fills the wall; the tracker unlocks it once. Photos taken in the sandbox never reach the wall. The name is confirmed by the owner.

| Id | Criterion | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `photos.panel.full` | `photoPanelFull`: a photo was hung and the wall holds 24 | Good memories | Buenos recuerdos | Fill the photo wall in the Roots: hang 24 photos. | Llena el muro de fotos de las raíces: cuelga 24 fotos. |

### The Tree's first five floors (2, issue #873)

Tree allegiance is separate from the shadows below: a projection made friendly on Tree floors 1–4 remains friendly across runs; floor 5 does not inherit profile friendship. The first fully reconciled Tree floor unlocks **One Voice**. **Yin and Yang** unlocks when the player completes floor five by positively allying or reaffirming its boss after making all four earlier Tree bosses allies in the same run. Inherited friendly bosses have to be reaffirmed; rooms beyond the boss are not required.

| Id | Criterion | Name (EN) | Name (ES) | Description (EN) | Description (ES) |
|---|---|---|---|---|---|
| `tree.one-voice` | `treeReconciled { kind: 'floor' }`: every encounter roster and boss on one Tree floor is allied | One Voice | Una sola voz | Befriend every projection and the boss on one Tree floor. | Gana la amistad de todas las proyecciones y del jefe de un piso del Árbol. |
| `tree.yin-yang` | `treeReconciled { kind: 'five-bosses' }`: complete floor five positively after allying the four previous bosses this run | Yin and Yang | Yin y yang | Complete Tree floor five with its boss and the four previous ones on your side in the same run. | Completa el piso cinco del Árbol con su jefe y los cuatro anteriores de tu lado en la misma partida. |

## 2. The data model (takes the rest without code changes)

The catalogue is data, in `src/content/achievements.ts`:

```ts
interface AchievementDef {
  id: string;                                    // stable, `^[a-z0-9.-]+$`
  on: AchievementEvent;                          // one of ACHIEVEMENT_EVENTS: the event that may unlock it
  where?: Readonly<Record<string, string | number | boolean | readonly (string | number)[]>>;  // payload fields that must match; a list means any of them
  times?: number;                                // matching events needed across runs (default 1)
}
```

The 100 active entries are written as data: `{ id: 'boss.resistance.destroyed', on: 'bossOvercome', where: { boss: 'resistance', how: 'destroyed' } }`, `{ id: 'boss.shadow.converted', on: 'bossOvercome', where: { boss: 'shadow', how: ['converted', 'stillness'] } }`, `{ id: 'meditation.ground', on: 'meditationComplete', where: { meditation: 'ground' }, times: 3 }`, `{ id: 'brew.first', on: 'brew' }`, `{ id: 'cook.first', on: 'cook' }`, `{ id: 'book.section.tutorial', on: 'bookSectionReached', where: { section: 'tutorial' } }`. The tracker (`src/game/achievements.ts`) matches `where` against the payload, counts matches per id in the save when `times` > 1, and unlocks the id when the count is reached. For `each`, it keeps one capped counter per allowed payload value and all counters must reach the threshold. The game feeds it through `listenAchievements` (`game.ts`), which has one listener per name in `ACHIEVEMENT_EVENTS`; an event the tracker is not listening to never unlocks anything. A new achievement for #179 is a new entry and two message keys (`achievement.<id>.name`, `achievement.<id>.desc`); it needs new code only if no existing event says what it waits for. Then the event is added: its payload in `GameEvents` (`src/game/events.ts`), its name in `ACHIEVEMENT_EVENTS`, its emit site, a sample in the synergy matrix (`tests/synergy-matrix.test.ts`, which checks each `where` field against it), and a listener in `listenAchievements`.

New events the 46 need (`src/game/events.ts`):

| Event | Payload | Emitted |
|---|---|---|
| `bossOvercome` | `{ boss: string; floor: number; how: 'destroyed' \| 'converted' \| 'stillness' }` | In `bossDown`, once per boss room, with the floor's boss id and how it ended: `converted` from `convert`, `stillness` when the Shadow's stillness rule ends it (its behaviour marks that end), `destroyed` for every other death |
| `deityWon` | `{ animal: string; floor: number }` | When a deity of the sky is won (`Deity.win`, through `SkyRealm.onDeityWon`, emitted by `Game.skyRealm`), once per deity per run; a restored win emits nothing (issue #361) |
| `meditationComplete` | `{ meditation: string; source: 'roots' \| 'vault'; seconds: number }` | When the Sanctuary ends with `complete`, from the Roots' chest or a vault's Boundary |
| `pageReached` | `{ page: number; final?: boolean }` | A legitimate run-end advances the saved page; final identifies the actual last page, never a viewing position. |
| `journeyCloudGlide` | `{}` | A real Journey stride moves across eligible permanent solid Sky cloud. React only. |
| `outerPracticeCollected` | `{ source: string; item: string }` | An authored exterior pickup was collected from its own landmark. |
| `playerDied` | `{ floor: number; source: string }` | When the player dies and the death stands (no hook cancelled `death`); `floor` is the band of the body (0 the Roots, -1 the surface) |
| `surfaceEnter` | `{ from: number }` | First arrival at the surface in a genuine run, regardless of the previous band. |
| `hellEntered` | `{}` | First visit to the generated lava-sea region under the exterior, even if its liquid has changed; recorded before any fatal damage. |
| `blockPlaced` | `{ afterPact: boolean }` | When a block is placed from the hand; `afterPact` is the saved pact |
| `bookBack` | `{ from: number; page: number }` | When the tutorial book's shown page turns back (`from` 1 to 6) |
| `bedrockTouch` | `{ side: string }` | Once when a side of the body starts to touch bedrock (above, below, north, south, east, west) |
| `completionPart` | `{ part: string }` | In `Game.showCompletion`, once per category (`floors`, `bosses`, `practices`, `recipes`, `bestiary`) whose part reaches 100 while its achievement is locked (`completedCategories`, issue #361). React only. |
| `treeReconciled` | `{ kind: 'floor' | 'five-bosses' }` | On the first fully allied Tree floor, or on positive floor-five completion with the previous four bosses allied this run. |
| `cook` | `{ meal: 'meal-small' \| 'meal-hearty'; part: string }` | When a kitchen turns a part into a meal (`src/game/kitchen.ts`) |
| `projectionConverted` | `{ def: string; boss: boolean }` | In `convert`, once per conversion (`boss` true for a boss) |
| `projectionDestroyed` | `{ def: string; boss: boolean }` | In `onEnemyDeath`, when a hostile projection dies with its health at zero (not a self-ending) |
| `chakrasAll` | `{ chakras: number }` | In `Game.showCompletion`, on a live run, when the seven chakra achievements are unlocked and `chakra.all` is not |
| `synergyOn` | `{ synergy: string }` | In `Game.give`, for each synergy a practice gained turns on (its id, as in `src/content/synergies.ts`) |
| `illumination` | `{ friends: number; platinum?: true; peaceful?: true }` | Once per run, in `Game.illuminate`, when the ending's light is full and its card shows (ILLUMINATION §2); `friends` is the run's friend count (`AllyTally`). React only |
| `presenceMet` | `{ presence: string }` | In `Game.meet`, the first time a presence's enemy is met: its first exchange is done (its id, as in `src/content/presences`). Once per presence and encounter |
| `branchPracticesAll` | `{ practices: number }` | In `Game.updateLoop`, the first frame of a run in which the inventory holds every practice of `BRANCH_PRACTICES` (`src/world/branches.ts`). It fires once a run (`branchesAll`) |
| `wormDismount` | `{ warmth: number }` | In `Game.wormAfter`, when the rider steps off a tame worm onto the ground (`SandWorm.support`), once per run; `warmth` is the positive intentions its head took. There is no worm in the sandbox or the lab. React only |
| `wormKilled` | `{ blasts: number }` | In `Game.wormKilled`, when the third explosion that entered the worm's mouth kills it (`SandWorm.explosive`), once per run; `blasts` is the explosions it swallowed. Never in the sandbox or the lab. React only |
| `photoPanelFull` | `{ photos: number }` | In `Game.shutter`, when the photo just hung makes the wall hold 24 (`PhotoAlbum.full`); `photos` is the count. Never in the sandbox (photo mode is off there). React only |

Rules the tracker keeps:

- An unlocked id is never unlocked again; its counter stops.
- An entry whose `on` is not in `ACHIEVEMENT_EVENTS` fails `catalogueErrors` (`src/game/achievements.ts`); an entry whose `where` names a field the event's payload does not have fails the synergy-matrix check, against the event's sample.
- The sandbox and the lab never unlock achievements and never write the save.
- `catalogueErrors` checks every id is shaped and unique, every `on` is in `ACHIEVEMENT_EVENTS`, every `times` is a whole number from 1, every `where` value is a string, number, boolean or a list of them, and the total never exceeds the cap (100). `tests/achievements.test.ts` checks every id has its two message keys in English and in Spanish.

## 3. Saved

`achievements: { <id>: <unlock time, ms> }` and `counts: { <id>: <n> }` in the save record ([SAVE](SAVE.md)). An unlock is written at once, so a closed tab never loses it.

## 4. The notice

When an achievement is earned the player sees, in one corner notice: its name, its description (what the achievement does) and the new mastery level. The notice does not say what the Roots gain: the owner keeps the reward off the unlock panel (issue #191, 2026-11-14). The step lines stay in the data (`noticeKeys`, `gainText`) for a place that shows them later; the owner has not chosen that place yet.

- **Type: the Achievement notice** (`#achievement`, `achievementNotice`), a corner panel of its own (`sotano-popups` §2). It is not the Presence card: the owner asked for a notice that is not a panel one must confirm. It is **not blocking and takes no input**: it stays 5 seconds, or 7 seconds when its description is long (`noticeMillis`, over 70 characters), then leaves by itself; a window that arrives first cuts it off, and it stays queued. Its look is the cellar slate with a gold accent bar and the gold medal glyph (`hud-icons.ts` `achievement`), set in Pixelify Sans, inspired by the corner notice of the Florencia project (reference only, nothing copied). A toast was rejected: a new toast replaces the current one, and the boss-down toast fires in the same moment.
- **Lines**, in order:
  1. `achievement.<id>.desc`
  2. `achievement.card.mastery`: "Mastery of the Roots: {level} of 100" / "Maestría de las raíces: {level} de 100".
- **Kicker:** `achievement.card.kicker`: "Achievement" / "Logro".
- **When it shows.** The unlock is saved at once; the notice waits for a calm moment: no other window open (item banner, presence card or offer, toll, menu, death screen, Sanctuary), and the player not in a sealed room with live projections. After a boss is overcome the room is cleared, so the card shows at once, before the way down cracks open; the toll window waits until the card is closed, and only for a card a session can show (a sandbox or the lab shows none, so a queued card never holds its toll). Pending cards are kept in order and shown one at a time; the HUD never stacks them. A notice leaves the queue when its time on screen ends. A notice cut off before that (a restart, a death, another banner, a jump to a floor's spawn) stays first in the queue and is shown again at the next calm moment, so no unlock is lost. Built in D2 (`game/achievement-keeper.ts`, `game.ts` `showAchievement`): the queue is kept across runs, not dropped at a run's end. This departs from the first draft's default, because a page achievement (`book.complete`) is earned by the run's end itself and its card would otherwise never show; the owner should confirm it (open question below).
- **Juice.** A burst of gold motes around the player, a soft rising chime (a new short WebAudio cue, gentle, no repetition), no screen shake. The card is redrawn on a language change like the item banner (`Hud.relocalize`).
- **Cap.** At level 100 the gain line names no step if none is left; the mastery line still shows 100 of 100.

## 4b. The menu's Achievements section (issue #503)

The title and pause menu has an **Achievements** button on its home page that opens a section of the same menu (`data-menu-page="achievements"`, a page of the Menu and inventory screen of `sotano-popups`, not a new type). It reads the save's `achievements` record and nothing else; it never tracks, unlocks, counts or writes (`src/game/achievements-view.ts`, pure; `src/game/achievements-page.ts` draws it each time the section opens and on a language change; style in `src/game/achievements-page.css`).

- **Counter:** `achievements.count`, "N / 100" in Pixelify Sans 28 px gold, with a thin gold bar. N is the catalogue ids earned, capped at 100, the same count as `mastery`.
- **Fixed board:** slots 1–100 follow catalogue order, from early steps through core groups to distant and demanding objectives. A locked slot shows only its number and a question mark; its name, date and description appear at that same number after earning it.
- **Historical:** previously earned retired entries are shown separately with their dates, without occupying an active slot.
- **Controls:** the board and earned cards take focus; keyboard, touch and gamepad scrolling are preserved. Two columns on wide screens; one on small screens.
- **Practice references:** practice IDs remain stable. The pause detail displays the number from the append-only `PRACTICE_ORDER` registry, separate from gameplay and loot ordering.

### Platinum release rules (#881)

- Surface counts first genuine arrival regardless of origin. Yin and Yang requires completing the fifth Tree floor after allying bosses 1–5 in one run.
- Persephone is entering the exterior's lava realm even if the player dies.
- Secret room entry and the first genuine Remember to Breathe reward are distinct milestones. The Cartographer's hint alone gives neither.
- Chakra discoveries persist as a profile-level record only; active boosts still follow the run's inventory. Kundalini counts once toward each of the seven chakra thresholds. Completing the lifetime collection and opening all seven together in one run are separate achievements.
- Platinum is slot 100. Eligibility is checked immediately before authentic Sun arrival: all 99 other active IDs must already be earned. Historical, unknown and debug IDs do not substitute. Either route qualifies; the newly awarded badge enables the extra epilogue.


## 5. What the issue asked that the owner's decisions replace

- "The first ten improvements are earned sequentially, at most one boss step per run": replaced by decision 8 and its correction (two achievements per boss, destroyed and converted; every first time counts, several per run, any order).
- "A first clear of each sky plant grants its improvement": out of scope (decision 11).

## Not decided

- The names of the seven of §1 (blocks, projections, states) are proposals, and so is the choice of bosses not counting, the destroyed reading and the converted reading (see the choices in §1). The owner decides them.
- The meaning of "met" for a presence (its first finished exchange, not the first card) is built as the codex keeps it; the owner confirms it.

- **Touching the top of the tree** (owner, 2026-11-14): a sixth achievement, apart from the crown. Its criterion is open: the tree's highest block is not reachable on foot (the last star pad leads up into the sky), so the owner must say what "touching the top" means before it is built. Never invented.
- The names (both languages) await the owner, except "Lucky Number" and "Nice", which are the owner's ([pending](../../not-built/levels/roots/PENDING.md#names-awaiting-the-owner)).
- Cards pending when a run ends show at the start of the next run: built so, because the page achievements are earned at a run's end (see §4). The owner may decide otherwise ([open question 6](../../not-built/levels/roots/OPEN-QUESTIONS.md)).
- The Shadow's stillness ending counts as conversion: tagged on its enemy (`STILLNESS_TAG` in `src/content/bosses/shadow.ts`), reported as `how: 'stillness'` when it dies ([open question 13](../../not-built/levels/roots/OPEN-QUESTIONS.md)).

Gameplay-changing debug commands disable new achievements for the rest of the run and show one notice. Continue retains that restriction, a fresh run clears it, and previously earned achievements remain. Reading console diagnostics does not disable achievements.


## Same-run forgiveness

`ego.forgiven` / You Forgave Yourself / Te has perdonado records all nine authored floor bosses allied in one real run. It is not inferred from global boss dispositions or older run saves; its award does not open a future run's gate. Reaffirming an already-friendly boss requires filling its ally health with positive intentions. The Shadow's historical stillness achievement is not sufficient because the current implementation removes its actor rather than creating an ally.

The former `synergy.somatic-release` award remains in earned history but is no longer active or required for mastery.
