import { getCollection, type CollectionEntry } from 'astro:content';

export type Lesson = CollectionEntry<'lessons'>;

export const TRACKS = {
  coding: {
    title: 'Coding',
    tagline: 'Think first, then type',
    // The philosopher and the rocket, from the site's sheet of prints.
    print: '--x:100%;--y:50%',
    unit: 'Day',
    minutes: 15,
    blurb: 'Sixty problems over ten days, shuffled so that nothing on the page tells you which technique to reach for.',
    description: 'Sixty coding interview problems, each worked through the way George Pólya would.',
    placeholder: 'My approach, its time and space cost, and two inputs that could break it.',
    first: 'Solved it in my head',
    second: 'Coded it',
  },
  'system-design': {
    title: 'System design',
    tagline: 'Draw it before you build it',
    print: '--x:50%;--y:1.5%',
    unit: 'Pair',
    minutes: 45,
    blurb: 'Sixteen systems in eight pairs. Talk each one through out loud before you open anything.',
    description: 'Sixteen system design interview questions, each worked through the way George Pólya would.',
    placeholder: 'Requirements, rough numbers, the boxes, the one hard part, and what breaks at ten times the load.',
    first: 'Designed it out loud',
    second: 'Redid the hard part',
  },
} as const;

export type Track = keyof typeof TRACKS;
export const trackKeys = Object.keys(TRACKS) as Track[];

export const trackOf = (lesson: Lesson): Track => lesson.id.split('/')[0] as Track;
/** `coding/01-two-sum` is served at `two-sum`. */
export const slugOf = (lesson: Lesson): string => lesson.id.split('/')[1].replace(/^\d+-/, '');
export const pathOf = (lesson: Lesson): string => `/learn/${trackOf(lesson)}/${slugOf(lesson)}/`;

export async function lessonsIn(track: Track): Promise<Lesson[]> {
  const all = await getCollection('lessons', lesson => trackOf(lesson) === track);
  return all.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
}
