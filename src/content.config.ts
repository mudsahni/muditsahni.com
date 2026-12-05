import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { TOPIC_KEYS } from './lib/topics';

const common = {
  date: z.coerce.date(),
  topic: z.enum(TOPIC_KEYS),
  draft: z.boolean().default(false),
};

const essays = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/essays' }),
  schema: z.object({ title: z.string().min(1), dek: z.string().min(1), ...common }),
});

const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z.object(common),
});

export const collections = { essays, notes };
