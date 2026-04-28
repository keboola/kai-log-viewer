import { LEVELS, type LogEntry, type LogLevel } from './types';

export type ExtraFilter = { key: string; value: string };

export type Source =
  | { kind: 'none' }
  | { kind: 'file'; name: string }
  | { kind: 'live'; name: string };

export type State = {
  entries: LogEntry[];
  malformedCount: number;
  source: Source;
  levelFilters: Set<LogLevel>;
  search: string;
  extraFilters: ExtraFilter[];
  selectedIndex: number | null;
  autoScroll: boolean;
};

type Listener = (s: State) => void;

const initial = (): State => ({
  entries: [],
  malformedCount: 0,
  source: { kind: 'none' },
  levelFilters: new Set(LEVELS),
  search: '',
  extraFilters: [],
  selectedIndex: null,
  autoScroll: true,
});

const state: State = initial();
const listeners = new Set<Listener>();

const emit = () => {
  for (const l of listeners) l(state);
};

export const store = {
  get: () => state,
  subscribe: (l: Listener): (() => void) => {
    listeners.add(l);
    l(state);
    return () => {
      listeners.delete(l);
    };
  },

  setEntries: (entries: LogEntry[], malformedCount: number, source: Source) => {
    state.entries = entries;
    state.malformedCount = malformedCount;
    state.source = source;
    state.selectedIndex = null;
    emit();
  },

  appendEntries: (entries: LogEntry[], extraMalformed: number) => {
    if (entries.length === 0 && extraMalformed === 0) return;
    state.entries = state.entries.concat(entries);
    state.malformedCount += extraMalformed;
    emit();
  },

  setSource: (source: Source) => {
    state.source = source;
    emit();
  },

  toggleLevel: (level: LogLevel) => {
    if (state.levelFilters.has(level)) state.levelFilters.delete(level);
    else state.levelFilters.add(level);
    emit();
  },

  setLevels: (levels: Set<LogLevel>) => {
    state.levelFilters = levels;
    emit();
  },

  setSearch: (search: string) => {
    state.search = search;
    emit();
  },

  addExtraFilter: (key: string, value: string) => {
    if (state.extraFilters.some((f) => f.key === key && f.value === value)) return;
    state.extraFilters.push({ key, value });
    emit();
  },

  removeExtraFilter: (key: string, value: string) => {
    state.extraFilters = state.extraFilters.filter((f) => !(f.key === key && f.value === value));
    emit();
  },

  clearFilters: () => {
    state.levelFilters = new Set(LEVELS);
    state.search = '';
    state.extraFilters = [];
    emit();
  },

  selectIndex: (i: number | null) => {
    state.selectedIndex = i;
    emit();
  },

  setAutoScroll: (v: boolean) => {
    state.autoScroll = v;
    emit();
  },
};

const stringifyValue = (v: unknown): string =>
  typeof v === 'string'
    ? v
    : typeof v === 'number' || typeof v === 'boolean' || v === null
      ? String(v)
      : JSON.stringify(v);

export const filterEntries = (s: State): LogEntry[] => {
  const needle = s.search.trim().toLowerCase();
  return s.entries.filter((e) => {
    if (!s.levelFilters.has(e.level)) return false;

    for (const f of s.extraFilters) {
      const v = e.extra[f.key];
      if (v === undefined || stringifyValue(v) !== f.value) return false;
    }

    if (needle.length > 0) {
      if (e.message.toLowerCase().includes(needle)) return true;
      for (const k of Object.keys(e.extra)) {
        if (k.toLowerCase().includes(needle)) return true;
        if (stringifyValue(e.extra[k]).toLowerCase().includes(needle)) return true;
      }
      return false;
    }

    return true;
  });
};

export const levelCounts = (entries: LogEntry[]): Record<LogLevel, number> => {
  const counts: Record<LogLevel, number> = {
    trace: 0,
    debug: 0,
    info: 0,
    warn: 0,
    error: 0,
    fatal: 0,
  };
  for (const e of entries) counts[e.level]++;
  return counts;
};

export { stringifyValue };
