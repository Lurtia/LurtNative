// The editor's value is Markdown; the native text view reads and writes a small
// dialect of HTML. This goes between the two. What the view cannot hold, such
// as a table, is kept as a code block so that nothing is lost.

import type { Token, Tokens } from 'marked';

import { decodeEntities } from '../../typography/markdown/entities';
import { parse } from '../../typography/markdown/parse';
import { safeUrl } from '../../typography/markdown/safe-url';
import { escapeUrl, mentionMarkdown } from '../editor/markdown-syntax';

/** What HTML has to say about an image and Markdown does not, and the reverse. */
export interface ImageInfo {
  alt?: string;
  width?: number;
  height?: number;
}

export type Images = Map<string, ImageInfo>;

/** The size of an image whose own size is not known yet. */
export const unknownImage = { width: 240, height: 160 };

type Mark = 'b' | 'i' | 's' | 'u' | 'code';

/** A run of text with one look, the shape both directions pass through. */
interface Segment {
  text: string;
  marks: ReadonlySet<Mark>;
  link?: string | undefined;
  mention?: { id: string } | undefined;
  image?: string | undefined;
}

const plain: ReadonlySet<Mark> = new Set();
/** A break within a paragraph: the view has a paragraph per line. */
const breaks: Segment = { text: '\n', marks: plain };

