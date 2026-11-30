import {
  addDays as fnsAddDays,
  differenceInCalendarDays,
  format,
  getDaysInMonth,
  isValid,
  parse,
} from 'date-fns';
import type { ISODate } from './types';

const FMT = 'yyyy-MM-dd';
const REF = new Date(2000, 0, 1);

/** Parse an ISO date as a local calendar date (never UTC). */
export function toDate(iso: ISODate): Date {
  const d = parse(iso, FMT, REF);
  if (!isValid(d)) throw new Error(`Invalid date: ${iso}`);
  return d;
}

export function toISO(d: Date): ISODate {
  return format(d, FMT);
}

export function isValidISO(iso: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) && isValid(parse(iso, FMT, REF));
}

export function addDays(iso: ISODate, n: number): ISODate {
  return toISO(fnsAddDays(toDate(iso), n));
}

/** b - a, in calendar days. */
export function daysBetween(a: ISODate, b: ISODate): number {
  return differenceInCalendarDays(toDate(b), toDate(a));
}

/** Build a date in a month, clamping the day to that month's last day (31 -> 30, 28, 29...). */
export function clampedDate(year: number, month1: number, day: number): ISODate {
  const last = getDaysInMonth(new Date(year, month1 - 1, 1));
  return toISO(new Date(year, month1 - 1, Math.min(day, last)));
}

/** Saturday/Sunday -> preceding Friday. */
export function weekendToFriday(iso: ISODate): ISODate {
  const dow = toDate(iso).getDay();
  if (dow === 6) return addDays(iso, -1);
  if (dow === 0) return addDays(iso, -2);
  return iso;
}

export function todayISO(): ISODate {
  return toISO(new Date());
}

export function prettyDate(iso: ISODate): string {
  return format(toDate(iso), 'EEE, MMM d');
}

export function shortDate(iso: ISODate): string {
  return format(toDate(iso), 'MMM d');
}
