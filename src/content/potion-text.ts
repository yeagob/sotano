import { t } from '../i18n';
import { itemText } from '../i18n/content';
import { ITEM_BY_ID } from './items';
import { flaskSips, POTIONS, sipSeconds, sipsLeft, type Flask, type PotionId } from './potions';

function echoParams(f: Flask) {
  const d = f.echo ? ITEM_BY_ID.get(f.echo) : undefined;
  const tx = d ? itemText(d) : null;
  return { item: tx?.name ?? '', itemEffect: tx?.effect ?? '' };
}

export function flaskName(f: Flask): string {
  const def = POTIONS[f.potion];
  return def.echo ? t(def.name, echoParams(f)) : t(def.name);
}

export function flaskEffect(f: Flask): string {
  const def = POTIONS[f.potion];
  const rooms = sipSeconds(f);
  return def.echo ? t(def.effect, { rooms, ...echoParams(f) }) : t(def.effect, { rooms });
}

export const potionPhrase = (potion: PotionId): string => t(POTIONS[potion].phrase);

export function flaskSipsText(f: Flask): string {
  const total = flaskSips(f.potion);
  return total > 1 ? t('potion.sips', { n: sipsLeft(f), total }) : '';
}
