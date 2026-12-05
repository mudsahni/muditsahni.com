import { describe, expect, it } from 'vitest';
import { countByTopic, dateline, isVisible, sortEntries, type EssayEntry, type NoteEntry } from '../../src/lib/entries';

const essay = (id: string, date: string, topic: EssayEntry['topic'] = 'history'): EssayEntry =>
  ({ kind: 'essay', id, date: new Date(date), topic, title: id, dek: '', minutes: 1 });
const note = (id: string, topic: NoteEntry['topic'] = 'nonsense'): NoteEntry =>
  ({ kind: 'note', id, date: new Date(id.slice(0, 10)), topic, html: '' });

describe('isVisible', () => {
  it('hides drafts unless drafts are included', () => {
    expect(isVisible(true, false)).toBe(false);
    expect(isVisible(true, true)).toBe(true);
    expect(isVisible(undefined, false)).toBe(true);
    expect(isVisible(false, false)).toBe(true);
  });
});

describe('sortEntries', () => {
  it('orders by date, then essays before notes, then id descending', () => {
    const input = [note('2026-11-21'), essay('empires', '2026-11-21'), note('2026-11-30', 'cinema'), note('2026-11-21-2')];
    expect(sortEntries(input).map(e => e.id)).toEqual(['2026-11-30', 'empires', '2026-11-21-2', '2026-11-21']);
  });

  it('does not mutate its input', () => {
    const input = [note('2026-01-01'), note('2026-02-01')];
    sortEntries(input);
    expect(input.map(e => e.id)).toEqual(['2026-01-01', '2026-02-01']);
  });
});

describe('countByTopic', () => {
  it('counts every topic, including empty ones', () => {
    const counts = countByTopic([note('2026-01-01', 'cinema'), note('2026-01-02'), note('2026-01-03')]);
    expect(counts.cinema).toBe(1);
    expect(counts.nonsense).toBe(2);
    expect(counts.history).toBe(0);
    expect(Object.keys(counts)).toHaveLength(8);
  });
});

describe('dateline', () => {
  it('numbers the issue by entry count and dates it by the newest entry', () => {
    const d = dateline(sortEntries([note('2026-11-21'), essay('empires', '2026-12-02')]));
    expect(d?.number).toBe(2);
    expect(d?.date.toISOString().slice(0, 10)).toBe('2026-12-02');
  });

  it('is null when nothing is published', () => {
    expect(dateline([])).toBeNull();
  });
});
