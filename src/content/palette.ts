// The one palette of The Roots (docs/art/DECISIONS.md §3, art guide §3).
// Every colour in the game is a named token here. Content and renderers refer to tokens,
// never to hex, so a colour can be changed in one place and tested as a whole.
// Vessel Light: dark, cold, quiet matter; warm light is earned and belongs to the player.

import { SKY_BLOCKS_PALETTE } from './palette/sky-blocks';
import { SKY_ELEPHANT_PALETTE } from './palette/sky-elephant';
import { SKY_HORSE_PALETTE } from './palette/sky-horse';
import { SKY_KOALA_PALETTE } from './palette/sky-koala';
import { SKY_LION_PALETTE } from './palette/sky-lion';
import { SKY_PANDA_PALETTE } from './palette/sky-panda';
import { SKY_TOTALITY_PALETTE } from './palette/sky-totality';
import { MEDITATION_PALETTE } from './palette/meditation';
import { DEEP_MATTER_PALETTE } from './palette/deep-matter';
import { TREE_COURSE_PALETTE } from './palette/tree-course';
import { CHAKRA_PALETTE } from './palette/chakras';
import { OUTER_ATMOSPHERE_PALETTE } from './palette/outer-atmosphere';
import { MOUNTAIN_WILDLIFE_PALETTE } from './palette/mountain-wildlife';

