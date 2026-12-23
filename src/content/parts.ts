// What a projection leaves behind when it is released (docs/design/built/projections/PARTS.md): flesh, heart, mind or
// essence, named after the pattern it came from. Parts are collectible and sit in the inventory,
// but they have no effect: they are not items and never enter the Inventory.

import type { Rng } from '../core/rng';
import type { ItemIcon } from '../items/types';
import { pal } from './palette';
import { bestiaryPartIcon, familyPartIcon, hasSpecialPartArt, PART_ICONS } from './part-icons';
import { partFamilyOf, type PartFamily } from './patterns';

export const PART_KINDS = ['flesh', 'heart', 'mind', 'essence'] as const;
export type PartKind = (typeof PART_KINDS)[number];

/** Chance per release, per kind (docs/design/built/projections/PARTS.md). Rolled in this order, so the order is part of the seed's meaning. */
export const PART_CHANCE: Record<PartKind, number> = { flesh: 0.3, mind: 0.12, heart: 0.05, essence: 0.02 };

/** The same ordinary item is shared across every source in one family. */
export interface FamilyPart {
  id: string;
  family: PartFamily;
  kind: PartKind;
  icon: ItemIcon;
}

const familyParts = new Map<string, FamilyPart>();
export function familyPart(family: PartFamily, kind: PartKind): FamilyPart {
  const id = `family-part.${family}.${kind}`;
  let item = familyParts.get(id);
  if (!item) {
    item = { id, family, kind, icon: familyPartIcon(family, kind) };
    familyParts.set(id, item);
  }
  return item;
}

export interface PartDef {
  /** Per-instance carried marker; catalogue definitions never set it. */
  unexpectedSpent?: true;
  /** Stable source-specific key: also preserves provenance in old run saves. */
  id: string;
  /** Public identity shared within the kind and family, unless this is a named special. */
  familyItem?: FamilyPart;
  source: string;
  kind: PartKind;
  name: string;
  description: string;
  color: number;
  icon: ItemIcon;
}

const part = (source: string, kind: PartKind, name: string, description: string): PartDef => {
  const id = `${source}.${kind}`;
  const family = partFamilyOf(source);
  const familyItem = family && !hasSpecialPartArt(id) ? familyPart(family, kind) : undefined;
  const icon = familyItem?.icon ?? PART_ICONS[id] ?? bestiaryPartIcon(source, kind);
  return { id, source, kind, name, description, color: pal('bone.dim'), icon, ...(familyItem ? { familyItem } : {}) };
};

/** Peaceful Roots/Tree beings can offer a trace without being harmed. */
export const IMAGINATION_NAMES: Readonly<Record<string, string>> = {
  wonder: 'Wonder', rootling: 'Rootling', mossling: 'Mossling', chirper: 'Chirper', delver: 'Delver',
  bubbler: 'Bubbler', ferryback: 'Ferryback', drifter: 'Drifter', inkmite: 'Inkmite',
  cinderwalker: 'Cinderwalker', huddler: 'Huddler', leafling: 'Leafling', 'star-mite': 'Star-mite',
};
const IMAGINATION_PARTS: readonly PartDef[] = Object.entries(IMAGINATION_NAMES).flatMap(([source, name]) =>
  (['flesh', 'mind', 'heart', 'essence'] as const).map(kind =>
    part(source, kind, `${kind === 'flesh' ? 'Body' : kind[0].toUpperCase() + kind.slice(1)} of ${name}`, 'A gift from a being of imagination.')));

