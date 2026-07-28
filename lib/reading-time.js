const WORDS_PER_MINUTE = 220;

/**
 * Minutes to read the given HTML or plain text, rounded up, minimum 1.
 * Tags are replaced with a space so adjacent blocks don't merge into one word.
 */
export function readingTime(content) {
  const text = String(content ?? "").replace(/<[^>]+>/g, " ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
