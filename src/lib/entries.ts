import { TOPIC_KEYS, type TopicKey } from './topics';

export interface EssayEntry {
  kind: 'essay';
  id: string;
  date: Date;
  topic: TopicKey;
  title: string;
  dek: string;
  minutes: number;
}

export interface NoteEntry {
  kind: 'note';
  id: string;
  date: Date;
  topic: TopicKey;
  html: string;
}

export type Entry = EssayEntry | NoteEntry;

export function isVisible(draft: boolean | undefined, includeDrafts: boolean): boolean {
  return includeDrafts || !draft;
}

/** Newest first; on the same day essays come before notes, then ids descending. */
export function sortEntries<T extends Entry>(entries: T[]): T[] {
  return [...entries].sort(
    (a, b) =>
      b.date.getTime() - a.date.getTime() ||
      (a.kind === b.kind ? 0 : a.kind === 'essay' ? -1 : 1) ||
      b.id.localeCompare(a.id),
  );
}

export function countByTopic(entries: Entry[]): Record<TopicKey, number> {
  const counts = Object.fromEntries(TOPIC_KEYS.map(k => [k, 0])) as Record<TopicKey, number>;
  for (const e of entries) counts[e.topic]++;
  return counts;
}

/** Masthead dateline: issue number = published entries, date = newest entry. Expects sorted entries. */
export function dateline(entries: Entry[]): { number: number; date: Date } | null {
  return entries.length ? { number: entries.length, date: entries[0].date } : null;
}
