import { buildPlan, type Plan } from './planner';
import type { AppData, Bill, DueRule, Paycheck } from './types';

let n = 0;
function bill(name: string, dollars: number, dueRule: DueRule, extra: Partial<Bill> = {}): Bill {
  return {
    id: `b${n++}`, name, amount: dollars * 100, estimated: false, payRightAway: false,
    dueRule, paidDates: [], ...extra,
  };
}
const once = (date: string): DueRule => ({ kind: 'once', date });

// Biweekly: paid Sun Nov 29 2026, next Sun Dec 13.
const job = (dollars = 2000): Paycheck => ({
  id: 'job', name: 'Job', amount: dollars * 100, frequency: { kind: 'biweekly', anchor: '2026-11-29' },
});

function plan(bills: Bill[], opts: Partial<AppData['settings']> = {}, paychecks = [job()], today = '2026-11-30'): Plan {
  return buildPlan(
    { version: 1, bills, paychecks, settings: { payAheadDays: 2, planningDays: 60, weekendToFriday: false, ...opts } },
    today,
  );
}
const item = (p: Plan, name: string) => {
  const it = p.items.find((i) => i.due.name === name);
  if (!it) throw new Error(`no item ${name}`);
  const payday = p.periods.find((x) => x.payday.key === it.paydayKey)!.payday;
  return { ...it, paydayDate: payday.date };
};

