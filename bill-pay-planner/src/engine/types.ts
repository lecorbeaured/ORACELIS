/** A plain calendar date in YYYY-MM-DD form. No times, no timezones. */
export type ISODate = string;
/** Money is always stored as whole cents. */
export type Cents = number;

export type DueRule =
  | { kind: 'monthly'; day: number } // day 1-31; 31 means "last day" in shorter months
  | { kind: 'everyNWeeks'; weeks: number; anchor: ISODate }
  | { kind: 'yearly'; month: number; day: number } // month 1-12
  | { kind: 'once'; date: ISODate };

export interface Bill {
  id: string;
  name: string;
  amount: Cents;
  estimated: boolean;
  dueRule: DueRule;
  /** Never suggest waiting for a later paycheck. */
  payRightAway: boolean;
  /** Due dates (ISO) the user has marked as paid. */
  paidDates: ISODate[];
}

export type PayFrequency =
  | { kind: 'weekly'; anchor: ISODate }
  | { kind: 'biweekly'; anchor: ISODate }
  | { kind: 'semimonthly'; day1: number; day2: number } // 31 = last day of month
  | { kind: 'monthly'; day: number };

export interface Paycheck {
  id: string;
  name: string;
  amount: Cents;
  frequency: PayFrequency;
}

export interface Settings {
  /** Days before the due date the money must be in hand. */
  payAheadDays: number;
  /** How many days ahead to plan. */
  planningDays: number;
  /** Move weekend paydays to the Friday before. */
  weekendToFriday: boolean;
}

export interface AppData {
  version: 1;
  bills: Bill[];
  paychecks: Paycheck[];
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = {
  payAheadDays: 2,
  planningDays: 60,
  weekendToFriday: true,
};
