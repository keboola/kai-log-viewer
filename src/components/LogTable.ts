import { formatTime, LEVEL_STYLES, formatExtraInline, truncate } from '../format';
import { filterEntries, store, type State } from '../store';
import type { LogEntry } from '../types';

const ROW_HEIGHT = 28;
const BUFFER_ROWS = 20;

const escapeText = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const renderRow = (e: LogEntry, top: number, isSelected: boolean): string => {
  const styles = LEVEL_STYLES[e.level];
  const time = formatTime(e.time);
  const extraInline = formatExtraInline(e.extra);
  const selectedCls = isSelected ? 'bg-slate-800/80' : 'hover:bg-slate-900/60';
  const rowAccent = styles.row;

  return `
    <div data-id="${e.id}"
      class="absolute left-0 right-0 flex cursor-pointer items-center gap-3 border-b border-slate-900/60 px-4 font-mono text-xs ${rowAccent} ${selectedCls}"
      style="top: ${top}px; height: ${ROW_HEIGHT}px"
      title="Click for details"
    >
      <span class="w-[88px] shrink-0 text-slate-500">${time}</span>
      <span class="inline-flex w-[52px] shrink-0 justify-center rounded px-1.5 py-0.5 text-[10px] font-bold ring-1 ${styles.badge}">${styles.label}</span>
      <span class="min-w-0 flex-1 truncate text-slate-100">${escapeText(e.message)}</span>
      <span class="hidden min-w-0 flex-1 truncate text-slate-500 lg:block">${escapeText(truncate(extraInline, 200))}</span>
    </div>
  `;
};

export const renderLogTable = (root: HTMLElement): (() => void) => {
  root.innerHTML = `
    <div id="lt-empty" class="flex h-full items-center justify-center text-slate-500">
      Drop a log file to begin.
    </div>
    <div id="lt-scroll" class="hidden h-full overflow-y-auto">
      <div id="lt-spacer" class="relative w-full"></div>
    </div>
  `;

  const empty = root.querySelector<HTMLElement>('#lt-empty')!;
  const scroll = root.querySelector<HTMLElement>('#lt-scroll')!;
  const spacer = root.querySelector<HTMLElement>('#lt-spacer')!;

  let lastFiltered: LogEntry[] = [];
  let lastSelectedIndex: number | null = null;
  let frame = 0;

  const draw = (): void => {
    if (lastFiltered.length === 0) {
      spacer.innerHTML = '';
      spacer.style.height = '0px';
      return;
    }
    const totalHeight = lastFiltered.length * ROW_HEIGHT;
    spacer.style.height = `${totalHeight}px`;

    const viewportTop = scroll.scrollTop;
    const viewportHeight = scroll.clientHeight;
    const startVisible = Math.floor(viewportTop / ROW_HEIGHT);
    const endVisible = Math.ceil((viewportTop + viewportHeight) / ROW_HEIGHT);
    const start = Math.max(0, startVisible - BUFFER_ROWS);
    const end = Math.min(lastFiltered.length, endVisible + BUFFER_ROWS);

    let html = '';
    for (let i = start; i < end; i++) {
      const e = lastFiltered[i];
      if (!e) continue;
      const isSelected = lastSelectedIndex === e.id;
      html += renderRow(e, i * ROW_HEIGHT, isSelected);
    }
    spacer.innerHTML = html;
  };

  const schedule = (): void => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      draw();
    });
  };

  scroll.addEventListener('scroll', schedule, { passive: true });

  spacer.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const row = target.closest<HTMLElement>('[data-id]');
    if (!row) return;
    const id = Number(row.dataset['id']);
    if (Number.isNaN(id)) return;
    if (store.get().selectedIndex === id) {
      store.selectIndex(null);
    } else {
      store.selectIndex(id);
    }
  });

  let lastSource: State['source'] = { kind: 'none' };

  return store.subscribe((s) => {
    if (s.source.kind === 'none') {
      empty.classList.remove('hidden');
      scroll.classList.add('hidden');
      lastFiltered = [];
      return;
    }
    empty.classList.add('hidden');
    scroll.classList.remove('hidden');

    const prevAtBottom =
      scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < ROW_HEIGHT * 2;

    lastFiltered = filterEntries(s);
    lastSelectedIndex = s.selectedIndex;

    const sourceChanged = s.source.kind !== lastSource.kind || s.source.name !== lastSource.name;
    lastSource = s.source;

    schedule();

    if (sourceChanged) {
      scroll.scrollTop = 0;
    } else if (s.source.kind === 'live' && s.autoScroll && prevAtBottom) {
      requestAnimationFrame(() => {
        scroll.scrollTop = scroll.scrollHeight;
      });
    }
  });
};
