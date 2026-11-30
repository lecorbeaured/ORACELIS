import { addDays } from './dates';
import type { AppData, ISODate } from './types';
import { DEFAULT_SETTINGS } from './types';

/** Demo data anchored to `today` so it always looks current. */
export function sampleData(today: ISODate): AppData {
  // Most recent payday was 1 day ago, paid every 2 weeks.
  const lastPayday = addDays(today, -1);
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS },
    paychecks: [
      { id: 'pay-job', name: 'Paycheck', amount: 1850_00, frequency: { kind: 'biweekly', anchor: lastPayday } },
    ],
    bills: [
      { id: 'rent', name: 'Rent', amount: 1350_00, estimated: false, payRightAway: true, dueRule: { kind: 'monthly', day: 1 }, paidDates: [] },
      { id: 'capone', name: 'Capital One', amount: 125_00, estimated: false, payRightAway: false, dueRule: { kind: 'monthly', day: 17 }, paidDates: [] },
      { id: 'car', name: 'Car payment', amount: 389_00, estimated: false, payRightAway: false, dueRule: { kind: 'monthly', day: 8 }, paidDates: [] },
      { id: 'phone', name: 'Phone', amount: 85_00, estimated: false, payRightAway: false, dueRule: { kind: 'monthly', day: 22 }, paidDates: [] },
      { id: 'electric', name: 'Electric', amount: 110_00, estimated: true, payRightAway: false, dueRule: { kind: 'monthly', day: 26 }, paidDates: [] },
      { id: 'stream', name: 'Streaming', amount: 15_49, estimated: false, payRightAway: false, dueRule: { kind: 'monthly', day: 12 }, paidDates: [] },
      { id: 'gym', name: 'Gym', amount: 29_99, estimated: false, payRightAway: false, dueRule: { kind: 'monthly', day: 3 }, paidDates: [] },
    ],
  };
}
