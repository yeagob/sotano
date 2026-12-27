import type { PresenceId, RoomPresence } from '../content/presences';
import { t, type MessageKey } from '../i18n';

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const th = (k: string) => esc(t(k as MessageKey));

export function codexHtml(met: readonly PresenceId[], homes: readonly RoomPresence[]): string {
  const ids: RoomPresence[] = [...new Set<RoomPresence>([...met, ...homes])];
  if (!ids.length) return `<li class="none">${th('codex.empty')}</li>`;
  const row = (label: string, text: string) => `<span><em>${th(label)}</em> ${th(text)}</span>`;
  return ids.map(id => `<li><b>${th(`presence.${id}.name`)}</b>` +
    ((met as readonly RoomPresence[]).includes(id) ? row('codex.asks', `codex.${id}.asks`) + row('codex.gives', `codex.${id}.gives`) : '') +
    (homes.includes(id) ? row('codex.home', `codex.${id}.home`) : '') + '</li>').join('');
}
