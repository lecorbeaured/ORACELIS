import { addDays, daysBetween, shortDate } from './dates';
import { formatMoney } from './money';
import type { Plan, PlanItem } from './planner';
import type { ISODate } from './types';

export interface Reminder {
  item: PlanItem;
  /** Days until due (negative = overdue). */
  daysLeft: number;
  text: string;
}

/** Unpaid bills that are overdue or due within `withinDays`, soonest first. */
export function dueSoon(plan: Plan, today: ISODate, withinDays = 7): Reminder[] {
  return plan.items
    .filter((i) => i.status !== 'paid' && i.due.dueDate <= addDays(today, withinDays))
    .sort((a, b) => a.due.dueDate.localeCompare(b.due.dueDate))
    .map((item) => {
      const daysLeft = daysBetween(today, item.due.dueDate);
      return { item, daysLeft, text: `${item.due.name} ${formatMoney(item.due.amount)} ${whenText(daysLeft)}` };
    });
}

export function whenText(daysLeft: number): string {
  if (daysLeft < -1) return `was due ${-daysLeft} days ago`;
  if (daysLeft === -1) return 'was due yesterday';
  if (daysLeft === 0) return 'is due today';
  if (daysLeft === 1) return 'is due tomorrow';
  return `is due in ${daysLeft} days`;
}

// ---------- iCalendar (.ics) export ----------

function esc(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Fold lines longer than 75 octets (RFC 5545 §3.1). */
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts: string[] = [];
  let cur = '';
  let curLen = 0;
  for (const ch of line) {
    const len = new TextEncoder().encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74; // continuation lines start with a space
    if (curLen + len > limit) {
      parts.push(cur);
      cur = '';
      curLen = 0;
    }
    cur += ch;
    curLen += len;
  }
  parts.push(cur);
  return parts.join('\r\n ');
}

const ymd = (iso: ISODate) => iso.replace(/-/g, '');

/**
 * All-day calendar events for every unpaid bill in the plan, each with a reminder
 * `alarmDaysBefore` days ahead. `stamp` is the DTSTAMP (UTC, e.g. 20261130T120000Z).
 */
export function buildICS(plan: Plan, stamp: string, alarmDaysBefore = 2): string {
  const paydayDate = new Map(plan.periods.map((p) => [p.payday.key, p.payday.date]));
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Bill Pay Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Bills due',
  ];
  for (const it of plan.items) {
    if (it.status === 'paid') continue;
    const d = it.due;
    const amount = `${formatMoney(d.amount)}${d.estimated ? ' (estimated)' : ''}`;
    const from = paydayDate.get(it.paydayKey);
    const desc = [`Amount: ${amount}`, from ? `Pay from your ${shortDate(from)} paycheck.` : '', it.reason]
      .filter(Boolean)
      .join('\n');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${esc(d.key)}@bill-pay-planner`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(d.dueDate)}`,
      `DTEND;VALUE=DATE:${ymd(addDays(d.dueDate, 1))}`,
      `SUMMARY:${esc(`${d.name} due: ${amount}`)}`,
      `DESCRIPTION:${esc(desc)}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(`${d.name} is due soon`)}`,
      `TRIGGER:-P${alarmDaysBefore}D`,
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
