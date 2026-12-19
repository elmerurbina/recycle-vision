import type { Frequency } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Calendar day in the phone's time zone, e.g. 2026-12-18. */
export function localDay(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function startOfDay(d: Date, offsetDays = 0): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + offsetDays);
}

/** Weeks start on Monday. */
export function startOfWeek(d: Date, offsetWeeks = 0): Date {
  return startOfDay(d, -((d.getDay() + 6) % 7) + offsetWeeks * 7);
}

export function startOfMonth(d: Date, offsetMonths = 0): Date {
  return new Date(d.getFullYear(), d.getMonth() + offsetMonths, 1);
}

export interface Period {
  key: string;
  /** ISO bounds, start inclusive and end exclusive. */
  from: string;
  to: string;
}

export function periodFor(frequency: Frequency, now: Date): Period {
  if (frequency === 'permanent') return { key: 'always', from: '', to: '9999' };
  const start = frequency === 'daily' ? startOfDay(now) : startOfWeek(now);
  const end = startOfDay(start, frequency === 'daily' ? 1 : 7);
  return { key: `${frequency}:${localDay(start)}`, from: start.toISOString(), to: end.toISOString() };
}

/** Running count of calendar days, unaffected by daylight saving. */
export function dayNumber(d: Date): number {
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}
