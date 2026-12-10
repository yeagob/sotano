[Creatures](README.md) · [Design](../../README.md)

# Habitats: the tree and the outer biomes

Built. Code: `src/content/creatures/habitats.ts` (who lives where, each kind's character), `src/enemies/life.ts` (how a flock lives), `src/world/habitats.ts` (where the flocks stand), `src/game/habitat-life.ts` (spawning them near the player), `src/game/game.ts` (the genocide route).

The giant tree and the Outer Void's biomes are full of the friendly creatures: dozens in every story of the tree, and flocks scattered over the forests, the mountains, the ice and the desert. Each creature has one story of the tree as its natural home, and lives there in its own way. The owner's brief: *fill the inside of the tree with life; dozens everywhere; some follow routes from one place to another, others go about in pairs, many gather in circles; each floor and each creature with slightly different behaviour and character of its own.*

## How they live together

A habitat holds **flocks**: a few creatures of one kind that live in one of six ways.

| Way | What the player sees |
|---|---|
| **Circle** | They stand on a ring facing in, and the ring turns slowly (each ring its own way), sways and, for some kinds, breathes. A **wide** circle is a few of them far apart, a slow procession round a place. |
| **Circle round one** | One stands at the centre, slowly looking round, and the others make the ring round it, facing it: Mosslings asleep round an old one, a chorus of Chirpers round a singer, Huddlers warming one in their middle. |
| **Swarm** | A loose cloud that drifts together from place to place, each member on its own orbit round the swarm's moving heart, near or far, slow or quick: schools of Bubblers, Inkmites scurrying, Leaflings fluttering. |
| **Pair** | Two together: the first roams from spot to spot and rests, the other keeps beside and behind it. |
| **Play** | Two at play: one roams, the other runs round and round it (Delvers, Leaflings). |
| **File** | A single file walks from stop to stop, rests at each, and goes on; each member follows the one before it (Rootlings, Delvers, Ferrybacks, Cinderwalker caravans, Huddler migrations). |

**Stepping into a circle breaks it.** When the player stands inside a ring (either kind of circle), its members hurry out, each along its own way from the centre, wait a few blocks past the ring and watch the player. Once the player has walked well clear of the ring, they come back and close it again.

Each kind has its own **character** wherever it lives: its pace, the space it keeps in a ring, how much it sways, how fast its rings turn, how long it rests at a stop, whether it keeps away from the player (Wonder, Inkmite) or turns to watch the player come near (Rootling, Chirper, Delver, Ferryback, Cinderwalker), whether it flies and how high, whether it hops while it rests (Delver) and whether it sings (Chirper, only while no projection is near). A place changes that character a little: the Chirpers of the rings sing more often than those of the forest, the Delvers race faster there, the Huddlers of the ice press closer, the desert's caravans rest longer.

## The seven stories

Every one of the thirteen creatures lives in exactly one story.

| Story | Who lives there | How |
|---|---|---|
| Roots (the foot) | Mossling, Rootling, Wonder | Mosslings asleep in circles, some round an old one; Rootlings in files and in one slow wide procession round the clearing; Wonders in many pairs and a loose cloud by the doorways' light |
| Rings | Huddler, Chirper, Delver | Huddlers in tight breathing circles, some round one they warm; Chirpers in choruses round a singer and in pairs; Delvers at play, running round each other, and racing in files |
| Galleries | Bubbler, Ferryback | Schools of Bubblers, one wide whirl of them, and pairs; Ferrybacks slow in files along the walkway and a resting pair below |
| Hollows | Inkmite, Cinderwalker | Inkmites scurrying in swarms and sitting in rings under the decks, pairs on the decks; Cinderwalkers on routes between the posts, round an ember-keeper, and in pairs |
| Branches | Drifter | Great slow rings in the hall's air, pairs, a loose drift |
| Canopy (the leaves) | Leafling | Clouds of Leaflings, quick dancing rings, many pairs, pairs at play |
| Stars (heaven) | Star-mite | Small constellations on the pads, some round a bright one, and pairs; the stair fills the disc, so they live on the pads |

About 300 creatures live in the tree in a run; a story holds from about 20 (the branches) to about 60 (the rings). A flock stands on cells that hold it: on the floor, or up on the decks and the gallery, never on the stairs.

## The outer biomes

Past the biomes' blend (1 250 blocks from the tree's axis) flocks are scattered over the land, never in the plain Void and never on the sea, never in the worm's basin and never by the village or the temple.

| Zone | Who lives there |
|---|---|
| Forest (the mountains' grassy foothills, among the trees) | Leaflings (clouds and rings), Chirpers (choruses and pairs), Mosslings (round an old one), Rootlings (files and wide processions), Wonders (pairs and clouds, shyer than in the tree) |
| Heights (the bare stone and ice of the massif) | Delvers (files and play), Drifters (wide rings and pairs, flying higher) |
| Ice (the north) | Huddlers: tight circles, circles round one, and migrations in file |
| Desert (the dunes) | Cinderwalkers: caravans in file, circles round one, pairs |

The land is cut into cells of 44 blocks; each cell of a zone has a chance to hold one flock (forest 70%, ice 60%, heights 50%, desert 40%). The same run always puts the same flocks in the same places.

## Near and far

A flock appears whole when the player comes within about 48 blocks of it in the tree (a story's ceiling hides the stories above and below) and 64 blocks in the biomes, and quietly leaves when the player is past 62 or 80 blocks; at most 110 habitat creatures live at once, the nearest first. A creature that grew keeps its size and tags when its flock comes back or a saved run resumes; its growth gift is never rolled twice. Older saves have no recorded habitat memory and load normally.

## Harm and healing

They are the same creatures as below: positive intentions heal them and make them grow, negative ones send them into the blocks (the positive-only kinds ignore them), and they never die. In a habitat no room ever clears, so a creature sent into the blocks comes back whole after 25 seconds. A creature that falls out of its home (through a stair's gap) is set back in its place when the player is not looking at it.

## The genocide route

Killing every creature of the tree is not an achievement: it is a curse, and it falls only when the player has killed **all** of them, every creature of every one of the seven stories. Each one the player's own harm sends into the blocks counts as killed for the rest of the run (it still comes back after 25 seconds, so the count is cumulative); one left alive anywhere in the tree, and nothing happens. Lava, fire and projections never kill one for the player, and the creatures of the outer biomes never count. When the last one falls, the screen darkens, a card reads **Genocide route — Guilt torments you**, and for the rest of the run the player's damage, jump and pace are halved. It can only happen once all seven stories have grown, so a creature the player never met still counts as alive. A new run lifts it.
