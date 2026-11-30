import { buildPlan } from './planner';
import { sampleData } from './sample';
import { STORAGE_KEY, emptyData, exportJSON, load, parseData, save, type KV } from './storage';

function fakeStore(): KV & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

describe('storage', () => {
  it('round-trips through save/load', () => {
    const s = fakeStore();
    const d = sampleData('2026-11-30');
    expect(save(s, d)).toBe(true);
    expect(load(s)).toEqual(d);
  });
  it('returns empty data when nothing is saved, storage is unavailable, or data is corrupt', () => {
    expect(load(fakeStore())).toEqual(emptyData());
    expect(load(null)).toEqual(emptyData());
    const s = fakeStore();
    s.data.set(STORAGE_KEY, '{not json');
    expect(load(s)).toEqual(emptyData());
  });
  it('reports a failed save instead of throwing', () => {
    const broken: KV = { getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); } };
    expect(save(broken, emptyData())).toBe(false);
    expect(save(null, emptyData())).toBe(false);
  });
  it('export -> import round-trip', () => {
    const d = sampleData('2026-11-30');
    expect(parseData(exportJSON(d))).toEqual(d);
  });
  it('rejects bad backups with readable messages', () => {
    expect(() => parseData('nope')).toThrow('not valid JSON');
    expect(() => parseData('{"version":2}')).toThrow('not a Bill Pay Planner backup');
    const d = sampleData('2026-11-30') as any;
    d.bills[0].amount = 12.5;
    expect(() => parseData(JSON.stringify(d))).toThrow('invalid bill #1');
    const d2 = sampleData('2026-11-30') as any;
    d2.paychecks[0].frequency = { kind: 'biweekly', anchor: '2026-02-30' };
    expect(() => parseData(JSON.stringify(d2))).toThrow('invalid paycheck #1 schedule');
  });
  it('fills in missing/out-of-range settings with defaults', () => {
    const d = sampleData('2026-11-30') as any;
    d.settings = { payAheadDays: 99 };
    expect(parseData(JSON.stringify(d)).settings).toEqual({ payAheadDays: 2, planningDays: 60, weekendToFriday: true });
  });
});

describe('sample data', () => {
  it('produces a sensible plan with the Capital One bill able to wait', () => {
    // Today Mon Nov 30 -> last payday Sun Nov 29 -> Fri Nov 27 after weekend rule; next Fri Dec 11.
    const p = buildPlan(sampleData('2026-11-30'), '2026-11-30');
    expect(p.current.date).toBe('2026-11-27');
    expect(p.next?.date).toBe('2026-12-11');
    const cap = p.items.find((i) => i.due.name === 'Capital One' && i.due.dueDate === '2026-12-17')!;
    expect(cap.status).toBe('can-wait');
    const rent = p.items.find((i) => i.due.name === 'Rent' && i.due.dueDate === '2026-12-01')!;
    expect(rent.status).toBe('pay-now');
    expect(p.warnings).toEqual([]);
  });
});
