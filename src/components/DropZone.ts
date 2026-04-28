import { parse } from '../parser';
import { store } from '../store';
import { startTail, stopTail, supportsLiveTail } from '../tail';

const ingestFile = async (file: File): Promise<void> => {
  stopTail();
  const text = await file.text();
  const result = parse(text);
  store.setEntries(result.entries, result.malformedCount, { kind: 'file', name: file.name });
};

const handleLiveOpen = async (): Promise<void> => {
  try {
    await startTail();
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') return;
    alert(e instanceof Error ? e.message : String(e));
  }
};

export const renderInitialDropZone = (root: HTMLElement): void => {
  const live = supportsLiveTail();
  root.innerHTML = `
    <div class="flex min-h-screen items-center justify-center p-8">
      <div
        id="dz"
        class="flex w-full max-w-2xl flex-col items-center gap-6 rounded-2xl border-2 border-dashed border-slate-700 bg-slate-900/40 px-12 py-16 text-center transition hover:border-slate-500 hover:bg-slate-900/60"
      >
        <div class="text-5xl">▦</div>
        <div>
          <div class="text-2xl font-semibold text-slate-100">kai-agent log viewer</div>
          <div class="mt-1 text-sm text-slate-400">
            Drop a <code class="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">kai-agent.*.log</code> file anywhere on the page
          </div>
        </div>
        <div class="flex gap-3">
          <button
            id="dz-open"
            class="rounded-md bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 ring-1 ring-slate-700 hover:bg-slate-700"
          >Open file…</button>
          ${
            live
              ? `<button id="dz-live" class="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-600">Open file (live tail)</button>`
              : `<span class="rounded-md bg-slate-800/50 px-4 py-2 text-sm text-slate-500" title="Live tail requires a Chromium browser (Chrome, Edge, Arc)">Live tail unavailable</span>`
          }
        </div>
        <div class="text-xs text-slate-500">
          Logs stay in your browser. Nothing is uploaded.
        </div>
      </div>
    </div>
  `;

  const openBtn = root.querySelector<HTMLButtonElement>('#dz-open');
  openBtn?.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.log,text/plain';
    input.addEventListener('change', () => {
      const f = input.files?.[0];
      if (f) void ingestFile(f);
    });
    input.click();
  });

  const liveBtn = root.querySelector<HTMLButtonElement>('#dz-live');
  liveBtn?.addEventListener('click', () => void handleLiveOpen());
};

export const installGlobalDropHandlers = (host: HTMLElement): void => {
  let overlay: HTMLDivElement | null = null;

  const showOverlay = () => {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.className =
      'fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm pointer-events-none';
    overlay.innerHTML = `
      <div class="rounded-2xl border-2 border-dashed border-emerald-500 bg-slate-900/80 px-16 py-12 text-center text-emerald-300">
        <div class="text-3xl">⬇︎</div>
        <div class="mt-2 text-lg font-medium">Drop log file to load</div>
      </div>
    `;
    host.appendChild(overlay);
  };

  const hideOverlay = () => {
    if (overlay) {
      overlay.remove();
      overlay = null;
    }
  };

  let depth = 0;

  window.addEventListener('dragenter', (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return;
    depth++;
    e.preventDefault();
    showOverlay();
  });

  window.addEventListener('dragover', (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
  });

  window.addEventListener('dragleave', (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return;
    depth = Math.max(0, depth - 1);
    if (depth === 0) hideOverlay();
  });

  window.addEventListener('drop', (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    depth = 0;
    hideOverlay();
    const file = e.dataTransfer.files[0];
    if (file) void ingestFile(file);
  });
};

export { ingestFile, handleLiveOpen };
