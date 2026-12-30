import { Marked, type Token, type Tokens } from 'marked';

import { decodeEntities } from './entities';

const marked = new Marked({ gfm: true });

export const parse = (markdown: string): Token[] => marked.lexer(markdown);

/** The items of task lists, in the order they are shown. */
export function tasksOf(tokens: readonly Token[], found: Tokens.ListItem[] = []) {
  for (const token of tokens) {
    if (token.type === 'list') {
      for (const item of (token as Tokens.List).items) {
        if (item.task) found.push(item);
        tasksOf(item.tokens, found);
      }
    } else if (token.type === 'blockquote') {
      tasksOf((token as Tokens.Blockquote).tokens, found);
    }
  }
  return found;
}

/** What the tokens say, without their marks. */
export function plainText(tokens: readonly Token[] | undefined): string {
  return (tokens ?? [])
    .map((token) => {
      if (token.type === 'checkbox') return '';
      if (token.type === 'br') return ' ';
      if ('tokens' in token && token.tokens) return plainText(token.tokens);
      const text = 'text' in token ? String(token.text) : '';
      return token.type === 'codespan' || token.type === 'html' ? text : decodeEntities(text);
    })
    .join('');
}

// A box of a task: after the marks of its list item, and of quotes around it.
const box = /(?:^|\n)[ \t>]*(?:(?:[-*+]|\d{1,9}[.)])[ \t]+)+\[[ xX]\]/g;

/**
 * The text with the `index`th box of its task lists ticked or cleared, or `null`
 * when it cannot be told which mark that is. The lexer does not say where a
 * token was, so a change is read back and kept only if it changed that one box.
 */
export function setTask(markdown: string, index: number, checked: boolean): string | null {
  const before = tasksOf(parse(markdown)).map((task) => Boolean(task.checked));
  if (index < 0 || index >= before.length) return null;
  const wanted = before.map((state, at) => (at === index ? checked : state)).join();
  // Where the mark between the brackets of each candidate is.
  const marks = [...markdown.matchAll(box)].map((match) => match.index + match[0].length - 2);
  const likely = [...marks.slice(index), ...marks.slice(0, index)];
  for (const at of likely) {
    const changed = `${markdown.slice(0, at)}${checked ? 'x' : ' '}${markdown.slice(at + 1)}`;
    const after = tasksOf(parse(changed)).map((task) => Boolean(task.checked));
    if (after.join() === wanted) return changed;
  }
  return null;
}
