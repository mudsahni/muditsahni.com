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
  schema: z.object({ title: z.string().min(1), dek: z.string().min(1), ...common }),
});

// A note without a date takes it from its filename (see getEntries).
const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: `${root}/notes` }),
  schema: z.object({ ...common, date: common.date.optional() }),
});

export const collections = { essays, notes };
