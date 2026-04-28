import { parse } from './parser';
import { store } from './store';

const POLL_MS = 500;

type TailHandle = {
  stop: () => void;
};

let active: TailHandle | null = null;

export const supportsLiveTail = (): boolean =>
  typeof window !== 'undefined' && 'showOpenFilePicker' in window;

export const stopTail = (): void => {
  if (active) {
    active.stop();
    active = null;
  }
};

export const startTail = async (): Promise<void> => {
  if (!supportsLiveTail()) {
    throw new Error('Live tail requires a Chromium-based browser (Chrome, Edge, Arc).');
  }

  stopTail();

  const picker = (
    window as unknown as {
      showOpenFilePicker: (opts?: {
        multiple?: boolean;
        types?: { description: string; accept: Record<string, string[]> }[];
      }) => Promise<FileSystemFileHandle[]>;
    }
  ).showOpenFilePicker;

  const handles = await picker({
    multiple: false,
    types: [{ description: 'Log files', accept: { 'text/plain': ['.log'] } }],
  });

  const handle = handles[0];
  if (!handle) return;

  let prevSize = 0;
  let prevText = '';
  let stopped = false;

  const initial = await handle.getFile();
  prevSize = initial.size;
  prevText = await initial.text();
  const result = parse(prevText);
  store.setEntries(result.entries, result.malformedCount, { kind: 'live', name: handle.name });

  const tick = async (): Promise<void> => {
    if (stopped) return;
    try {
      const file = await handle.getFile();
      if (file.size !== prevSize) {
        const text = await file.text();
        if (text.startsWith(prevText)) {
          const delta = text.slice(prevText.length);
          if (delta.length > 0) {
            const idOffset = store.get().entries.length;
            const result = parse(delta, idOffset);
            store.appendEntries(result.entries, result.malformedCount);
          }
        } else {
          const result = parse(text);
          store.setEntries(result.entries, result.malformedCount, {
            kind: 'live',
            name: handle.name,
          });
        }
        prevText = text;
        prevSize = file.size;
      }
    } catch (e) {
      console.error('Tail poll error:', e);
    }
    if (!stopped) setTimeout(tick, POLL_MS);
  };

  active = {
    stop: () => {
      stopped = true;
    },
  };

  setTimeout(tick, POLL_MS);
};
