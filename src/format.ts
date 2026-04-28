import type { LogLevel } from './types';

export const formatTime = (ms: number): string => {
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  const sss = String(d.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${sss}`;
};

export const formatDate = (ms: number): string => {
  const d = new Date(ms);
  const yyyy = d.getFullYear();
  const MM = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${MM}-${dd}`;
};

export const formatIso = (ms: number): string => new Date(ms).toISOString();

export const LEVEL_STYLES: Record<LogLevel, { badge: string; row: string; label: string }> = {
  trace: {
    badge: 'bg-slate-800 text-slate-400 ring-slate-700',
    row: '',
    label: 'TRACE',
  },
  debug: {
    badge: 'bg-slate-700/60 text-slate-300 ring-slate-600',
    row: '',
    label: 'DEBUG',
  },
  info: {
    badge: 'bg-emerald-900/60 text-emerald-300 ring-emerald-700/60',
    row: '',
    label: 'INFO',
  },
  warn: {
    badge: 'bg-amber-900/60 text-amber-200 ring-amber-700/60',
    row: 'bg-amber-950/30',
    label: 'WARN',
  },
  error: {
    badge: 'bg-rose-900/70 text-rose-200 ring-rose-700/70',
    row: 'bg-rose-950/30',
    label: 'ERROR',
  },
  fatal: {
    badge: 'bg-fuchsia-900/70 text-fuchsia-100 ring-fuchsia-700/70',
    row: 'bg-fuchsia-950/40',
    label: 'FATAL',
  },
};

export const truncate = (s: string, n: number): string =>
  s.length <= n ? s : s.slice(0, n - 1) + '…';

export const formatExtraInline = (extra: Record<string, unknown>): string => {
  const keys = Object.keys(extra);
  if (keys.length === 0) return '';
  return keys
    .map((k) => {
      const v = extra[k];
      const str =
        typeof v === 'string'
          ? v
          : typeof v === 'number' || typeof v === 'boolean' || v === null
            ? String(v)
            : JSON.stringify(v);
      return `${k}=${truncate(str, 80)}`;
    })
    .join('  ');
};
