const MINUTES_PER_DAY = 24 * 60;
const NIGHT_SHIFT_MS = 12 * 60 * 60 * 1000;

interface LocalParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

function localParts(date: Date, timeZone: string): LocalParts {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
  };
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Minutes since local midnight, 0...1439. */
export function localMinutesOfDay(date: Date, timeZone: string): number {
  const { hour, minute } = localParts(date, timeZone);
  return (hour * 60 + minute) % MINUTES_PER_DAY;
}

/** Local calendar date as a UTC-midnight Date (what Prisma uses for @db.Date). */
export function localDate(date: Date, timeZone: string): Date {
  const { year, month, day } = localParts(date, timeZone);
  return new Date(Date.UTC(year, month - 1, day));
}

/**
 * The night a sleep belongs to: going to bed at 01:00 on Friday still
 * counts as Thursday night, so we shift back 12 hours before taking the date.
 */
export function nightDateFor(startedAt: Date, timeZone: string): Date {
  return localDate(new Date(startedAt.getTime() - NIGHT_SHIFT_MS), timeZone);
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

/** Formats a @db.Date value as YYYY-MM-DD. */
export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Parses YYYY-MM-DD into a UTC-midnight Date. */
export function parseDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function isSameDate(a: Date, b: Date): boolean {
  return formatDate(a) === formatDate(b);
}
