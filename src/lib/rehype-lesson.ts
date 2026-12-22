import type { Element, ElementContent, Root } from 'hast';
import type { VFile } from 'vfile';

/** What each step promises, in the order Pólya puts them. */
const TEASERS = ['What is really being asked?', 'Ideas first. No code yet.', 'Now write it down.', 'Check it, then keep it.'];

const text = (value: string): ElementContent => ({ type: 'text', value });
const el = (tagName: string, className: string, children: ElementContent[]): Element =>
  ({ type: 'element', tagName, properties: className ? { className: [className] } : {}, children });

const textOf = (node: ElementContent): string =>
  node.type === 'text' ? node.value : node.type === 'element' ? node.children.map(textOf).join('') : '';

/** Turns a ```flow block (one `A -> B -(label)-> C` chain per line) into rows of boxes and arrows. */
export function flowChart(source: string): Element {
  const rows = source.trim().split('\n').map(line => {
    const parts = line.split(/\s*-(?:\(([^)]*)\)-)?>\s*/);
    const cells: ElementContent[] = [];
    parts.forEach((part, i) => {
      if (i % 2 === 0) cells.push(el('span', 'node', [text(part.trim())]));
      else cells.push(el('span', 'arrow', part ? [el('small', '', [text(part)]), text(' → ')] : [text(' → ')]));
    });
    return el('div', 'flow-row', cells);
  });
  return el('div', 'flow', rows);
}

/**
 * Lessons only. Everything before the first h2 is the question. Each h2 after it becomes
 * a closed <details>, so nobody sees an answer they didn't ask for.
 */
export function rehypeLesson() {
  return (tree: Root, file: VFile) => {
    if (!/[\\/]learn[\\/]/.test(file.path ?? '')) return;
    const question: ElementContent[] = [];
    const steps: Element[] = [];
    for (const node of tree.children as ElementContent[]) {
      if (node.type === 'element' && node.tagName === 'h2') {
        const n = steps.length;
        const label = el('span', 'step-name', [
          el('b', '', node.children),
          el('small', '', [text(TEASERS[n] ?? '')]),
        ]);
        steps.push(el('details', 'step', [el('summary', '', [el('span', 'step-n', [text(String(n + 1))]), label])]));
        continue;
      }
      let out = node;
      if (node.type === 'element' && node.tagName === 'pre') {
        const code = node.children[0];
        const classes = code?.type === 'element' ? String(code.properties.className ?? '') : '';
        if (classes.includes('language-flow')) out = flowChart(textOf(code));
      }
      (steps.at(-1)?.children ?? question).push(out);
    }
    if (steps.length !== 4) throw new Error(`${file.path}: a lesson needs exactly four "## " steps, found ${steps.length}.`);
    tree.children = [el('div', 'question', question), el('div', 'steps', steps)];
  };
}
