import { addDays, clampedDate, daysBetween, toDate, weekendToFriday } from './dates';
import type { Bill, Cents, DueRule, ISODate, PayFrequency, Paycheck } from './types';

export interface Payday {
  /** Stable key: paycheckId + scheduled date. */
  key: string;
  paycheckId: string;
  name: string;
  /** Date the money actually arrives (after weekend adjustment). */
  date: ISODate;
  amount: Cents;
}

export interface BillDue {
  /** Stable key: billId + due date. */
  key: string;
  billId: string;
  name: string;
  dueDate: ISODate;
  amount: Cents;
  estimated: boolean;
  payRightAway: boolean;
  paid: boolean;
}

/** Every month (year, month1) that overlaps [from, to]. */
function monthsInRange(from: ISODate, to: ISODate): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const start = toDate(from);
  const end = toDate(to);
  let y = start.getFullYear();
  let m = start.getMonth() + 1;
  while (y < end.getFullYear() || (y === end.getFullYear() && m <= end.getMonth() + 1)) {
    out.push([y, m]);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}

/** Dates anchor + k*stepDays that fall inside [from, to]. */
function stepDates(anchor: ISODate, stepDays: number, from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = [];
  const k = Math.ceil(daysBetween(anchor, from) / stepDays);
  for (let d = addDays(anchor, k * stepDays); d <= to; d = addDays(d, stepDays)) {
    if (d >= from) out.push(d);
  }
  return out;
}

function inRange(dates: ISODate[], from: ISODate, to: ISODate): ISODate[] {
  return [...new Set(dates)].filter((d) => d >= from && d <= to).sort();
}

/** Scheduled (unadjusted) dates for a pay frequency inside [from, to]. */
export function scheduledPayDates(freq: PayFrequency, from: ISODate, to: ISODate): ISODate[] {
  switch (freq.kind) {
    case 'weekly':
      return stepDates(freq.anchor, 7, from, to);
    case 'biweekly':
      return stepDates(freq.anchor, 14, from, to);
    case 'semimonthly':
      return inRange(
        monthsInRange(from, to).flatMap(([y, m]) => [
          clampedDate(y, m, freq.day1),
          clampedDate(y, m, freq.day2),
        ]),
        from,
        to,
      );
    case 'monthly':
      return inRange(
        monthsInRange(from, to).map(([y, m]) => clampedDate(y, m, freq.day)),
        from,
        to,
      );
  }
}

/** All paydays (after weekend adjustment) whose arrival date is inside [from, to]. */
export function expandPaydays(
  paychecks: Paycheck[],
  from: ISODate,
  to: ISODate,
  weekendRule: boolean,
): Payday[] {
  const out: Payday[] = [];
  for (const p of paychecks) {
    // Widen by 2 days so a Sunday payday just past `to` that moves to Friday is still caught.
    for (const scheduled of scheduledPayDates(p.frequency, from, addDays(to, 2))) {
      const date = weekendRule ? weekendToFriday(scheduled) : scheduled;
      if (date < from || date > to) continue;
      out.push({ key: `${p.id}@${scheduled}`, paycheckId: p.id, name: p.name, date, amount: p.amount });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
}

export function dueDates(rule: DueRule, from: ISODate, to: ISODate): ISODate[] {
  switch (rule.kind) {
    case 'monthly':
      return inRange(
        monthsInRange(from, to).map(([y, m]) => clampedDate(y, m, rule.day)),
        from,
        to,
      );
    case 'everyNWeeks':
      return stepDates(rule.anchor, rule.weeks * 7, from, to);
    case 'yearly': {
      const years: number[] = [];
      for (let y = toDate(from).getFullYear(); y <= toDate(to).getFullYear(); y++) years.push(y);
      return inRange(years.map((y) => clampedDate(y, rule.month, rule.day)), from, to);
    }
    case 'once':
      return inRange([rule.date], from, to);
  }
}

/** All bill due dates inside [from, to], sorted by date. */
export function expandBills(bills: Bill[], from: ISODate, to: ISODate): BillDue[] {
  const out: BillDue[] = [];
  for (const b of bills) {
    for (const dueDate of dueDates(b.dueRule, from, to)) {
      out.push({
        key: `${b.id}@${dueDate}`,
        billId: b.id,
        name: b.name,
        dueDate,
        amount: b.amount,
        estimated: b.estimated,
        payRightAway: b.payRightAway,
        paid: b.paidDates.includes(dueDate),
      });
    }
  }
  return out.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name));
}
