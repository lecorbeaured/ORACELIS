import { isValidISO } from './dates';
import type { AppData, Bill, DueRule, PayFrequency, Paycheck, Settings } from './types';
import { DEFAULT_SETTINGS } from './types';

export const STORAGE_KEY = 'bill-pay-planner:v1';

/** Minimal subset of the Web Storage API, so tests can pass a fake. */
export interface KV {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function emptyData(): AppData {
  return { version: 1, bills: [], paychecks: [], settings: { ...DEFAULT_SETTINGS } };
}

export function load(store: KV | null): AppData {
  if (!store) return emptyData();
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    return parseData(raw);
  } catch {
    return emptyData();
  }
}

/** Returns false if the browser refused to save (private mode, storage full...). */
export function save(store: KV | null, data: AppData): boolean {
  if (!store) return false;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function exportJSON(data: AppData): string {
  return JSON.stringify(data, null, 2);
}

/** Parse and validate a backup. Throws an Error with a readable message if it's not valid. */
export function parseData(raw: string): AppData {
  let obj: unknown;
  try {
    obj = JSON.parse(raw);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  if (!isObj(obj) || obj.version !== 1) throw new Error('That file is not a Bill Pay Planner backup.');
  if (!Array.isArray(obj.bills) || !Array.isArray(obj.paychecks)) throw new Error('Backup is missing bills or paychecks.');
  return {
    version: 1,
    bills: obj.bills.map((b, i) => checkBill(b, i)),
    paychecks: obj.paychecks.map((p, i) => checkPaycheck(p, i)),
    settings: checkSettings(obj.settings),
  };
}

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const isInt = (x: unknown, min: number, max: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max;
const isStr = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 200;
const isDate = (x: unknown): x is string => typeof x === 'string' && isValidISO(x);
const MAX_CENTS = 100_000_000_00;

function fail(what: string): never {
  throw new Error(`Backup has an invalid ${what}.`);
}

function checkDueRule(r: unknown, where: string): DueRule {
  if (!isObj(r)) fail(`${where} due date`);
  switch (r.kind) {
    case 'monthly':
      if (isInt(r.day, 1, 31)) return { kind: 'monthly', day: r.day };
      break;
    case 'everyNWeeks':
      if (isInt(r.weeks, 1, 52) && isDate(r.anchor)) return { kind: 'everyNWeeks', weeks: r.weeks, anchor: r.anchor };
      break;
    case 'yearly':
      if (isInt(r.month, 1, 12) && isInt(r.day, 1, 31)) return { kind: 'yearly', month: r.month, day: r.day };
      break;
    case 'once':
      if (isDate(r.date)) return { kind: 'once', date: r.date };
      break;
  }
  return fail(`${where} due date`);
}

function checkBill(b: unknown, i: number): Bill {
  const where = `bill #${i + 1}`;
  if (!isObj(b) || !isStr(b.id) || !isStr(b.name) || !isInt(b.amount, 0, MAX_CENTS)) fail(where);
  const paidDates = Array.isArray(b.paidDates) ? b.paidDates : [];
  if (!paidDates.every(isDate)) fail(`${where} paid date`);
  return {
    id: b.id,
    name: b.name,
    amount: b.amount,
    estimated: b.estimated === true,
    payRightAway: b.payRightAway === true,
    dueRule: checkDueRule(b.dueRule, where),
    paidDates: paidDates as string[],
  };
}

function checkFrequency(f: unknown, where: string): PayFrequency {
  if (!isObj(f)) fail(`${where} schedule`);
  switch (f.kind) {
    case 'weekly':
    case 'biweekly':
      if (isDate(f.anchor)) return { kind: f.kind, anchor: f.anchor };
      break;
    case 'semimonthly':
      if (isInt(f.day1, 1, 31) && isInt(f.day2, 1, 31)) return { kind: 'semimonthly', day1: f.day1, day2: f.day2 };
      break;
    case 'monthly':
      if (isInt(f.day, 1, 31)) return { kind: 'monthly', day: f.day };
      break;
  }
  return fail(`${where} schedule`);
}

function checkPaycheck(p: unknown, i: number): Paycheck {
  const where = `paycheck #${i + 1}`;
  if (!isObj(p) || !isStr(p.id) || !isStr(p.name) || !isInt(p.amount, 0, MAX_CENTS)) fail(where);
  return { id: p.id, name: p.name, amount: p.amount, frequency: checkFrequency(p.frequency, where) };
}

function checkSettings(s: unknown): Settings {
  if (!isObj(s)) return { ...DEFAULT_SETTINGS };
  return {
    payAheadDays: isInt(s.payAheadDays, 0, 14) ? s.payAheadDays : DEFAULT_SETTINGS.payAheadDays,
    planningDays: isInt(s.planningDays, 14, 366) ? s.planningDays : DEFAULT_SETTINGS.planningDays,
    weekendToFriday: typeof s.weekendToFriday === 'boolean' ? s.weekendToFriday : DEFAULT_SETTINGS.weekendToFriday,
  };
}
