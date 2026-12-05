import { describe, expect, it } from 'vitest';
import { readingMinutes } from '../../src/lib/reading-time';

describe('readingMinutes', () => {
  it('is at least one minute', () => {
    expect(readingMinutes('')).toBe(1);
  });

  it('rounds up at 230 words per minute', () => {
    expect(readingMinutes('word '.repeat(230))).toBe(1);
    expect(readingMinutes('word '.repeat(231))).toBe(2);
    expect(readingMinutes('word\n\n'.repeat(1000))).toBe(5);
  });
});
