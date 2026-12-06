import { describe, expect, it } from 'vitest';
import { dateFromId, formatDayMonth, formatLong, formatShort, isoDate } from '../../src/lib/dates';

// npm test runs with TZ=America/Los_Angeles, so these fail if formatting uses local time.
describe('dates', () => {
  const d = new Date('2026-12-02');

  it('formats short, long and day-month forms in UTC', () => {
    expect(formatShort(d)).toBe('2 Dec 2026');
    expect(formatLong(d)).toBe('2 December 2026');
    expect(formatDayMonth(d)).toBe('2 Dec');
    expect(isoDate(d)).toBe('2026-12-02');
  });

  it('abbreviates September as Sep', () => {
    expect(formatShort(new Date('2026-09-05'))).toBe('5 Sep 2026');
  });

  it('handles the first day of the year', () => {
    expect(formatLong(new Date('2026-01-01'))).toBe('1 January 2026');
  });
});

describe('dateFromId', () => {
  it('reads the date at the start of a note filename', () => {
    expect(isoDate(dateFromId('2026-12-06-1432')!)).toBe('2026-12-06');
    expect(isoDate(dateFromId('2026-11-21-2')!)).toBe('2026-11-21');
    expect(isoDate(dateFromId('2026-11-21')!)).toBe('2026-11-21');
  });

  it('returns nothing for filenames without a valid date', () => {
    expect(dateFromId('untitled')).toBeUndefined();
    expect(dateFromId('2026-13-40')).toBeUndefined();
  });
});
