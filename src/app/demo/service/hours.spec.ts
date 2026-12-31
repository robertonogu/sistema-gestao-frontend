import { formatHours, formatMinutes, formatMinutesLong, fromDecimalHours, toDecimalHours } from './hours';

describe('hours', () => {
  it('converts hours and minutes to decimal hours', () => {
    expect(toDecimalHours(1, 30)).toBe(1.5);
    expect(toDecimalHours(0, 20)).toBe(0.33);
  });

  it('never returns 60 minutes', () => {
    expect(fromDecimalHours(1.999)).toEqual({ hours: 2, minutes: 0 });
  });

  it('formats decimal hours', () => {
    expect(formatHours(2)).toBe('2 h');
    expect(formatHours(0.5)).toBe('30 min');
    expect(formatHours(1.25)).toBe('1 h 15 min');
  });

  it('formats minutes', () => {
    expect(formatMinutes(510)).toBe('8h30');
    expect(formatMinutesLong(45)).toBe('45m');
    expect(formatMinutesLong(120)).toBe('2h');
    expect(formatMinutesLong(125)).toBe('2h 5m');
  });
});
