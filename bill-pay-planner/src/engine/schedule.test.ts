import { dueDates, expandBills, expandPaydays, scheduledPayDates } from './schedule';
import type { Bill, Paycheck } from './types';

const dates = (xs: { date: string }[]) => xs.map((x) => x.date);

describe('pay dates', () => {
  it('biweekly steps forward and backward from the anchor', () => {
    expect(scheduledPayDates({ kind: 'biweekly', anchor: '2026-11-27' }, '2026-11-01', '2026-12-31')).toEqual([
      '2026-11-13',
      '2026-11-27',
      '2026-12-11',
      '2026-12-25',
    ]);
  });
  it('weekly', () => {
    expect(scheduledPayDates({ kind: 'weekly', anchor: '2026-12-04' }, '2026-11-20', '2026-12-05')).toEqual([
      '2026-11-20',
      '2026-11-27',
      '2026-12-04',
    ]);
  });
  it('twice a month on the 15th and last day', () => {
    expect(
      scheduledPayDates({ kind: 'semimonthly', day1: 15, day2: 31 }, '2026-01-01', '2026-04-30'),
    ).toEqual([
      '2026-01-15', '2026-01-31',
      '2026-02-15', '2026-02-28',
      '2026-03-15', '2026-03-31',
      '2026-04-15', '2026-04-30',
    ]);
  });
  it('monthly on the 31st clamps', () => {
    expect(scheduledPayDates({ kind: 'monthly', day: 31 }, '2026-02-01', '2026-04-30')).toEqual([
      '2026-02-28',
      '2026-03-31',
      '2026-04-30',
    ]);
  });
});

describe('weekend paydays', () => {
  const p: Paycheck = { id: 'p', name: 'Job', amount: 100000, frequency: { kind: 'semimonthly', day1: 15, day2: 31 } };
  it('moves to the Friday before when enabled', () => {
    // Nov 15 2026 is a Sunday; Nov 30 is a Monday.
    expect(dates(expandPaydays([p], '2026-11-01', '2026-11-30', true))).toEqual(['2026-11-13', '2026-11-30']);
  });
  it('stays put when disabled', () => {
    expect(dates(expandPaydays([p], '2026-11-01', '2026-11-30', false))).toEqual(['2026-11-15', '2026-11-30']);
  });
  it('catches a Sunday payday just past the window that lands on Friday inside it', () => {
    // Window ends Fri Nov 13; scheduled Sun Nov 15 -> Fri Nov 13.
    expect(dates(expandPaydays([p], '2026-11-01', '2026-11-13', true))).toEqual(['2026-11-13']);
  });
});

describe('bill due dates', () => {
  it('monthly day 31 in Feb and Apr', () => {
    expect(dueDates({ kind: 'monthly', day: 31 }, '2026-01-01', '2026-04-30')).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
      '2026-04-30',
    ]);
  });
  it('every N weeks', () => {
    expect(dueDates({ kind: 'everyNWeeks', weeks: 4, anchor: '2026-11-03' }, '2026-11-01', '2027-01-01')).toEqual([
      '2026-11-03',
      '2026-12-01',
      '2026-12-29',
    ]);
  });
  it('yearly and once', () => {
    expect(dueDates({ kind: 'yearly', month: 2, day: 29 }, '2026-01-01', '2028-12-31')).toEqual([
      '2026-02-28',
      '2027-02-28',
      '2028-02-29',
    ]);
    expect(dueDates({ kind: 'once', date: '2026-12-05' }, '2026-12-01', '2026-12-31')).toEqual(['2026-12-05']);
    expect(dueDates({ kind: 'once', date: '2027-01-05' }, '2026-12-01', '2026-12-31')).toEqual([]);
  });
  it('marks paid occurrences', () => {
    const bill: Bill = {
      id: 'b', name: 'Phone', amount: 8000, estimated: false, payRightAway: false,
      dueRule: { kind: 'monthly', day: 10 }, paidDates: ['2026-11-10'],
    };
    const out = expandBills([bill], '2026-11-01', '2026-12-31');
    expect(out.map((o) => [o.dueDate, o.paid])).toEqual([
      ['2026-11-10', true],
      ['2026-12-10', false],
    ]);
  });
});
