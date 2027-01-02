import { t, onLocaleChange } from '../i18n';
import { createEgoJournal } from '../ego/dialogue/journal';
import { createDreamAnswers } from './dream-answers';

const PREFERENCE = 'sotano.ego.run-journal.enabled';
export function userJournalStorage(): Storage | null {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}
export function localHistoryEnabled(storage=userJournalStorage()): boolean {
  try { return storage?.getItem(PREFERENCE)==='yes'; } catch { return false; }
}

/** Opt-in comes from the explicit notice in Options. Never reports to a server. */
export function initEgoJournalSettings() {
  const panel = document.querySelector<HTMLElement>('[data-menu-page="journal"]');
  const button = document.querySelector<HTMLButtonElement>('#ego-journal-opt-in');
  const clear = document.querySelector<HTMLButtonElement>('#ego-journal-clear');
  const entries = document.getElementById('ego-journal-entries'), status = document.getElementById('ego-journal-status');
  if (!panel || !button || !clear || !entries || !status) return;
  const storage = userJournalStorage(), journal = createEgoJournal(storage), dreams = createDreamAnswers(() => storage);
  const draw = () => {
    const enabled = localHistoryEnabled(storage);
    button.setAttribute('aria-checked', String(enabled)); button.textContent = t(enabled?'journal.on':'journal.off');
    const all = journal.list();
    clear.disabled = all.length===0 && dreams.record().entries.length===0;
    entries.replaceChildren(...[...all].reverse().map(({summary}) => {
      const row=document.createElement('li');
      row.textContent=t('journal.line',{time:Math.round(summary.durationSeconds/60),floor:summary.maxFloor,rooms:summary.roomsCleared,allies:summary.allied});
      return row;
    }));
  };
  button.addEventListener('click',()=>{
    try {
      if(!storage)throw new Error('storage');
      storage.setItem(PREFERENCE,localHistoryEnabled(storage)?'no':'yes');
      status.textContent='';
      document.dispatchEvent(new Event('ego-history-changed'));
    } catch { status.textContent=t('journal.error'); }
    draw();
  });
  clear.addEventListener('click',()=>{
    if(!globalThis.confirm(t('journal.clearAsk')))return;
    status.textContent=t([journal.clear(),dreams.clear()].every(Boolean)?'journal.cleared':'journal.error');
    document.dispatchEvent(new Event('ego-history-changed'));
    draw();
  });
  new MutationObserver(draw).observe(panel,{attributes:true,attributeFilter:['hidden']});
  onLocaleChange(draw);
  draw();
}
