import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { TOPIC_KEYS } from './lib/topics';

// Build tests point this at tests/fixtures/content so they don't depend on the real posts.
const root = process.env.CONTENT_DIR ?? './src/content';

const common = {
  date: z.coerce.date(),
  topic: z.enum(TOPIC_KEYS),
  draft: z.boolean().default(false),
};

const essays = defineCollection({
  loader: glob({ pattern: '**/*.md', base: `${root}/essays` }),
  schema: z.object({
    title: z.string().min(1), dek: z.string().min(1), ...common,
    book: z.string().trim().min(1).optional(),
    author: z.string().trim().min(1).optional(),
    project: z.enum(['In progress', 'Released', 'On hold']).optional(),
  }).refine(e => Boolean(e.book) === Boolean(e.author), 'A book review needs both book and author.')
    .refine(e => !(e.project && e.book), 'Choose either a project or a book review for this post.'),
});

// A note without a date takes it from its filename (see getEntries).
const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: `${root}/notes` }),
  schema: z.object({ ...common, date: common.date.optional() }),
});

// Interview lessons. The number at the front of a filename sets the order and stays out of the URL.
const lessons = defineCollection({
  loader: glob({ pattern: '{coding,system-design}/*.md', base: `${root}/learn` }),
  schema: z.object({
    title: z.string().min(1),
    /** Coding lessons are grouped by day, designs in pairs. */
    group: z.number().int().positive(),
    level: z.enum(['Easy', 'Medium', 'Hard']).optional(),
    link: z.url().optional(),
    linkNote: z.string().optional(),
  }),
});

export const collections = { essays, notes, lessons };
