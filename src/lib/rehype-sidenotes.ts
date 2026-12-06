import type { Element, ElementContent, Root, RootContent } from 'hast';
import { visit } from 'unist-util-visit';

const isElement = (node: RootContent | ElementContent): node is Element => node.type === 'element';

/** Copies a node tree without the footnote back-link arrows. */
function withoutBackrefs(nodes: ElementContent[]): ElementContent[] {
  return nodes
    .filter(n => !(isElement(n) && n.properties.dataFootnoteBackref !== undefined))
    .map(n => (isElement(n) ? { ...n, children: withoutBackrefs(n.children) } : structuredClone(n)));
}

/**
 * Copies each GFM footnote into an <aside class="sidenote"> placed right before the
 * top-level block that first references it, so the floated note lines up with that block.
 * CSS shows the asides on wide screens and the regular footnotes section on narrow ones.
 */
export function rehypeSidenotes() {
  return (tree: Root) => {
    const section = tree.children.find(
      (n): n is Element => isElement(n) && n.properties.dataFootnotes !== undefined,
    );
    if (!section) return;

    const notes = new Map<string, ElementContent[]>();
    visit(section, 'element', li => {
      if (li.tagName === 'li' && typeof li.properties.id === 'string') notes.set(li.properties.id, withoutBackrefs(li.children));
    });

    const seen = new Set<string>();
    const children: RootContent[] = [];
    for (const block of tree.children) {
      if (block === section || !isElement(block)) {
        children.push(block);
        continue;
      }
      visit(block, 'element', ref => {
        if (ref.tagName !== 'a' || ref.properties.dataFootnoteRef === undefined) return;
        const id = String(ref.properties.href ?? '').replace(/^#/, '');
        const content = notes.get(id);
        if (!content || seen.has(id)) return;
        seen.add(id);
        const number = ref.children.find(c => c.type === 'text')?.value ?? '';
        children.push({
          type: 'element',
          tagName: 'aside',
          properties: { className: ['sidenote'] },
          children: [{ type: 'element', tagName: 'span', properties: { className: ['sidenote-number'] }, children: [{ type: 'text', value: number }] }, ...content],
        });
      });
      children.push(block);
    }
    tree.children = children;
  };
}