export const PARTS: readonly PartDef[] = [
  ...IMAGINATION_PARTS,
  part('doubt', 'flesh', "Body of Doubt", 'Heavy from carrying every maybe.'),
  part('doubt', 'heart', "Heart of Doubt", 'The breath before a yes or a no, kept.'),
  part('doubt', 'mind', "Mind of Doubt", 'A question with no question mark.'),
  part('doubt', 'essence', "Doubt's upright light", 'A light that stands up when nothing else does.'),
  part('critic', 'flesh', "Body of the Inner Critic", 'Lined, and marked in advance.'),
  part('critic', 'heart', "Heart of the Inner Critic", 'A small mark that counts what was wrong.'),
  part('critic', 'mind', "The Lectern's silk", 'A long silk thread, drawn out of the margin.'),
  part('critic', 'essence', "The Lectern's blank page", 'Nothing written yet. Nothing judged yet.'),
  part('panic', 'flesh', "Panic's cracked husk", 'The shell that broke and kept its shape.'),
  part('panic', 'heart', "Heart of Panic", 'A warm spark held shut, not burning out.'),
  part('panic', 'mind', "Mind of Panic", 'A bell that rang once and never stopped.'),
  part('panic', 'essence', "Panic's shut eyes", 'Eyes closed, so nothing else can come in.'),
  part("autopilot", "flesh", "Body of Autopilot", "Worn smooth by the same road, every day."),
  part("autopilot", "heart", "Heart of Autopilot", "A small circle that never stops turning."),
  part("autopilot", "mind", "Mind of Autopilot", "Written once, followed without reading."),
  part("autopilot", "essence", "Autopilot's first look up", "The moment it looked up and saw the room."),
  part("craving", "flesh", "Body of Craving", "A cup that is never full."),
  part("craving", "heart", "Heart of Craving", "The one more that was never enough."),
  part("craving", "mind", "Mind of Craving", "A wish that keeps asking for the next."),
  part("craving", "essence", "Craving's stillness", "What it felt when it finally stopped pulling."),
  part("impulse", "flesh", "Body of Impulse", "Drawn tight before the leap."),
  part("impulse", "heart", "Heart of Impulse", "A coil that wants the air."),
  part("impulse", "mind", "Mind of Impulse", "The thought that came first."),
  part("impulse", "essence", "Impulse's landing", "Soft, once, and then still."),
  part("avoidance", "flesh", "Avoidance's shell", "A block that hides what it holds."),
  part("avoidance", "heart", "Heart of Avoidance", "Closed so nothing can be seen."),
  part("avoidance", "mind", "Mind of Avoidance", "A look that never lands."),
  part("avoidance", "essence", "Avoidance's open shell", "The shell opened, and the eyes sat outside it."),
  part("procrastination", "flesh", "Body of Procrastination", "A crate with the lid still shut."),
  part("procrastination", "heart", "Heart of Procrastination", "A sleep taken for a reason."),
  part("procrastination", "mind", "Mind of Procrastination", "The word that puts things off."),
  part("procrastination", "essence", "Procrastination's box", "A box given back, opened at last."),
  part("distraction", "flesh", "Body of Distraction", "Wings folded to look at something new."),
  part("distraction", "heart", "Heart of Distraction", "A quick pulse for every new thing."),
  part("distraction", "mind", "Mind of Distraction", "The first thought of every thought."),
  part("distraction", "essence", "Distraction's landing", "It lands and looks at you for once."),
  part("undertow", "flesh", "Body of Overload", "Foam that pulls the feet down."),
  part("undertow", "heart", "Heart of Overload", "The breath held under the surface."),
  part("undertow", "mind", "Mind of Overload", "A thought that fills every room of you."),
  part("undertow", "essence", "Undertow's still water", "The wave lying flat at last."),
  part("rumination", "flesh", "Body of Rumination", "Six segments of the same loop."),
  part("rumination", "heart", "Heart of Rumination", "One more lap, and then another."),
  part("rumination", "mind", "Mind of Rumination", "The same question, turned again."),
  part("rumination", "essence", "Rumination's ring", "A closed ring that opens at last."),
  part("scarcity", "flesh", "Body of Scarcity", "A pouch turned out at last."),
  part("scarcity", "heart", "Heart of Scarcity", "What was kept against the day it was needed."),
  part("scarcity", "mind", "Mind of Scarcity", "A tally that never adds up to enough."),
  part("scarcity", "essence", "Scarcity's plenty", "Everything there was, all along."),
  part("resentment", "flesh", "Resentment's thread", "A held thread, let go."),
  part("resentment", "heart", "Heart of Resentment", "A bitter pool that dries behind it."),
  part("resentment", "mind", "Mind of Resentment", "Every hurt, kept in order."),
  part("resentment", "essence", "Resentment's open hand", "The hook let go."),
  part("gloom", "flesh", "Body of Despondency", "Water carried more than a cloud should."),
  part("gloom", "heart", "Heart of Despondency", "One drop, cold, on the back of the hand."),
  part("gloom", "mind", "Mind of Despondency", "The grey that comes before the grey."),
  part("gloom", "essence", "Gloom's dry patch", "The floor, dry again."),
  part("second-guessing", "flesh", "Body of Insecurity", "Heavier than the first doubt."),
  part("second-guessing", "heart", "Heart of Insecurity", "The breath before the second yes."),
  part("second-guessing", "mind", "Mind of Insecurity", "A question with two hooks."),
  part("second-guessing", "essence", "Second-Guessing's standing light", "Upright, when it stops checking."),
  part("alarm", "flesh", "Alarm's cracked shell", "The shell that broke and kept its shape."),
  part("alarm", "heart", "Heart of Alarm", "Rays folded in one by one."),
  part("alarm", "mind", "Mind of Alarm", "A bell that rang for everyone."),
  part("alarm", "essence", "Alarm's shut eyes", "Eyes closed on the warning."),
  part("backlog", "flesh", "Body of Diogenes", "Crates piled and leaning."),
  part("backlog", "heart", "Heart of Diogenes", "The one that was going to fall."),
  part("backlog", "mind", "Mind of Diogenes", "Everything I will get to."),
  part("backlog", "essence", "Backlog's neat pile", "The stack sitting down, crate by crate."),
  part("noise", "flesh", "Body of Noise", "Small plates that catch everything."),
  part("noise", "heart", "Heart of Noise", "A flicker for every wish."),
  part("noise", "mind", "Mind of Noise", "Each one a small wish to feel something."),
  part("noise", "essence", "Noise's closed eyes", "A row of cold eyes, closing."),
  part("perfectionism", "flesh", "Perfectionism's plate", "A plate of the shell, mended in gold."),
  part("perfectionism", "heart", "Heart of Perfectionism", "A small rough figure under the shell."),
  part("perfectionism", "mind", "Mind of Perfectionism", "The line that moves each time you reach it."),
  part("perfectionism", "essence", "Perfectionism's seam", "Gold where it broke, and whole."),
  part("not-yet", "flesh", "Body of Never Enough", "A plate mended and mended again."),
  part("not-yet", "heart", "Heart of Never Enough", "One repair every four seconds."),
  part("not-yet", "mind", "Mind of Never Enough", "A wait with no end in sight."),
  part("not-yet", "essence", "Not Yet's kneel", "Whole, and kneeling at last."),
  part("comparison", "flesh", "Body of Comparison", "A dark slab taller than you."),
  part("comparison", "heart", "Heart of Comparison", "Your own shot, returned cold."),
  part("comparison", "mind", "Mind of Comparison", "A measure taken against someone else."),
  part("comparison", "essence", "Comparison's shoulder", "Standing beside you, not ahead."),
  part("hall-of-mirrors", "flesh", "Body of The Hall of Mirrors", "A slab of glass that bends the light."),
  part("hall-of-mirrors", "heart", "Heart of The Hall of Mirrors", "The angle that changes when one breaks."),
  part("hall-of-mirrors", "mind", "Mind of The Hall of Mirrors", "Your shot, coming back from elsewhere."),
  part("hall-of-mirrors", "essence", "Hall of Mirrors' room", "The room showing only itself, for a moment."),
  part("paralysis", "flesh", "Body of Paralysis", "A hook driven into the ground."),
  part("paralysis", "heart", "Paralysis' thread", "A slow cold thread, fastened."),
  part("paralysis", "mind", "Mind of Paralysis", "The moment you were told not to move."),
  part("paralysis", "essence", "Paralysis' ground", "The ground, which never moved."),
  part("margin", "flesh", "Body of The Margin", "A page with a note in the margin."),
  part("margin", "heart", "Heart of The Margin", "A mark that stays on the floor."),
  part("margin", "mind", "Mind of The Margin", "Something else to say, about you."),
  part("margin", "essence", "The Margin's blank page", "A page left blank, drifting down."),
  part("tribunal", "flesh", "Body of The Tribunal", "A bar of three posts under one roof."),
  part("tribunal", "heart", "Heart of The Tribunal", "Three voices agreed in order."),
  part("tribunal", "mind", "Mind of The Tribunal", "One voice repeated until it sounds like everyone."),
  part("tribunal", "essence", "The Tribunal's blank pages", "Three pages falling together, blank."),
  part("dread", "flesh", "Dread's hard ring", "A ring of the same shell, turned outward."),
  part("dread", "heart", "Heart of Dread", "Waiting for the bad thing, always."),
  part("dread", "mind", "Mind of Dread", "The ring that is coming."),
  part("dread", "essence", "Dread's still circle", "A circle on the floor that fades."),
  part("reactivity", "flesh", "Body of Reactivity", "A head lowered, a block from you."),
  part("reactivity", "heart", "Heart of Reactivity", "The floor scraped before the run."),
  part("reactivity", "mind", "Mind of Reactivity", "It was guarding something."),
  part("reactivity", "essence", "Reactivity's stop", "The moment it stopped, and saw."),
  part("sulk", "flesh", "Body of Sulk", "Mud, running off a back."),
  part("sulk", "heart", "Heart of Sulk", "Two eyes above the marsh."),
  part("sulk", "mind", "Mind of Sulk", "A hurt that did not need saying."),
  part("sulk", "essence", "Sulk's surfacing", "Up, and staying up."),
  part("shoulds", "flesh", "Body of The Shoulds", "A bracket set in a wall."),
  part("shoulds", "heart", "Heart of The Shoulds", "A rule holding up the wall."),
  part("shoulds", "mind", "Mind of The Shoulds", "A wall that was only a rule."),
  part("shoulds", "essence", "The Shoulds' fall", "Out of the frame, lying down."),
  part("dogma", "flesh", "Body of Dogma", "A tablet of stone, one rule carved."),
  part("dogma", "heart", "Heart of Dogma", "The tablet split down the middle."),
  part("dogma", "mind", "Mind of Dogma", "The one rule, simpler than a world."),
  part("dogma", "essence", "Dogma's blank stone", "Under the rule, the stone is blank."),
  part("burnout", "flesh", "Body of Burnout", "Dark stone that has burned for too long."),
  part("burnout", "heart", "Heart of Burnout", "The last ember of the run."),
  part("burnout", "mind", "Mind of Burnout", "Faster, faster, and still not enough."),
  part("burnout", "essence", "Burnout's cold hearth", "A hearth gone cold, sitting down."),
  part("spark", "flesh", "Body of Startle", "A cinder of a conductor."),
  part("spark", "heart", "Heart of Startle", "One last crackle, grounded."),
  part("spark", "mind", "Mind of Startle", "Always on edge, so nothing surprises it."),
  part("spark", "essence", "Spark's rest", "It grounded, and went still."),
  part("pretence", "flesh", "Body of Pretence", "A mask that lies face up."),
  part("pretence", "heart", "Heart of Pretence", "A small face, briefly honest."),
  part("pretence", "mind", "Mind of Pretence", "Worn so no one would ask."),
  part("pretence", "essence", "Pretence's hollow back", "Hollow, where the mask was held."),
  part("shortcut", "flesh", "Body of The Easy Way Out", "A crack opened in a wall."),
  part("shortcut", "heart", "Heart of The Easy Way Out", "Pointing, honestly, at the real door."),
  part("shortcut", "mind", "Mind of The Easy Way Out", "The way that was the way."),
  part("shortcut", "essence", "Shortcut's real door", "The door that was there all along."),
  part("numbness", "flesh", "Body of Apathy", "Rime melting off drop by drop."),
  part("numbness", "heart", "Heart of Apathy", "Warm for one frame, then gone."),
  part("numbness", "mind", "Mind of Apathy", "Everything frozen so nothing could hurt."),
  part("numbness", "essence", "Numbness' thaw", "The first thing it has felt."),
  part("cynicism", "flesh", "Body of Cynicism", "A ring that drains the light."),
  part("cynicism", "heart", "Heart of Cynicism", "A ring shrunk to a dot."),
  part("cynicism", "mind", "Mind of Cynicism", "Nothing matters, decided first."),
  part("cynicism", "essence", "Cynicism's one thing", "Released, one thing did matter."),
  part("isolation", "flesh", "Body of Isolation", "A wall of ice, the first one."),
  part("isolation", "heart", "Heart of Isolation", "A cell alone with you in it."),
  part("isolation", "mind", "Mind of Isolation", "Walls built to be safe."),
  part("isolation", "essence", "Isolation's open ground", "The last wall melted, the ground open."),
  part("what-if", "flesh", "Body of What If It Goes Wrong?", "A shard of the last release."),
  part("what-if", "heart", "Heart of What If It Goes Wrong?", "The last move, played again."),
  part("what-if", "mind", "Mind of What If It Goes Wrong?", "What could have been done differently."),
  part("what-if", "essence", "What If's last shard", "The last shard rising, and released."),
  part('ice-giant', 'flesh', 'Ice giant flesh', 'A trace left by a creature of the exterior.'),
  part('ice-giant', 'mind', 'Ice giant mind', 'A trace left by a creature of the exterior.'),
  part('ice-giant', 'heart', 'Ice giant heart', 'A trace left by a creature of the exterior.'),
  part('mountain-goat', 'flesh', 'Mountain goat flesh', 'A trace left by a creature of the exterior.'),
  part('mountain-goat', 'mind', 'Mountain goat mind', 'A trace left by a creature of the exterior.'),
  part('mountain-goat', 'heart', 'Mountain goat heart', 'A trace left by a creature of the exterior.'),
  part('golden-eagle', 'flesh', 'Golden eagle flesh', 'A trace left by a creature of the exterior.'),
  part('golden-eagle', 'mind', 'Golden eagle mind', 'A trace left by a creature of the exterior.'),
  part('golden-eagle', 'heart', 'Golden eagle heart', 'A trace left by a creature of the exterior.'),
  part('harbour-ray', 'flesh', 'Harbour ray flesh', 'A trace left by a creature of the exterior.'),
  part('harbour-ray', 'mind', 'Harbour ray mind', 'A trace left by a creature of the exterior.'),
  part('harbour-ray', 'heart', 'Harbour ray heart', 'A trace left by a creature of the exterior.'),
  part('harbour-shark', 'flesh', 'Harbour shark flesh', 'A trace left by a creature of the exterior.'),
  part('harbour-shark', 'mind', 'Harbour shark mind', 'A trace left by a creature of the exterior.'),
  part('harbour-shark', 'heart', 'Harbour shark heart', 'A trace left by a creature of the exterior.'),
];

export const PART_BY_ID: ReadonlyMap<string, PartDef> = new Map(PARTS.map(p => [p.id, p]));

/** The parts a release of `source` leaves, one roll per kind. A source with no parts yields none. */
export function rollParts(rng: Rng, source: string): PartDef[] {
  if (source in IMAGINATION_NAMES) return []; // these are gifts, not defeat drops
  const out: PartDef[] = [];
  for (const kind of ['flesh', 'mind', 'heart', 'essence'] as const) {
    if (!rng.chance(PART_CHANCE[kind])) continue;
    const def = PARTS.find(p => p.source === source && p.kind === kind);
    if (def) out.push(def);
  }
  return out;
}

/** One seeded part for a genuine exterior defeat; never rolls essence. */
export function exteriorPart(rng: Rng, source: string): PartDef | null {
  const kind = rng.pick(['flesh', 'mind', 'heart'] as const);
  return PART_BY_ID.get(`${source}.${kind}`) ?? null;
}