export const PALETTE = {
  // Approved The Roots quote-card palette, shared by exported wall panels.
  'shareCard.rim': '#A67D4F',
  'shareCard.inner': '#466569',
  'shareCard.corner': '#E8A65A',
  'shareCard.edge': '#88764F',
  'shareCard.link': '#EDC68D',
  'shareCard.back': '#040C15',

  // Ink, bone and ash: shared darks and paper.
  'ink.void': '#0E0B10',
  'ink.line': '#14111C',
  'ink.panel': '#17120F',
  'ink.bevel': '#3A2F27',
  'ink.ash': '#3A3236',
  'ui.night': '#0E1022',
  'bone.paper': '#EDE4D0',
  'bone.dim': '#C4B8A3',
  'bone.faded': '#9A8F84',

  // Patience: a warm bow and quiet charge indicator, shared by its icon and its HUD.
  'patience.bow': '#D8AD67', 'patience.string': '#AE9B7C', 'patience.arrow': '#FFF1C7', 'patience.ray': '#F3D982',
  'patience.charge': '#D8C797', 'patience.ready': '#FFF1BD', 'patience.glow': '#FFEBA6',

  // World neutrals: floor rock ramps (outline, dark, base, hi).
  'rock.f1.outline': '#2A211A', 'rock.f1.dark': '#45372B', 'rock.f1.base': '#6B5442', 'rock.f1.hi': '#866A52',
  'rock.f2.outline': '#1F242C', 'rock.f2.dark': '#343A44', 'rock.f2.base': '#4E5560', 'rock.f2.hi': '#69717C',
  'rock.f3.outline': '#1D1C26', 'rock.f3.dark': '#302F3B', 'rock.f3.base': '#4B4A58', 'rock.f3.hi': '#64627A',
  'rock.f4.outline': '#140F19', 'rock.f4.dark': '#241D2B', 'rock.f4.base': '#3B3043', 'rock.f4.hi': '#52455D',
  'rock.source.dark': '#1F1A22', 'rock.source.base': '#2F2833',

  // The light: the player's ramp.
  'light.core': '#FFF1C8',
  'light.hot': '#FFD77A',
  'light.gold': '#F2C14E',
  'light.ember': '#EAA640',
  'light.dusk': '#B8502A',

  // Helix of Life: the approved complementary strands and luminous tips, by intention polarity.
  'helix.positive.first': '#40B8D5', 'helix.positive.second': '#9664C7',
  'helix.negative.first': '#D17C45', 'helix.negative.second': '#9A4F82',
  'helix.positive.tip': '#FFE6A0', 'helix.negative.tip': '#FF9B58',

  // Life: red is reserved for it.
  'life.heart': '#D9434F',
  'life.dark': '#7A1E2A',
  'life.empty': '#4A2226',
  'life.rim': '#7A3A3E',

  // Heart kinds (DECISIONS §10.6): every heart is life. Blue is an ultramarine kept ΔE ≥ 20 from the
  // cold and from Emotion; stone is a warm grey for gold cracks; blood is a crimson under life.heart;
  // the berserker's ember burns inside an obsidian shell. The star heart is the light's own ramp.
  'heart.blue.base': '#4E4CFF', 'heart.blue.dark': '#1D1A80',
  // The black heart (issue #154): soot-black, a violet-tinged ink that stays off the cold ramp and off
  // the obsidian of the berserker heart; its paper glint keeps the outline readable on the dark HUD.
  'heart.black.base': '#3A3442', 'heart.black.dark': '#16131C',
  'heart.stone.dark': '#48433D', 'heart.stone.base': '#6E6860', 'heart.stone.hi': '#968E83',
  'heart.blood.base': '#9B1236',
  'heart.berserker.ember': '#FF8C1A',

  // Attacks that deal damage: a second red, never life (issue #47, DECISIONS §3.4). Their live marks and
  // shots read red; their particles and decoration stay pale blue-white (the cold ramp).
  'attack.red.dim': '#9C2620',
  'attack.red.base': '#F23D33',
  // The warning of an attack that deals damage (owner ruling 2026-10-31, DECISIONS §3.4 amendment 2):
  // yellow until the blow lands, then red. A lemon yellow, not the player's gold (ΔE ≥ 20 from every
  // light.* token under normal vision), and never a light.* name, so the light scan still holds.
  'attack.warn.base': '#EEE33C',
  'attack.warn.dim': '#A8A02E',

  // The colour tiers' bodies (owner, issue #338; DECISIONS §14.6): a hostile Yellow is a loud, green-leaning
  // yellow (ΔE ≥ 20 from light.gold under normal, deutan and protan vision), a hostile Red a red kept ΔE ≥ 20
  // from life.heart under every simulation. Never light.* names. (An ally is the inversion of its colours: tiers.ts allyColor.)
  'tier.yellow.dark': '#8C8800', 'tier.yellow.base': '#F5F000', 'tier.yellow.hi': '#FFFA70',
  'tier.red.dark': '#7A1010', 'tier.red.base': '#E01E1E', 'tier.red.hi': '#FF3B1F',

  // The five paths: base, glow, dark and the shadow a projection takes. Miracles (the fifth,
  // placed first by the owner) is magenta: the one hue the rainbow lacks, made where its two ends meet
  // (DECISIONS §3.5 amendment, 2026-11-02).
  'path.milagros.base': '#DE42A2', 'path.milagros.glow': '#FF7AC8', 'path.milagros.dark': '#7C1A5A', 'path.milagros.shadow': '#5E3652',
  'path.body.base': '#3FCF7F', 'path.body.glow': '#81E9AF', 'path.body.dark': '#276E46', 'path.body.shadow': '#36634A',
  'path.emotion.base': '#7AA3D4', 'path.emotion.glow': '#8EC1FF', 'path.emotion.dark': '#365981', 'path.emotion.shadow': '#364A63',
  'path.mind.base': '#B074FA', 'path.mind.glow': '#D5B3FF', 'path.mind.dark': '#5D1AB0', 'path.mind.shadow': '#4A3663',
  'path.will.base': '#CA7622', 'path.will.glow': '#E8803F', 'path.will.dark': '#66411C', 'path.will.shadow': '#634D36',

  // The cold: the projections' side.
  // The Illusion of Separation: owner-authored exception for the final room.
  // These are dark iron reds, never the active life, path or warning tokens.
  'ego.iron.black': '#120C10',
  'ego.iron.soot': '#24131A',
  'ego.iron.oxide': '#3F1C26',
  'ego.iron.rust': '#642A35',
  'ego.iron.edge': '#8B3B44',
  'ego.iron.cut': '#AD5860',
  'cold.deep': '#2A2F45',
  'cold.dim': '#6F7891',
  'cold.rim': '#8E98B4',
  'cold.body': '#B9C6E6',
  'cold.white': '#EEF2FA',
  'captive.smoulder': '#4A1E12',
  'captive.ember': '#8F3A1C',
  'mood.held': '#2A3550',

  // Bridge materials (never emissive).
  'brass.dark': '#5E4F2A', 'brass.base': '#8F7A45', 'brass.hi': '#B9A26A',
  'iron.dark': '#4D525A', 'iron.base': '#737982', 'iron.hi': '#A8AEB6',
  'limestone.dark': '#7D7770', 'limestone.base': '#A39C93', 'limestone.hi': '#CFC8BE',
  'copper.dark': '#8A5A3A', 'copper.base': '#B07A52', 'copper.hi': '#D4A27A',
  // The great worm's head (#648): a dark copper, red at most 55, so each swallowed blast (+100 red) reads apart.
  'darkcopper.dark': '#21160F', 'darkcopper.base': '#2C1D14', 'darkcopper.hi': '#37251A',

  // Sky, fog and transitions.
  'sky.dawnLow': '#E8573C',
  'sky.dawnHigh': '#BFD8F0',
  'sky.day': '#8FC4E8',
  'sky.horizon': '#F3E2C4',
  'sky.albedo': '#F4F1EA',
  'fog.warm': '#3A2E14',
  'fog.f1': '#1E1712',
  'fog.f2': '#121A22',
  'fog.f3': '#15151F',
  'fog.f4': '#0C0910',
  'fog.ego-collapse': '#090D14',
  'fog.ego': '#000000', // the floor-ten void, not a local light

  // Material ramps (outline, dark, base, hi): DECISIONS §6.2. Brick and door frames take rock.f1.
  'mat.dirt.outline': '#2E1F14', 'mat.dirt.dark': '#4F3624', 'mat.dirt.base': '#6B4A30', 'mat.dirt.hi': '#87603F',
  'mat.grass.outline': '#24361A', 'mat.grass.dark': '#3D5A2A', 'mat.grass.base': '#557A37', 'mat.grass.hi': '#78A24A',
  'mat.stone.outline': '#2A2A2E', 'mat.stone.dark': '#47474D', 'mat.stone.base': '#626268', 'mat.stone.hi': '#82828A',
  'mat.deepstone.outline': '#121119', 'mat.deepstone.dark': '#22212C', 'mat.deepstone.base': '#33313F', 'mat.deepstone.hi': '#4A4759',
  'mat.crate.outline': '#2E1D0F', 'mat.crate.dark': '#5A3A1E', 'mat.crate.base': '#7D5530', 'mat.crate.hi': '#A3743E',
  'mat.obsidian.outline': '#07050C', 'mat.obsidian.dark': '#140F20', 'mat.obsidian.base': '#221935', 'mat.obsidian.hi': '#3B2B55', 'mat.obsidian.accent': '#6E58A0',
  'mat.bedrock.outline': '#060507', 'mat.bedrock.dark': '#0E0D10', 'mat.bedrock.base': '#18161B', 'mat.bedrock.hi': '#24212A',
  'mat.seed.dark': '#1E1626', 'mat.seed.base': '#2A2233', 'mat.seed.hi': '#3A3046',
  // Building materials: each floor builds its rooms from its own (DECISIONS §6.5).
  'mat.loam.outline': '#423624', 'mat.loam.dark': '#645237', 'mat.loam.base': '#846D4D', 'mat.loam.hi': '#968163',
  'mat.flagstone.outline': '#1C1712', 'mat.flagstone.dark': '#312A22', 'mat.flagstone.base': '#443B32', 'mat.flagstone.hi': '#5F564D',
  'mat.rubble.outline': '#393927', 'mat.rubble.dark': '#56583C', 'mat.rubble.base': '#737452', 'mat.rubble.hi': '#868768',
  'mat.wetbrick.outline': '#0D262A', 'mat.wetbrick.dark': '#183E45', 'mat.wetbrick.base': '#27555E', 'mat.wetbrick.hi': '#487079',
  'mat.ashlar.outline': '#293C3B', 'mat.ashlar.dark': '#3F5C59', 'mat.ashlar.base': '#567977', 'mat.ashlar.hi': '#6C8C89',
  'mat.slate.outline': '#3F343F', 'mat.slate.dark': '#604F60', 'mat.slate.base': '#7F697F', 'mat.slate.hi': '#917D91',
  'mat.darkbrick.outline': '#271724', 'mat.darkbrick.dark': '#42293E', 'mat.darkbrick.base': '#5A3C56', 'mat.darkbrick.hi': '#755871',
  // The giant tree (docs/design/built/levels/giant-tree/BARK.md): the bark changes with height, the
  // limbs have their own smooth bark, the crown has its own leaves (DECISIONS §6.2, issue #12).
  'mat.rootbark.outline': '#1C1611', 'mat.rootbark.dark': '#33271D', 'mat.rootbark.base': '#4A3A2B', 'mat.rootbark.hi': '#665240',
  'mat.oldbark.outline': '#2A2C25', 'mat.oldbark.dark': '#474A3E', 'mat.oldbark.base': '#686A5C', 'mat.oldbark.hi': '#8A8D7C',
  'mat.bough.outline': '#3A2B1C', 'mat.bough.dark': '#6B5136', 'mat.bough.base': '#94744F', 'mat.bough.hi': '#B4946A',
  'mat.leaf.outline': '#182A1C', 'mat.leaf.dark': '#2B4A2F', 'mat.leaf.base': '#3F6A40', 'mat.leaf.hi': '#5E8F55',
  'mat.youngleaf.outline': '#2E4219', 'mat.youngleaf.dark': '#4D6E2A', 'mat.youngleaf.base': '#6E963A', 'mat.youngleaf.hi': '#95BC55',

  // Controlled Fury’s approved heart and zigzag ray sprite.
  'item.fury.ray.tip': '#FFE19A',
  'item.fury.heart.shade': '#B73546',
  'item.fury.heart.glint': '#FF9B80',
  'item.fury.heart.edge': '#582730',
  'item.fury.ray.base': '#F29A50',
  'item.fury.heart.fill': '#E85255',
  'item.fury.ray.glow': '#FFC571',

  // The approved transparent bottle sprite (not the world water material).
  'item.hydration.glass': '#B6DCE5', 'item.hydration.waterline': '#73CCEF', 'item.hydration.water': '#347FBA',

  // Elements (DECISIONS §3.8): owned by the world. Fire and lava are the only warm emitters that
  // are not the player's, and they hurt: warmth that isn't yours burns. Water never glows.
  'el.water.body': '#1D4B6E', 'el.water.surface': '#4F9CC8', 'el.water.foam': '#BFE6F2', 'el.water.fog': '#0D2A3A',
  'el.lava.crust': '#1A0703', 'el.lava.crust2': '#3A0D05', 'el.lava.molten': '#C2410C', 'el.lava.hot': '#FF7A1A', 'el.lava.vein': '#FFD25A',
  'el.fire.deep': '#A8200D', 'el.fire.base': '#FF5A1F', 'el.fire.hi': '#FFB13B', 'el.fire.core': '#FFF1A8',
  'el.ember.hot': '#FFD070', 'el.ember.dead': '#5A1A0A', 'el.smoke': '#2B2522',

  // Projection husks (DECISIONS §8.8–8.10): dark husks near-black with a cold rim; the Lectern's cold paper.
  'husk.distraction.dark': '#6027B5', 'husk.distraction.base': '#9148E8', 'husk.distraction.hi': '#BD89FF',
  'husk.doubt.dark': '#1A1520', 'husk.doubt.base': '#262030', 'husk.doubt.hi': '#352C42',
  'husk.panic.dark': '#16100E', 'husk.panic.base': '#1F1714', 'husk.panic.hi': '#2E2219',
  'paper.dark': '#8C93A0', 'paper.base': '#C9CFD8', 'paper.hi': '#E4E8EE',

  // Skin (a player setting, hands only) and the house's jumper.
  'skin.t1': '#F3D2B3', 'skin.t2': '#E2B48F', 'skin.t3': '#B98260',
  'skin.t4': '#9A6844', 'skin.t5': '#6F4A30', 'skin.t6': '#4A3020',
  'cloth.base': '#3D4F73', 'cloth.cuff': '#2C3A57', 'cloth.hi': '#4E6290',

  'living.dark': '#26331F', 'living.base': '#46603D', 'living.hi': '#7A9A62', 'living.glow': '#B5D39A',

  // The presences' materials (D13): the Gardener's root and cave moss, the zones' ore veins (DECISIONS §6.7).
  ...DEEP_MATTER_PALETTE,

  // The giant tree's branch courses (issue #329): one block per platform mechanic (DECISIONS §14.8).
  ...TREE_COURSE_PALETTE,

  ...CHAKRA_PALETTE,
  ...OUTER_ATMOSPHERE_PALETTE,
  ...MOUNTAIN_WILDLIFE_PALETTE,

  // The sky realm (docs/architecture/SKY.md §11): one part per package, never edited here.
  ...SKY_BLOCKS_PALETTE,
  ...SKY_TOTALITY_PALETTE,
  ...SKY_PANDA_PALETTE,
  ...SKY_KOALA_PALETTE,
  ...SKY_ELEPHANT_PALETTE,
  ...SKY_LION_PALETTE,
  ...SKY_HORSE_PALETTE,

  // The Sanctuary, the Boundary's meditation app: its own namespace (DECISIONS §10.8).
  ...MEDITATION_PALETTE,
} as const;

export type PalToken = keyof typeof PALETTE;

/**
 * The five paths, by name. Their glyphs are shown next to the colour, never instead of it. The four
 * element paths are the Platonic solids' silhouettes (cube, sphere, octahedron, tetrahedron); Miracles
 * is the pentagon, the face of the dodecahedron: the fifth solid, the quintessence beyond the four.
 */
export const PATHS = ['milagros', 'body', 'emotion', 'mind', 'will'] as const;
export type PathName = typeof PATHS[number];
export const PATH_GLYPH: Record<PathName, string> = { milagros: '⬟', body: '■', emotion: '●', mind: '◆', will: '▲' };

/** The palette hex as a number, for three.js and canvas painters. Throws on an unknown token. */
export function pal(t: PalToken): number {
  return parseInt(palCss(t).slice(1), 16);
}

/** The palette hex as CSS, for the HUD and the gallery. Throws on an unknown token. */
export function palCss(t: PalToken): string {
  const hex = PALETTE[t];
  if (hex === undefined) throw new Error(`Unknown palette token: ${String(t)}`);
  return hex;
}
