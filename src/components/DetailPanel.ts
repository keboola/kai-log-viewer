import { formatDate, formatIso, formatTime, LEVEL_STYLES } from '../format';
import { store, stringifyValue } from '../store';
import type { LogEntry } from '../types';

const escapeText = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const escapeAttr = (s: string): string => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

const renderExtraRow = (k: string, v: unknown): string => {
  const valueStr = stringifyValue(v);
  const valueDisplay = typeof v === 'object' && v !== null ? JSON.stringify(v, null, 2) : valueStr;
  const filterable = typeof v !== 'object' || v === null;
  return `
    <div class="grid grid-cols-[140px_1fr_auto] items-start gap-3 border-b border-slate-800 py-2 last:border-b-0">
      <div class="break-all font-mono text-xs text-emerald-400">${escapeText(k)}</div>
      <div class="break-all font-mono text-xs text-slate-200 whitespace-pre-wrap">${escapeText(valueDisplay)}</div>
      ${
        filterable
          ? `<button data-fk="${escapeAttr(k)}" data-fv="${escapeAttr(valueStr)}"
              class="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-400 hover:border-emerald-500 hover:text-emerald-300"
              title="Filter to rows where ${escapeText(k)} = this value"
            >filter</button>`
          : '<span></span>'
      }
    </div>
  `;
};

const renderEntry = (e: LogEntry): string => {
  const styles = LEVEL_STYLES[e.level];
  const time = formatTime(e.time);
  const date = formatDate(e.time);
  const iso = formatIso(e.time);
  const extras = Object.entries(e.extra);
  const meta: { label: string; value: string }[] = [];
  if (e.name !== undefined) meta.push({ label: 'name', value: e.name });
  if (e.pid !== undefined) meta.push({ label: 'pid', value: String(e.pid) });
  if (e.hostname !== undefined) meta.push({ label: 'hostname', value: e.hostname });

  return `
    <div class="flex h-full flex-col">
      <div class="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div class="flex items-center gap-3">
          <span class="rounded px-2 py-1 text-xs font-bold ring-1 ${styles.badge}">${styles.label}</span>
          <span class="font-mono text-sm text-slate-300">${date} ${time}</span>
        </div>
        <button id="dp-close" class="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200" title="Close (Esc)">✕</button>
      </div>
      <div class="flex-1 overflow-y-auto px-4 py-3">
        <div class="text-base font-medium text-slate-100">${escapeText(e.message)}</div>
        <div class="mt-1 font-mono text-[10px] text-slate-500" title="${escapeAttr(String(e.time))} (Unix ms)">${escapeText(iso)}</div>

        ${
          extras.length > 0
            ? `<div class="mt-5">
                <div class="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">extra</div>
                <div>${extras.map(([k, v]) => renderExtraRow(k, v)).join('')}</div>
              </div>`
            : ''
        }

        ${
          meta.length > 0
            ? `<div class="mt-5">
                <div class="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">process</div>
                <div>${meta.map(({ label, value }) => renderExtraRow(label, value)).join('')}</div>
              </div>`
            : ''
        }

        <div class="mt-5">
          <div class="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">raw json</div>
          <pre class="overflow-x-auto rounded-md bg-slate-900 p-3 font-mono text-[11px] text-slate-300">${escapeText(JSON.stringify(JSON.parse(e.raw), null, 2))}</pre>
        </div>
      </div>
    </div>
  `;
};

export const renderDetailPanel = (root: HTMLElement): (() => void) => {
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') store.selectIndex(null);
  });

  return store.subscribe((s) => {
    if (s.selectedIndex === null) {
      root.classList.add('hidden');
      root.innerHTML = '';
      return;
    }

    const entry = s.entries[s.selectedIndex];
    if (!entry) {
      root.classList.add('hidden');
      root.innerHTML = '';
      return;
    }

    root.classList.remove('hidden');
    root.innerHTML = renderEntry(entry);

    root.querySelector<HTMLButtonElement>('#dp-close')?.addEventListener('click', () => {
      store.selectIndex(null);
    });

    root.querySelectorAll<HTMLButtonElement>('button[data-fk]').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.dataset['fk'];
        const v = b.dataset['fv'];
        if (k !== undefined && v !== undefined) {
          store.addExtraFilter(k, v);
        }
      });
    });
  });
};
