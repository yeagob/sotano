import type { Bus } from '../audio/mix';
import type { MessageKey } from '../i18n';

/**
 * The two mute switches on the menu (issue #217): the message that names a bus and says whether it sounds.
 * Pure, so the label rule is tested without a DOM (landing.ts draws the buttons).
 */
const LABEL: Record<Bus, { on: MessageKey; off: MessageKey }> = {
  music: { on: 'intro.music.on', off: 'intro.music.off' },
  sfx: { on: 'intro.effects.on', off: 'intro.effects.off' },
};

/** The label of a mute switch: "Music: on" while the bus sounds, "Music: off" while the player has muted it. */
export function muteLabelKey(bus: Bus, muted: boolean): MessageKey {
  return muted ? LABEL[bus].off : LABEL[bus].on;
}
