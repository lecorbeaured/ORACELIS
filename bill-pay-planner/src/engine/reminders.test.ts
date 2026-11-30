import { buildPlan } from './planner';
import { buildICS, dueSoon, whenText } from './reminders';
import type { AppData } from './types';

const data: AppData = {
  version: 1,
  settings: { payAheadDays: 2, planningDays: 30, weekendToFriday: false },
  paychecks: [{ id: 'job', name: 'Job', amount: 2000_00, frequency: { kind: 'biweekly', anchor: '2026-11-29' } }],
  bills: [
    { id: 'late', name: 'Late, Inc; "LLC"', amount: 50_00, estimated: false, payRightAway: false, dueRule: { kind: 'once', date: '2026-12-01' }, paidDates: [] },
    { id: 'cap', name: 'Capital One', amount: 150_00, estimated: false, payRightAway: false, dueRule: { kind: 'once', date: '2026-12-17' }, paidDates: [] },
    { id: 'soon', name: 'Phone', amount: 80_00, estimated: true, payRightAway: false, dueRule: { kind: 'once', date: '2026-12-05' }, paidDates: [] },
    { id: 'done', name: 'Gym', amount: 30_00, estimated: false, payRightAway: false, dueRule: { kind: 'once', date: '2026-12-04' }, paidDates: ['2026-12-04'] },
  ],
};

describe('due soon', () => {
  it('lists overdue and upcoming unpaid bills, soonest first', () => {
    const today = '2026-12-02';
    const r = dueSoon(buildPlan(data, today), today, 7);
    expect(r.map((x) => x.text)).toEqual([
      'Late, Inc; "LLC" $50.00 was due yesterday',
      'Phone $80.00 is due in 3 days',
    ]);
  });
  it('wording', () => {
    expect(whenText(-3)).toBe('was due 3 days ago');
    expect(whenText(0)).toBe('is due today');
    expect(whenText(1)).toBe('is due tomorrow');
  });
});

describe('ics export', () => {
  const ics = buildICS(buildPlan(data, '2026-11-30'), '20261130T120000Z');
  const lines = ics.split('\r\n');

  it('is a valid calendar with CRLF line endings', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/\n/);
  });
  it('one all-day event per unpaid bill, none for paid ones', () => {
    expect(lines.filter((l) => l === 'BEGIN:VEVENT')).toHaveLength(3);
    expect(ics).not.toMatch(/Gym/);
    expect(lines).toContain('DTSTART;VALUE=DATE:20261217');
    expect(lines).toContain('DTEND;VALUE=DATE:20261218');
    expect(lines).toContain('UID:cap@2026-12-17@bill-pay-planner');
    expect(lines).toContain('TRIGGER:-P2D');
  });
  it('escapes special characters and says which paycheck to use', () => {
    expect(ics).toContain('SUMMARY:Late\\, Inc\\; "LLC" due: $50.00');
    const unfolded = ics.replace(/\r\n /g, '');
    expect(unfolded).toContain('SUMMARY:Phone due: $80.00 (estimated)');
    expect(unfolded).toMatch(/Capital One due: \$150\.00\r\nDESCRIPTION:Amount: \$150\.00\\nPay from your Dec 13 paycheck\./);
  });
  it('folds long lines at 75 octets', () => {
    for (const l of lines) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
  });
});
