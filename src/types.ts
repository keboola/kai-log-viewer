export type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export type LogEntry = {
  id: number;
  level: LogLevel;
  time: number;
  message: string;
  name?: string;
  pid?: number;
  hostname?: string;
  extra: Record<string, unknown>;
  raw: string;
};

export type ParseResult = {
  entries: LogEntry[];
  malformedCount: number;
};

export const LEVELS: LogLevel[] = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'];

export const isLogLevel = (v: unknown): v is LogLevel =>
  typeof v === 'string' && (LEVELS as string[]).includes(v);
