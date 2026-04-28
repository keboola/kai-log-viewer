import { isLogLevel, type LogEntry, type ParseResult } from './types';

export const parse = (text: string, idOffset = 0): ParseResult => {
  const entries: LogEntry[] = [];
  let malformedCount = 0;
  const lines = text.split('\n');
  let nextId = idOffset;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i] ?? '';
    if (raw.trim() === '') continue;

    try {
      const obj = JSON.parse(raw) as Record<string, unknown>;
      const level = obj['level'];
      const time = obj['time'];
      const message = obj['message'];

      if (!isLogLevel(level) || typeof time !== 'number' || typeof message !== 'string') {
        malformedCount++;
        continue;
      }

      const { level: _l, time: _t, message: _m, pid, hostname, name, extra, ...rest } = obj;

      const flatExtra: Record<string, unknown> =
        extra && typeof extra === 'object' && !Array.isArray(extra)
          ? { ...(extra as Record<string, unknown>), ...rest }
          : { ...rest };

      entries.push({
        id: nextId++,
        level,
        time,
        message,
        name: typeof name === 'string' ? name : undefined,
        pid: typeof pid === 'number' ? pid : undefined,
        hostname: typeof hostname === 'string' ? hostname : undefined,
        extra: flatExtra,
        raw,
      });
    } catch {
      malformedCount++;
    }
  }

  return { entries, malformedCount };
};
