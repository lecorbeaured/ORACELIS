import { addDays, shortDate } from './dates';
import { formatMoney } from './money';
import { dueDates, expandBills, expandPaydays, type BillDue, type Payday } from './schedule';
import type { AppData, Cents, DueRule, ISODate } from './types';

export type ItemStatus = 'paid' | 'overdue' | 'pay-now' | 'can-wait';

export interface PlanItem {
  due: BillDue;
  /** Key of the payday this bill is paid from. */
  paydayKey: string;
  status: ItemStatus;
  /** One-line plain-English reason. */
  reason: string;
  /** Last day to pay so the money is in hand `payAheadDays` before the due date. */
  payBy: ISODate;
}

export interface PeriodPlan {
  payday: Payday;
  isCurrent: boolean;
  items: PlanItem[];
  /** Sum of all bills assigned to this paycheck (paid + unpaid). */
  billsTotal: Cents;
  /** Paycheck amount minus billsTotal (negative = this check alone can't cover it). */
  leftover: Cents;
  /** Money left over from earlier paychecks in the plan (can be negative if already short). */
  carryIn: Cents;
  /** carryIn + leftover: what's left after this paycheck's bills. Negative = real shortfall. */
  endBalance: Cents;
}

export interface Plan {
  today: ISODate;
  current: Payday;
  next: Payday | null;
  periods: PeriodPlan[];
  items: PlanItem[];
  warnings: string[];
}

/** How far back to look for the current paycheck. */
const LOOKBACK_DAYS = 62;

export function buildPlan(data: AppData, today: ISODate): Plan {
  const { payAheadDays, planningDays, weekendToFriday } = data.settings;
  const planEnd = addDays(today, planningDays);

  // Paydays: from the lookback through a bit past the plan end (to know the next one after it).
  const allPaydays = expandPaydays(data.paychecks, addDays(today, -LOOKBACK_DAYS), addDays(planEnd, 62), weekendToFriday);
  const past = allPaydays.filter((p) => p.date <= today);
  const current: Payday =
    past[past.length - 1] ?? { key: 'none', paycheckId: 'none', name: 'Money on hand', date: today, amount: 0 };
  const future = allPaydays.filter((p) => p.date > today);
  const inWindow = future.filter((p) => p.date <= planEnd);
  const afterWindow = future.find((p) => p.date > planEnd);
  const paydays = [current, ...inWindow];

  // Bills: tracking starts at the current paycheck (anything due before it belonged to the previous
  // check), up to the last bill that the last in-window paycheck is responsible for.
  const billsEnd = afterWindow ? addDays(afterWindow.date, payAheadDays - 1) : planEnd;
  const dues = expandBills(data.bills, current.date, billsEnd);
  const rules = new Map(data.bills.map((b) => [b.id, b.dueRule]));

  const items: PlanItem[] = dues.map((due) => {
    const payBy = addDays(due.dueDate, -payAheadDays);
    if (due.paid) {
      const p = latestOnOrBefore(paydays, payBy) ?? current;
      return { due, paydayKey: p.key, status: 'paid', reason: 'Marked paid.', payBy };
    }
    if (due.dueDate < today) {
      return { due, paydayKey: current.key, status: 'overdue', reason: 'Past due. Pay as soon as you can.', payBy };
    }
    if (due.payRightAway) {
      // Pay from the first paycheck after the previous due date (never later than needed).
      const prev = previousDueDate(rules.get(due.billId)!, due.dueDate);
      const p = (prev && paydays.find((x) => x.date > prev && x.date <= payBy)) || current;
      return {
        due,
        paydayKey: p.key,
        status: p.key === current.key ? 'pay-now' : 'can-wait',
        reason: p.key === current.key
          ? 'Set to always pay right away.'
          : `Set to pay right away: pay as soon as your ${shortDate(p.date)} paycheck arrives.`,
        payBy,
      };
    }
    const p = latestOnOrBefore(paydays, payBy);
    if (!p || p.key === current.key) {
      return { due, paydayKey: current.key, status: 'pay-now', reason: 'Due before your next paycheck arrives.', payBy };
    }
    return {
      due,
      paydayKey: p.key,
      status: 'can-wait',
      reason: `Your ${shortDate(p.date)} paycheck arrives before it's due, so it can wait.`,
      payBy,
    };
  });

  rebalance(paydays, items);

  // Fix up labels after rebalancing.
  for (const it of items) {
    if (it.status === 'can-wait' && it.paydayKey === current.key) {
      it.status = 'pay-now';
      it.reason = 'Moved to this paycheck because later paychecks are already full.';
    }
  }

  // Leftovers stay in the account, so they carry forward to later paychecks.
  let carry = 0;
  const periods: PeriodPlan[] = paydays.map((payday) => {
    const its = items.filter((i) => i.paydayKey === payday.key);
    const billsTotal = its.reduce((s, i) => s + i.due.amount, 0);
    const leftover = payday.amount - billsTotal;
    const period = {
      payday, isCurrent: payday.key === current.key, items: its, billsTotal, leftover,
      carryIn: carry, endBalance: carry + leftover,
    };
    carry = period.endBalance;
    return period;
  });

  // Warn where the running balance first goes negative, or gets worse while already negative.
  const warnings = periods
    .filter((p) => p.endBalance < 0 && p.endBalance < Math.min(0, p.carryIn))
    .map((p) =>
      p.payday.key === 'none'
        ? `You have ${formatMoney(-p.endBalance)} in bills due before your first paycheck.`
        : `Your ${shortDate(p.payday.date)} paycheck is short by ${formatMoney(-p.endBalance)}` +
          (p.carryIn > 0 ? ', even after using money left over from earlier paychecks.' : '.'),
    );

  return { today, current, next: inWindow[0] ?? null, periods, items, warnings };
}

function previousDueDate(rule: DueRule, dueDate: ISODate): ISODate | undefined {
  return dueDates(rule, addDays(dueDate, -400), addDays(dueDate, -1)).at(-1);
}

function latestOnOrBefore(paydays: Payday[], date: ISODate): Payday | undefined {
  let found: Payday | undefined;
  for (const p of paydays) if (p.date <= date) found = p;
  return found;
}

/**
 * If a later paycheck can't cover its bills, move bills (soonest due first) back to the nearest
 * earlier paycheck that has room. Paying earlier is always on time, so this never makes a bill late.
 * Anything that still doesn't fit stays put and shows up as a shortfall warning.
 */
function rebalance(paydays: Payday[], items: PlanItem[]): void {
  const leftover = new Map<string, number>();
  for (const p of paydays) leftover.set(p.key, p.amount);
  for (const it of items) leftover.set(it.paydayKey, leftover.get(it.paydayKey)! - it.due.amount);

  for (let i = 1; i < paydays.length; i++) {
    const p = paydays[i];
    const movable = items
      .filter((it) => it.paydayKey === p.key && it.status === 'can-wait')
      .sort((a, b) => a.due.dueDate.localeCompare(b.due.dueDate));
    for (const it of movable) {
      if (leftover.get(p.key)! >= 0) break;
      for (let j = i - 1; j >= 0; j--) {
        const q = paydays[j];
        if (leftover.get(q.key)! >= it.due.amount) {
          leftover.set(q.key, leftover.get(q.key)! - it.due.amount);
          leftover.set(p.key, leftover.get(p.key)! + it.due.amount);
          it.paydayKey = q.key;
          if (j > 0) it.reason = `Moved to your ${shortDate(q.date)} paycheck because the ${shortDate(p.date)} one is already full.`;
          break;
        }
      }
    }
  }
}
