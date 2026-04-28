import { LEVEL_STYLES } from '../format';
import { filterEntries, levelCounts, store } from '../store';
import { handleLiveOpen, ingestFile } from './DropZone';
import { stopTail, supportsLiveTail } from '../tail';
import { LEVELS, type LogLevel } from '../types';

const escapeAttr = (s: string): string => s.replace(/"/g, '&quot;').replace(/&/g, '&amp;');

export const renderFilterBar = (root: HTMLElement): (() => void) => {
  root.innerHTML = `
    <header class="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur">
      <div class="flex flex-wrap items-center gap-3 px-4 py-2">
        <div class="flex items-center gap-2 font-medium text-slate-100">
          <span class="text-emerald-400">▦</span>
          <span id="fb-source" class="font-mono text-sm text-slate-300"></span>
          <span id="fb-counts" class="text-xs text-slate-500"></span>
        </div>
        <div class="flex-1"></div>
        <div id="fb-levels" class="flex items-center gap-2"></div>
        <input
          id="fb-search"
          type="search"
          placeholder="Search messages and extras…"
          class="w-64 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500"
        />
        <button
          id="fb-clear"
          class="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:border-slate-500"
          title="Clear all filters"
        >Clear</button>
        <button
          id="fb-load"
          class="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:border-slate-500"
          title="Load another file"
        >Load…</button>
        <button
          id="fb-live"
          class="rounded-md border border-emerald-700 bg-emerald-900/40 px-2.5 py-1.5 text-xs text-emerald-300 hover:bg-emerald-800/40 disabled:opacity-50"
          title="Open file with live tail (Chromium only)"
        >Live tail</button>
      </div>
      <div id="fb-chips" class="flex flex-wrap gap-2 border-t border-slate-900 px-4 py-1.5"></div>
    </header>
  `;

  const sourceEl = root.querySelector<HTMLElement>('#fb-source')!;
  const countsEl = root.querySelector<HTMLElement>('#fb-counts')!;
  const levelsEl = root.querySelector<HTMLElement>('#fb-levels')!;
  const searchEl = root.querySelector<HTMLInputElement>('#fb-search')!;
  const clearEl = root.querySelector<HTMLButtonElement>('#fb-clear')!;
  const loadEl = root.querySelector<HTMLButtonElement>('#fb-load')!;
  const liveEl = root.querySelector<HTMLButtonElement>('#fb-live')!;
  const chipsEl = root.querySelector<HTMLElement>('#fb-chips')!;

  if (!supportsLiveTail()) {
    liveEl.disabled = true;
    liveEl.title = 'Live tail requires a Chromium browser';
  }

  searchEl.addEventListener('input', () => store.setSearch(searchEl.value));
  clearEl.addEventListener('click', () => {
    store.clearFilters();
    searchEl.value = '';
  });
  loadEl.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.log,text/plain';
    input.addEventListener('change', () => {
      const f = input.files?.[0];
      if (f) {
        stopTail();
        void ingestFile(f);
      }
    });
    input.click();
  });
  liveEl.addEventListener('click', () => void handleLiveOpen());

  const renderLevels = (active: Set<LogLevel>, counts: Record<LogLevel, number>) => {
    levelsEl.innerHTML = LEVELS.map((lvl) => {
      const styles = LEVEL_STYLES[lvl];
      const isActive = active.has(lvl);
      const count = counts[lvl];
      return `
        <button data-level="${lvl}"
          class="rounded-md px-2 py-1 text-xs font-mono ring-1 transition ${styles.badge} ${isActive ? '' : 'opacity-30'}"
          title="${isActive ? 'Hide' : 'Show'} ${styles.label}"
        >${styles.label}<span class="ml-1.5 text-[10px] opacity-70">${count}</span></button>
      `;
    }).join('');
    levelsEl.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
      b.addEventListener('click', () => {
        const lvl = b.dataset['level'] as LogLevel;
        store.toggleLevel(lvl);
      });
    });
  };

  const renderChips = (filters: { key: string; value: string }[]): void => {
    if (filters.length === 0) {
      chipsEl.classList.add('hidden');
      chipsEl.innerHTML = '';
      return;
    }
    chipsEl.classList.remove('hidden');
    chipsEl.innerHTML = filters
      .map(
        (f) => `
        <button data-k="${escapeAttr(f.key)}" data-v="${escapeAttr(f.value)}"
          class="group flex items-center gap-1.5 rounded-md bg-slate-800 px-2 py-0.5 text-xs text-slate-300 ring-1 ring-slate-700 hover:bg-slate-700"
          title="Click to remove filter"
        >
          <span class="text-emerald-400">${escapeAttr(f.key)}</span>
          <span class="text-slate-500">=</span>
          <span class="font-mono">${escapeAttr(f.value)}</span>
          <span class="text-slate-500 group-hover:text-rose-400">×</span>
        </button>
      `,
      )
      .join('');
    chipsEl.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.dataset['k'];
        const v = b.dataset['v'];
        if (k !== undefined && v !== undefined) store.removeExtraFilter(k, v);
      });
    });
  };

  return store.subscribe((s) => {
    if (s.source.kind === 'none') {
      sourceEl.textContent = '';
      countsEl.textContent = '';
    } else {
      const tailLabel = s.source.kind === 'live' ? ' · LIVE' : '';
      sourceEl.textContent = `${s.source.name}${tailLabel}`;
      const visible = filterEntries(s).length;
      const malformed = s.malformedCount > 0 ? ` · ${s.malformedCount} malformed` : '';
      countsEl.textContent = ` · ${visible.toLocaleString()} of ${s.entries.length.toLocaleString()}${malformed}`;
    }
    if (document.activeElement !== searchEl) searchEl.value = s.search;
    renderLevels(s.levelFilters, levelCounts(s.entries));
    renderChips(s.extraFilters);
  });
};
