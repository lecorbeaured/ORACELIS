import { formatMoney, parseMoney } from './money';

describe('money', () => {
  it('parses common inputs to cents', () => {
    expect(parseMoney('12')).toBe(1200);
    expect(parseMoney('$1,234.5')).toBe(123450);
    expect(parseMoney('0.07')).toBe(7);
    expect(parseMoney(' 89.99 ')).toBe(8999);
  });
  it('rejects bad input', () => {
    expect(parseMoney('')).toBeNull();
    expect(parseMoney('abc')).toBeNull();
    expect(parseMoney('1.234')).toBeNull();
    expect(parseMoney('-5')).toBeNull();
  });
  it('formats cents', () => {
    expect(formatMoney(123450)).toBe('$1,234.50');
    expect(formatMoney(7)).toBe('$0.07');
    expect(formatMoney(-2500)).toBe('-$25.00');
  });
});