// --- Markdown to HTML -------------------------------------------------------

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttribute = (text: string) => escapeHtml(text).replace(/"/g, '&quot;');

function inline(
  tokens: readonly Token[] | undefined,
  images: Images,
  marks: ReadonlySet<Mark> = plain,
  link?: string,
): Segment[] {
  const found: Segment[] = [];
  let underlined = false;
  for (const token of tokens ?? []) {
    const current = underlined ? new Set<Mark>([...marks, 'u']) : marks;
    const text = (value: string) => found.push({ text: value, marks: current, link });
    const nested = (mark: Mark) =>
      found.push(
        ...inline((token as Tokens.Strong).tokens, images, new Set([...current, mark]), link),
      );
    switch (token.type) {
      case 'strong':
        nested('b');
        break;
      case 'em':
        nested('i');
        break;
      case 'del':
        nested('s');
        break;
      case 'codespan':
        found.push({ text: token.text, marks: new Set([...current, 'code']), link });
        break;
      case 'br':
        found.push(breaks);
        break;
      case 'checkbox':
        break;
      case 'link': {
        const { href, tokens: inner } = token as Tokens.Link;
        const label = inline(inner, images, current);
        const said = label.map((segment) => segment.text).join('');
        if (href.startsWith('mention:') && said.startsWith('@')) {
          found.push({ text: said, marks: current, mention: { id: href.slice(8) } });
        } else {
          found.push(...inline(inner, images, current, safeUrl(href) || undefined));
        }
        break;
      }
      case 'image': {
        const { href, text: alt } = token as Tokens.Image;
        const url = safeUrl(href);
        if (!url) {
          text(decodeEntities(alt));
          break;
        }
        images.set(url, { ...images.get(url), alt: decodeEntities(alt) });
        found.push({ text: '', marks: current, image: url, link });
        break;
      }
      case 'html':
        if (/^<u>$/i.test(token.raw.trim())) underlined = true;
        else if (/^<\/u>$/i.test(token.raw.trim())) underlined = false;
        else if (/^<br\s*\/?>$/i.test(token.raw.trim())) found.push(breaks);
        else text(token.raw);
        break;
      default: {
        const { tokens: inner, text: value } = token as Tokens.Text;
        if (inner) found.push(...inline(inner, images, current, link));
        else text(decodeEntities(value ?? token.raw).replace(/\n/g, ' '));
      }
    }
  }
  return found;
}

function lines(segments: readonly Segment[]): Segment[][] {
  const result: Segment[][] = [[]];
  for (const segment of segments) {
    if (segment === breaks) result.push([]);
    else result.at(-1)!.push(segment);
  }
  return result;
}

const tagged = (tag: string, body: string) => `<${tag}>${body}</${tag}>`;

function segmentHtml(segment: Segment, images: Images) {
  const { marks, link, mention, image, text } = segment;
  let html: string;
  if (image !== undefined) {
    const { width, height } = { ...unknownImage, ...images.get(image) };
    html = `<img src="${escapeAttribute(image)}" width="${width}" height="${height}"/>`;
  } else if (mention) {
    const said = escapeAttribute(text);
    html = `<mention text="${said}" indicator="@" id="${escapeAttribute(mention.id)}">${escapeHtml(text)}</mention>`;
  } else {
    html = escapeHtml(text);
  }
  for (const mark of ['code', 's', 'u', 'i', 'b'] as const) {
    if (marks.has(mark)) html = tagged(mark, html);
  }
  return link === undefined ? html : `<a href="${escapeAttribute(link)}">${html}</a>`;
}

const lineHtml = (line: readonly Segment[], images: Images) =>
  line.map((segment) => segmentHtml(segment, images)).join('');

const paragraphs = (segments: readonly Segment[], images: Images) =>
  lines(segments).map((line) => {
    const body = lineHtml(line, images);
    return body ? tagged('p', body) : '<br>';
  });

const codeBlock = (code: string) =>
  `<codeblock>\n${code
    .replace(/\n$/, '')
    .split('\n')
    .map((line) => (line ? tagged('p', escapeHtml(line)) : '<br>'))
    .join('\n')}\n</codeblock>`;

interface Item {
  /** A `block` stands between two items and brings its own HTML. */
  kind: 'ul' | 'ol' | 'task' | 'block';
  checked: boolean;
  body: string;
}

/** What an item of the view cannot hold, and would be read as one line of text. */
const lifted = new Set(['code', 'table', 'blockquote']);

/**
 * The items of a list and of the lists in it, one after another: one level.
 * `lift` draws a block of an item, which goes after it, out of the list.
 */
function items(
  list: Tokens.List,
  images: Images,
  lift: (token: Token, images: Images) => string[],
  found: Item[] = [],
): Item[] {
  for (const item of list.items) {
    const kind = item.task ? 'task' : list.ordered ? 'ol' : 'ul';
    let own: Segment[] = [];
    let begun = false;
    const lists: Tokens.List[] = [];
    // What was read before a block is the item; what comes after it, a line.
    const close = () => {
      const body = lineHtml(own, images);
      if (!begun) found.push({ kind, checked: Boolean(item.checked), body });
      else if (body) found.push({ kind: 'block', checked: false, body: tagged('p', body) });
      begun = true;
      own = [];
    };
    for (const token of item.tokens) {
      if (token.type === 'list') lists.push(token as Tokens.List);
      else if (lifted.has(token.type)) {
        if (own.length) close();
        begun = true;
        const body = lift(token, images).join('\n');
        found.push({ kind: 'block', checked: false, body });
      } else if (token.type !== 'space' && token.type !== 'checkbox') {
        if (own.length) own.push({ text: ' ', marks: plain });
        const parts = (token as Tokens.Text).tokens;
        own.push(...inline(parts ?? [token], images).map((s) => (s === breaks ? space : s)));
      }
    }
    if (own.length || !begun) close();
    for (const nested of lists) items(nested, images, lift, found);
  }
  return found;
}
const space: Segment = { text: ' ', marks: plain };

function listHtml(list: Tokens.List, images: Images) {
  const found = items(list, images, block);
  const result: string[] = [];
  for (let start = 0; start < found.length;) {
    const { kind, body } = found[start]!;
    if (kind === 'block') {
      result.push(body);
      start++;
      continue;
    }
    let end = start;
    while (found[end]?.kind === kind) end++;
    const tag = kind === 'ol' ? 'ol' : 'ul';
    const rows = found
      .slice(start, end)
      .map((item) => `<li${item.checked ? ' checked' : ''}>${item.body}</li>`);
    const data = kind === 'task' ? ' data-type="checkbox"' : '';
    result.push(`<${tag}${data}>\n${rows.join('\n')}\n</${tag}>`);
    start = end;
  }
  return result;
}

/** A quote holds paragraphs: what else is in it is read as lines of text. */
function quoted(tokens: readonly Token[], images: Images): string[] {
  return tokens.flatMap((token) => {
    if (token.type === 'space' || token.type === 'def') return [];
    if (token.type === 'blockquote') return quoted((token as Tokens.Blockquote).tokens, images);
    if (token.type === 'list') {
      return items(token as Tokens.List, images, (inner) => quoted([inner], images)).map((item) =>
        item.kind === 'block' ? item.body : tagged('p', item.body),
      );
    }
    if (token.type === 'code') {
      return (token as Tokens.Code).text
        .split('\n')
        .map((line) => tagged('p', `<code>${escapeHtml(line)}</code>`));
    }
    const parts = (token as Tokens.Paragraph).tokens;
    return paragraphs(inline(parts ?? [token], images), images);
  });
}

function block(token: Token, images: Images): string[] {
  switch (token.type) {
    case 'space':
    case 'def':
      return [];
    case 'heading': {
      const { depth, tokens } = token as Tokens.Heading;
      return lines(inline(tokens, images)).map((line) =>
        tagged(`h${depth}`, lineHtml(line, images)),
      );
    }
    case 'list':
      return listHtml(token as Tokens.List, images);
    case 'blockquote': {
      const inner = quoted((token as Tokens.Blockquote).tokens, images);
      return [`<blockquote>\n${inner.join('\n') || '<br>'}\n</blockquote>`];
    }
    case 'code':
      return [codeBlock((token as Tokens.Code).text)];
    // Kept as it was written: the view has no rule and no table.
    case 'hr':
      return [tagged('p', escapeHtml(token.raw.trim()))];
    case 'table':
    case 'html':
      return [codeBlock(token.raw.trim())];
    default: {
      const parts = (token as Tokens.Paragraph).tokens;
      return paragraphs(inline(parts ?? [token], images), images);
    }
  }
}

/** The document as the view reads it. Alt texts of images are put in `images`. */
export function markdownToHtml(markdown: string, images: Images = new Map()): string {
  const body = parse(markdown).flatMap((token) => block(token, images));
  return `<html>\n${body.join('\n') || '<p></p>'}\n</html>`;
}

// --- HTML to Markdown -------------------------------------------------------

interface Element {
  tag: string;
  attributes: Record<string, string>;
  children: Node[];
}
type Node = Element | string;

const voids = new Set(['br', 'img', 'hr']);
const pieces =
  /<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*)\s*(\/?)>|([^<]+|<)/g;
