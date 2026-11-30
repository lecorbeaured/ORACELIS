import { addDays, clampedDate, daysBetween, isValidISO, weekendToFriday } from './dates';

describe('dates', () => {
  it('clamps day 31 to the end of shorter months', () => {
    expect(clampedDate(2026, 2, 31)).toBe('2026-02-28');
    expect(clampedDate(2028, 2, 31)).toBe('2028-02-29');
    expect(clampedDate(2026, 4, 31)).toBe('2026-04-30');
    expect(clampedDate(2026, 1, 31)).toBe('2026-01-31');
  });
  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-11-29', 14)).toBe('2026-12-13');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('counts calendar days without DST drift', () => {
    expect(daysBetween('2026-03-01', '2026-03-15')).toBe(14); // spans US DST start
    expect(daysBetween('2026-11-13', '2026-11-29')).toBe(16);
  });
  it('moves weekend paydays to Friday', () => {
    expect(weekendToFriday('2026-11-28')).toBe('2026-11-27'); // Sat
    expect(weekendToFriday('2026-11-29')).toBe('2026-11-27'); // Sun
    expect(weekendToFriday('2026-11-30')).toBe('2026-11-30'); // Mon
  });
  it('validates ISO dates', () => {
    expect(isValidISO('2026-02-28')).toBe(true);
    expect(isValidISO('2026-02-30')).toBe(false);
    expect(isValidISO('11/30/2026')).toBe(false);
  });
});
