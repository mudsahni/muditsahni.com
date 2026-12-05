import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE } from '../config';
import { getEntries } from '../lib/content';
import { formatLong } from '../lib/dates';
import { topicLabel } from '../lib/topics';
import { url } from '../lib/url';

export async function GET(context: APIContext) {
  const absolute = (path: string) => new URL(url(path), context.site).href;
  const entries = await getEntries();
  return rss({
    title: SITE.name,
    description: SITE.tagline,
    site: absolute('/'),
    trailingSlash: false,
    items: entries.map(e =>
      e.kind === 'essay'
        ? { title: e.title, link: absolute(`essays/${e.id}/`), pubDate: e.date, description: e.dek, categories: [topicLabel(e.topic)] }
        : {
            title: `Note: ${topicLabel(e.topic)}, ${formatLong(e.date)}`,
            link: absolute(`notes/#${e.id}`),
            pubDate: e.date,
            content: e.html,
            categories: [topicLabel(e.topic)],
          },
    ),
  });
}