const attribute = /([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g;

function tree(html: string): Element {
  const root: Element = { tag: 'root', attributes: {}, children: [] };
  const open = [root];
  for (const [, closing, name, rest, selfClosing, text] of html.matchAll(pieces)) {
    const top = open.at(-1)!;
    if (text !== undefined) {
      top.children.push(decodeEntities(text));
      continue;
    }
    const tag = name!.toLowerCase();
    if (closing) {
      let at = open.length - 1;
      while (at > 0 && open[at]!.tag !== tag) at--;
      if (at > 0) open.length = at;
      continue;
    }
    const attributes: Record<string, string> = {};
    for (const [, key, double, single] of rest!.matchAll(attribute)) {
      attributes[key!] = decodeEntities(double ?? single ?? '');
    }
    const element: Element = { tag, attributes, children: [] };
    top.children.push(element);
    if (!selfClosing && !voids.has(tag)) open.push(element);
  }
  return root;
}

const marksOf: Record<string, Mark> = {
  b: 'b',
  strong: 'b',
  i: 'i',
  em: 'i',
  s: 's',
  del: 's',
  u: 'u',
  code: 'code',
};

function segments(
  nodes: readonly Node[],
  images: Images,
  marks: ReadonlySet<Mark> = plain,
  link?: string,
): Segment[] {
  return nodes.flatMap((node): Segment[] => {
    if (typeof node === 'string') return [{ text: node.replace(/\n/g, ''), marks, link }];
    const { tag, attributes, children } = node;
    const mark = marksOf[tag];
    if (mark) return segments(children, images, new Set([...marks, mark]), link);
    if (tag === 'a') return segments(children, images, marks, attributes.href);
    if (tag === 'br') return [breaks];
    if (tag === 'img') {
      const url = attributes.src ?? '';
      const width = Number(attributes.width) || undefined;
      const height = Number(attributes.height) || undefined;
      // The stand-in size says nothing: the image is still to be measured.
      const real = width !== unknownImage.width || height !== unknownImage.height;
      if (width && height && real) images.set(url, { ...images.get(url), width, height });
      return [{ text: '', marks, image: url, link }];
    }
    if (tag === 'mention') {
      const text = segments(children, images)
        .map((segment) => segment.text)
        .join('');
      return [{ text, marks, mention: { id: attributes.id ?? '' }, link }];
    }
    return segments(children, images, marks, link);
  });
}

const word = /[\p{L}\p{N}]/u;

/** Keeps what was typed from being read as Markdown. */
function escapeText(text: string) {
  return text
    .replace(/[\\`*[\]~]/g, '\\$&')
    .replace(/_/g, (mark, at: number, all: string) =>
      word.test(all[at - 1] ?? '') && word.test(all[at + 1] ?? '') ? mark : `\\${mark}`,
    )
    .replace(/<(?=[A-Za-z/!?])/g, '\\<')
    .replace(/&(?=#?\w+;)/g, '\\&');
}

/** A line must not start like a heading, a quote or a list. */
function escapeStart(line: string) {
  if (/^-{3,}$/.test(line)) return line;
  return line
    .replace(/^(\s*)(#{1,6}(?=\s|$)|>|[-+](?=\s|$)|-(?=--))/, '$1\\$2')
    .replace(/^(\s*\d{1,9})([.)])(?=\s|$)/, '$1\\$2');
}

const openers: Record<Exclude<Mark, 'code'>, [string, string]> = {
  b: ['**', '**'],
  i: ['*', '*'],
  s: ['~~', '~~'],
  u: ['<u>', '</u>'],
};

function code(text: string) {
  const ticks = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const fence = '`'.repeat(ticks + 1);
  const pad = text.startsWith('`') || text.endsWith('`') ? ' ' : '';
  return `${fence}${pad}${text}${pad}${fence}`;
}

/** Whether a link needs no brackets: its text already reads as its address. */
const bare = (text: string, url: string) =>
  (/^https?:\/\/\S+$/.test(text) && text === url) ||
  (text.startsWith('www.') && (url === `http://${text}` || url === `https://${text}`)) ||
  (url === `mailto:${text}` && text.includes('@'));

const isLink = ({ key }: { key: string }) => key.startsWith('a ');

function emit(line: readonly Segment[], images: Images): string {
  let out = '';
  // Spaces wait here: a mark may not end or start next to one.
  let pending = '';
  const open: { key: string; close: string }[] = [];
  const close = (keep: number) => {
    while (open.length > keep) out += open.pop()!.close;
  };
  const skip = new Set<Segment>();

  line.forEach((segment, at) => {
    if (skip.has(segment)) return;
    const { marks, link, mention, image } = segment;
    let { text } = segment;
    let target = link;

    // A link whose text is its address is written as the address alone.
    if (link !== undefined && line[at - 1]?.link !== link) {
      const rest = line.slice(at);
      const end = rest.findIndex((other) => other.link !== link);
      const run = end === -1 ? rest : rest.slice(0, end);
      const said = run.map((other) => other.text).join('');
      const next = line[at + run.length];
      // Joined to a word on either side it would not be read as an address.
      const apart =
        /(?:^|[\s(])$/.test(out + pending) &&
        (!next || (next.image === undefined && /^[.,;:!?)]*(?:\s|$)/.test(next.text)));
      if (apart && run.every((other) => !other.marks.size && !other.image) && bare(said, link)) {
        run.forEach((other) => skip.add(other));
        close(0);
        out += pending + said;
        pending = '';
        return;
      }
    }

    let body: string;
    if (image !== undefined) {
      body = `![${escapeText(images.get(image)?.alt ?? '')}](${escapeUrl(image)})`;
    } else if (mention) {
      body = mentionMarkdown({ id: mention.id, label: text.replace(/^@/, '') });
      target = undefined;
    } else {
      const lead = /^\s*/.exec(text)![0];
      const core = text.slice(lead.length).trimEnd();
      if (!core) {
        pending += text;
        return;
      }
      const trail = text.slice(lead.length + core.length);
      pending += lead;
      text = trail;
      body = marks.has('code') ? code(core) : escapeText(core);
    }

    const wanted: { key: string; open: string; close: string }[] = [];
    if (target !== undefined) {
      wanted.push({ key: `a ${target}`, open: '[', close: `](${escapeUrl(target)})` });
    }
    for (const mark of ['b', 'i', 's', 'u'] as const) {
      if (marks.has(mark))
        wanted.push({ key: mark, open: openers[mark][0], close: openers[mark][1] });
    }
    // Keeps what is open and still wanted, up to the first that is not.
    let kept = 0;
    while (kept < open.length && wanted.some((mark) => mark.key === open[kept]!.key)) kept++;
    close(kept);
    out += pending;
    pending = '';
    // Right before a link, a `!` would make an image of it.
    if (out.endsWith('!') && (mention || (target !== undefined && !open.some(isLink)))) {
      out = `${out.slice(0, -1)}\\!`;
    }
    for (const mark of wanted) {
      if (open.some((other) => other.key === mark.key)) continue;
      out += mark.open;
      open.push(mark);
    }
    out += body;
    if (!mention && image === undefined) pending = text;
  });
  close(0);
  return (out + pending).trim();
}

const elements = (nodes: readonly Node[]) =>
  nodes.filter((node): node is Element => typeof node !== 'string');

/** The lines of a block of code, as they were typed. */
const codeLines = (block: Element) =>
  elements(block.children).flatMap((line) =>
    line.tag === 'br'
      ? ['']
      : [
          segments(line.children, new Map())
            .map((segment) => segment.text)
            .join(''),
        ],
  );

function markdownOf(element: Element, images: Images): string {
  const { tag, children } = element;
  const text = (nodes: readonly Node[]) =>
    lines(segments(nodes, images))
      .map((line) => escapeStart(emit(line, images)))
      .filter(Boolean)
      .join('\n\n');

  if (tag === 'br') return '';
  if (/^h[1-6]$/.test(tag)) {
    const body = text(children).replace(/\n\n/g, ' ');
    return body ? `${'#'.repeat(Number(tag[1]))} ${body}` : '';
  }
  if (tag === 'ul' || tag === 'ol') {
    const task = element.attributes['data-type'] === 'checkbox';
    return elements(children)
      .map((item, at) => {
        const box = task ? ('checked' in item.attributes ? '[x] ' : '[ ] ') : '';
        const mark = tag === 'ol' ? `${at + 1}. ` : '- ';
        return `${mark}${box}${text(item.children).replace(/\n\n/g, ' ')}`.trimEnd();
      })
      .join('\n');
  }
  if (tag === 'blockquote') {
    const inner = elements(children)
      .map((child) => text(child.tag === 'br' ? [] : child.children))
      .filter(Boolean);
    return inner.map((line) => line.replace(/^/gm, '> ')).join('\n>\n');
  }
  if (tag === 'codeblock') {
    const body = codeLines(element).join('\n');
    const ticks = Math.max(2, ...(body.match(/^`{3,}/gm) ?? []).map((run) => run.length));
    const fence = '`'.repeat(ticks + 1);
    return `${fence}\n${body}\n${fence}`;
  }
  return text(children);
}

/** What the view holds, as Markdown. Alt texts of images come from `images`. */
export function htmlToMarkdown(html: string, images: Images = new Map()): string {
  const root = tree(html);
  const body = elements(root.children).find((element) => element.tag === 'html') ?? root;
  return elements(body.children)
    .map((element) => markdownOf(element, images))
    .filter(Boolean)
    .join('\n\n');
}

/** The text of a document without any of its Markdown, a line to a block. */
export function plainText(markdown: string): string {
  return markdownToHtml(markdown, new Map())
    .replace(/<br>|<\/(p|h\d|li)>/g, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}
