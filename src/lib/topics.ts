export const TOPIC_KEYS = ['history', 'world', 'ideas', 'science', 'technology', 'cinema', 'books', 'nonsense'] as const;

export type TopicKey = (typeof TOPIC_KEYS)[number];

export const TOPIC_LABELS: Record<TopicKey, string> = {
  history: 'History',
  world: 'World',
  ideas: 'Ideas',
  science: 'Science',
  technology: 'Technology',
  cinema: 'Cinema',
  books: 'Books',
  nonsense: 'Nonsense',
};

export const TOPIC_BLURBS: Record<TopicKey, string> = {
  history: 'Empires, maps and the long view',
  world: 'News and global events, slightly after the fact',
  ideas: 'Philosophy, mostly amateur',
  science: 'Things that are true whether or not we like it',
  technology: 'Machines and what they do to us',
  cinema: 'Films, defended and attacked',
  books: 'Literature and other long reads',
  nonsense: 'Stupid things, taken seriously',
};

export function topicLabel(key: TopicKey): string {
  return TOPIC_LABELS[key];
}
