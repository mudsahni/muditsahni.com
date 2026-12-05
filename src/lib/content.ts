import { getCollection, type CollectionEntry } from 'astro:content';
import { isVisible, sortEntries, type Entry, type EssayEntry, type NoteEntry } from './entries';
import { readingMinutes } from './reading-time';

const includeDrafts = !import.meta.env.PROD;

export async function getEssays(): Promise<CollectionEntry<'essays'>[]> {
  const essays = await getCollection('essays', e => isVisible(e.data.draft, includeDrafts));
  return essays.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function toEssayEntry(e: CollectionEntry<'essays'>): EssayEntry {
  return {
    kind: 'essay',
    id: e.id,
    date: e.data.date,
    topic: e.data.topic,
    title: e.data.title,
    dek: e.data.dek,
    minutes: readingMinutes(e.body ?? ''),
  };
}

export async function getEntries(): Promise<Entry[]> {
  const notes = await getCollection('notes', n => isVisible(n.data.draft, includeDrafts));
  const noteEntries: NoteEntry[] = notes.map(n => ({
    kind: 'note',
    id: n.id,
    date: n.data.date,
    topic: n.data.topic,
    html: n.rendered?.html ?? '',
  }));
  return sortEntries([...(await getEssays()).map(toEssayEntry), ...noteEntries]);
}