describe('core rule: can a bill wait for the next paycheck?', () => {
  it("the Capital One example: paid Nov 29, due Dec 17, next check Dec 13 -> wait", () => {
    const p = plan([bill('Capital One', 150, once('2026-12-17'))]);
    expect(p.current.date).toBe('2026-11-29');
    expect(p.next?.date).toBe('2026-12-13');
    const it = item(p, 'Capital One');
    expect(it.status).toBe('can-wait');
    expect(it.paydayDate).toBe('2026-12-13');
    expect(it.reason).toMatch(/Dec 13 paycheck arrives before it's due/);
  });

  it('bill due the day BEFORE next payday -> pay now', () => {
    const p = plan([bill('Phone', 80, once('2026-12-12'))], { payAheadDays: 0 });
    const it = item(p, 'Phone');
    expect(it.status).toBe('pay-now');
    expect(it.paydayDate).toBe('2026-11-29');
    expect(it.reason).toMatch(/before your next paycheck/);
  });

  it('bill due ON next payday with 0 pay-ahead days -> can wait', () => {
    const p = plan([bill('Phone', 80, once('2026-12-13'))], { payAheadDays: 0 });
    expect(item(p, 'Phone').status).toBe('can-wait');
  });

  it('pay-ahead days push a borderline bill back to the current paycheck', () => {
    const b = bill('Car', 300, once('2026-12-14'));
    expect(item(plan([b], { payAheadDays: 1 }), 'Car').status).toBe('can-wait'); // pay by Dec 13
    expect(item(plan([b], { payAheadDays: 2 }), 'Car').status).toBe('pay-now'); // pay by Dec 12
  });

  it('picks the LATEST paycheck that still works, not just the next one', () => {
    const p = plan([bill('Insurance', 100, once('2027-01-05'))]); // Dec 13 and Dec 27 both work
    const it = item(p, 'Insurance');
    expect(it.status).toBe('can-wait');
    expect(it.paydayDate).toBe('2026-12-27');
  });

  it('"always pay right away" on a monthly bill uses the first paycheck after the previous due date', () => {
    const p = plan([bill('Rent', 1200, { kind: 'monthly', day: 1 }, { payRightAway: true })], { planningDays: 70 });
    const dec = p.items.find((i) => i.due.dueDate === '2026-12-01')!;
    const jan = p.items.find((i) => i.due.dueDate === '2027-01-01')!;
    const feb = p.items.find((i) => i.due.dueDate === '2027-02-01')!;
    const date = (k: string) => p.periods.find((x) => x.payday.key === k)!.payday.date;
    expect(dec.status).toBe('pay-now');
    expect(date(dec.paydayKey)).toBe('2026-11-29');
    expect(date(jan.paydayKey)).toBe('2026-12-13'); // first check after Dec 1 (not Dec 27)
    expect(date(feb.paydayKey)).toBe('2027-01-10'); // first check after Jan 1 (not Jan 24)
    expect(jan.reason).toMatch(/as soon as your Dec 13 paycheck arrives/);
  });

  it('"always pay right away" override', () => {
    const p = plan([bill('Rent', 1200, once('2026-12-20'), { payRightAway: true })]);
    const it = item(p, 'Rent');
    expect(it.status).toBe('pay-now');
    expect(it.paydayDate).toBe('2026-11-29');
  });
});

describe('statuses', () => {
  it('overdue unpaid bill goes on the current paycheck', () => {
    // Paid Nov 29, today Dec 2, bill was due Dec 1.
    const it = item(plan([bill('Electric', 90, once('2026-12-01'))], {}, [job()], '2026-12-02'), 'Electric');
    expect(it.status).toBe('overdue');
    expect(it.paydayDate).toBe('2026-11-29');
  });
  it('bills due before the current paycheck are not tracked (new users see no phantom overdue)', () => {
    const p = plan([bill('Electric', 90, { kind: 'monthly', day: 25 })]);
    expect(p.items.map((i) => i.due.dueDate)[0]).toBe('2026-12-25');
    expect(p.items.some((i) => i.status === 'overdue')).toBe(false);
  });
  it('paid bills are labelled paid; ones paid before this paycheck are dropped', () => {
    const p = plan([
      bill('Gym', 30, once('2026-12-01'), { paidDates: ['2026-12-01'] }),
      bill('Old', 30, once('2026-11-20'), { paidDates: ['2026-11-20'] }),
    ]);
    expect(item(p, 'Gym').status).toBe('paid');
    expect(p.items.find((i) => i.due.name === 'Old')).toBeUndefined();
  });
  it('estimated flag is carried through', () => {
    const p = plan([bill('Water', 40, once('2026-12-20'), { estimated: true })]);
    expect(item(p, 'Water').due.estimated).toBe(true);
  });
});

describe('money check', () => {
  it('next paycheck too full -> soonest-due bills move back to the current one', () => {
    const p = plan(
      [
        bill('A', 600, once('2026-12-16')),
        bill('B', 600, once('2026-12-20')),
        bill('C', 600, once('2026-12-22')),
      ],
      {},
      [job(1000)],
    );
    // All three could wait for Dec 13 ($1800 > $1000). A (soonest) moves back to the current check;
    // B doesn't fit there whole, so it stays on Dec 13.
    expect(item(p, 'A').status).toBe('pay-now');
    expect(item(p, 'A').reason).toMatch(/later paychecks are already full/);
    expect(item(p, 'B').paydayDate).toBe('2026-12-13');
    expect(item(p, 'C').paydayDate).toBe('2026-12-13');
    const cur = p.periods[0];
    const dec13 = p.periods.find((x) => x.payday.date === '2026-12-13')!;
    expect(cur.leftover).toBe(400_00);
    // Dec 13 alone is $200 short, but the $400 left from Nov 29 covers it: no warning.
    expect(dec13.leftover).toBe(-200_00);
    expect(dec13.carryIn).toBe(400_00);
    expect(dec13.endBalance).toBe(200_00);
    expect(p.warnings).toEqual([]);
  });

  it('warns when the running balance really goes negative, counting leftovers', () => {
    const p = plan(
      [bill('A', 600, once('2026-12-16')), bill('B', 600, once('2026-12-20')), bill('C', 1000, once('2026-12-22'))],
      {},
      [job(1000)],
    );
    // Income $2000 by Dec 13, bills $2200 -> short $200 at Dec 13.
    expect(p.warnings).toEqual([
      'Your Dec 13 paycheck is short by $200.00, even after using money left over from earlier paychecks.',
    ]);
  });

  it('moves back to the nearest earlier paycheck with room, not always the current one', () => {
    const p = plan(
      [
        bill('Big', 900, once('2027-01-08')), // fits Dec 27 alone
        bill('Next', 900, once('2027-01-09')),
      ],
      {},
      [job(1000)],
    );
    // Both want Dec 27 ($1800 > $1000): the first moves to Dec 13 (nearest with room).
    expect(item(p, 'Big').paydayDate).toBe('2026-12-13');
    expect(item(p, 'Big').status).toBe('can-wait');
    expect(item(p, 'Big').reason).toMatch(/Moved to your Dec 13 paycheck/);
    expect(item(p, 'Next').paydayDate).toBe('2026-12-27');
    expect(p.warnings).toEqual([]);
  });

  it('shows a shortfall warning when nothing fits', () => {
    const p = plan([bill('Rent', 1500, once('2026-12-05'))], {}, [job(1000)]);
    expect(p.warnings).toEqual(['Your Nov 29 paycheck is short by $500.00.']);
  });

  it('no paychecks set up -> "Money on hand" bucket with a warning', () => {
    const p = plan([bill('Rent', 1500, once('2026-12-05'))], {}, []);
    expect(p.current.key).toBe('none');
    expect(p.warnings[0]).toMatch(/before your first paycheck/);
  });
});

describe('schedules end to end', () => {
  it('twice-monthly paydays on the 15th and last day, with weekend rule', () => {
    const semi: Paycheck = { id: 's', name: 'Job', amount: 150000, frequency: { kind: 'semimonthly', day1: 15, day2: 31 } };
    // Today Dec 1 2026. Paydays: Mon Nov 30, Tue Dec 15, Thu Dec 31.
    const p = plan(
      [bill('Card', 100, { kind: 'monthly', day: 18 }), bill('Loan', 100, { kind: 'monthly', day: 16 })],
      { weekendToFriday: true },
      [semi],
      '2026-12-01',
    );
    expect(p.current.date).toBe('2026-11-30');
    expect(p.next?.date).toBe('2026-12-15');
    const card = p.items.find((i) => i.due.name === 'Card' && i.due.dueDate === '2026-12-18')!;
    const loan = p.items.find((i) => i.due.name === 'Loan' && i.due.dueDate === '2026-12-16')!;
    expect(card.status).toBe('can-wait'); // pay by Dec 16, Dec 15 check works
    expect(loan.status).toBe('pay-now'); // pay by Dec 14, Dec 15 is too late
  });

  it('weekend payday moved to Friday makes a bill able to wait', () => {
    // Next scheduled payday Sun Dec 13 -> Fri Dec 11. Bill due Dec 13, pay by Dec 11.
    const b = bill('Card', 100, once('2026-12-13'));
    expect(item(plan([b], { weekendToFriday: true }), 'Card').status).toBe('can-wait');
    expect(item(plan([b], { weekendToFriday: false }), 'Card').status).toBe('pay-now');
  });

  it('last paycheck in the window still counts bills due just after the window', () => {
    // Window 14 days: Nov 30 -> Dec 14. Paycheck Dec 13 is in it; next is Dec 27.
    const p = plan([bill('Late', 100, once('2026-12-20'))], { planningDays: 14 });
    expect(item(p, 'Late').paydayDate).toBe('2026-12-13');
  });
});
