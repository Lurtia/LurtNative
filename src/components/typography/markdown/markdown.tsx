import type { Token, Tokens } from 'marked';
import {
  useMemo,
  useState,
  type ComponentType,
  type ReactElement,
  type ReactNode,
  type ComponentRef,
  type Ref,
} from 'react';
import {
  Platform,
  ScrollView,
  Text as NativeText,
  useWindowDimensions,
  View,
  type ViewProps,
} from 'react-native';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade } from '../../../lib/motion';
import { textStyles } from '../../../theme/tokens';
import { CodeBlock } from '../../data/code-block/code-block';
import { Checkbox } from '../../forms/checkbox/checkbox';
import { CheckboxBox } from '../../forms/checkbox/checkbox-box';
import { Heading, type HeadingLevel } from '../text/heading';
import { Text } from '../text/text';
import { decodeEntities } from './entities';
import { MarkdownImage } from './markdown-image';
import { MarkdownLink, type MarkdownLinkProps } from './markdown-link';
import { parse, plainText, setTask, tasksOf } from './parse';
import { safeUrl } from './safe-url';

/** The level a Markdown `#` becomes; deeper ones follow and stop at `6`. */
export type MarkdownHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** A mention in the text, written as `[@Name](mention:id)`. */
export interface MarkdownMention {
  id: string;
  /** The text of the link, such as `@Ada Lovelace`. */
  label: string;
}

/** What draws an element of the text in place of the library's own. */
export interface MarkdownComponents {
  /** A link that is not a mention. */
  a?: ComponentType<MarkdownLinkProps>;
  /** An image that `allowImage` lets through. */
  img?: ComponentType<{ src: string; alt: string; title?: string | undefined }>;
}

/** Besides these, takes every prop of a `View`. */
export interface MarkdownProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /**
   * The Markdown: CommonMark with tables, task lists, strikethrough and
   * autolinks. It may come from anybody: raw HTML shows as text, and only web,
   * mail, phone and relative addresses are kept. `components` are code of yours
   * and are trusted.
   */
  children: string;
  /** The level of a `#`, told to a screen reader on the web. @default 2 */
  headingLevel?: MarkdownHeadingLevel;
  /**
   * Which images are loaded; another one shows as a link. A remote image tells
   * its host who read the text.
   * @default every image
   */
  allowImage?: (src: string) => boolean;
  /**
   * What a mention shows, such as the person's current name. It sits in a line of
   * text, so it is best a `Text`.
   * @default the text of the link, highlighted
   */
  renderMention?: (mention: MarkdownMention) => ReactNode;
  /**
   * Makes the boxes of task lists tickable: called with the whole text, that
   * one box changed. Without it they are read-only.
   */
  onTaskToggle?: (markdown: string) => void;
  /** Numbers the lines of code blocks. @default false */
  codeLineNumbers?: boolean;
  /**
   * Called with the address of a pressed link, in place of opening it with
   * `Linking`. A relative address can only be followed this way.
   */
  onLinkPress?: (href: string) => void;
  /** Draws elements your way. */
  components?: MarkdownComponents;
  ref?: Ref<ComponentRef<typeof View>>;
}

const mentionScheme = 'mention:';
const headings: HeadingLevel[] = ['h3', 'h4', 'h5', 'h6', 'h6', 'h6'];
const arrive = fade('quick', 'fast');
const small = textStyles['body-md'].fontSize - 1;

interface Options extends Pick<
  MarkdownProps,
  'allowImage' | 'renderMention' | 'codeLineNumbers' | 'onLinkPress' | 'components'
> {
  headingLevel: MarkdownHeadingLevel;
  /** How much larger the reader has made text. */
  fontScale: number;
  /** The task items of the text, in their order. */
  tasks: Tokens.ListItem[];
  toggle: ((index: number, checked: boolean) => void) | undefined;
}

/** iOS has no italic of the fonts the app loads, so it takes the system's. */
const italic =
  Platform.OS === 'ios'
    ? ({ fontFamily: 'System', fontStyle: 'italic' } as const)
    : ({ fontStyle: 'italic' } as const);

function inline(tokens: readonly Token[], options: Options): ReactNode[] {
  return tokens.map((token, key) => {
    switch (token.type) {
      case 'text':
      case 'escape':
        return 'tokens' in token && token.tokens ? (
          <NativeText key={key}>{inline(token.tokens, options)}</NativeText>
        ) : (
          // A line that only wraps in the source is a space, as in a browser.
          decodeEntities(token.text as string).replace(/\n/g, ' ')
        );
      case 'br':
        return '\n';
      case 'strong':
        return (
          <NativeText key={key} className="font-sans-semibold">
            {inline((token as Tokens.Strong).tokens, options)}
          </NativeText>
        );
      case 'em':
        return (
          <NativeText key={key} style={italic}>
            {inline((token as Tokens.Em).tokens, options)}
          </NativeText>
        );
      case 'del':
        return (
          <NativeText key={key} style={{ textDecorationLine: 'line-through' }}>
            {inline((token as Tokens.Del).tokens, options)}
          </NativeText>
        );
      case 'codespan':
        return (
          <NativeText key={key} className="bg-row font-mono" style={{ fontSize: small }}>
            {(token as Tokens.Codespan).text}
          </NativeText>
        );
      case 'link':
        return link(token as Tokens.Link, key, options);
      case 'image': {
        // In the middle of other marks an image cannot be a block of its own.
        const { href, title, text } = token as Tokens.Image;
        const url = safeUrl(decodeEntities(href));
        return (
          <MarkdownLink
            key={key}
            href={url || undefined}
            title={title ?? undefined}
            onLinkPress={options.onLinkPress}
          >
            {text || url}
          </MarkdownLink>
        );
      }
      case 'checkbox':
        return null;
      default:
        // Raw HTML, and anything a later lexer adds, shows as it was typed.
        return token.raw;
    }
  });
}

function link(token: Tokens.Link, key: number, options: Options) {
  if (token.href.startsWith(mentionScheme)) {
    const mention = { id: token.href.slice(mentionScheme.length), label: plainText(token.tokens) };
    if (options.renderMention) {
      const own = options.renderMention(mention);
      return <NativeText key={key}>{own}</NativeText>;
    }
    return (
      <NativeText key={key} className="bg-accent-soft font-sans-medium text-accent">
        {mention.label}
      </NativeText>
    );
  }
  const href = safeUrl(decodeEntities(token.href));
  const Link = options.components?.a ?? MarkdownLink;
  return (
    <Link
      key={key}
      href={href || undefined}
      title={token.title ?? undefined}
      onLinkPress={options.onLinkPress}
    >
      {inline(token.tokens, options)}
    </Link>
  );
}

function Picture({ token, options }: { token: Tokens.Image; options: Options }) {
  const url = safeUrl(decodeEntities(token.href));
  // The address that failed: another one in the same place is tried.
  const [failed, setFailed] = useState<string>();
  const alt = decodeEntities(token.text);
  if (!url || failed === url || (options.allowImage && !options.allowImage(url))) {
    return (
      <Text size="md">
        <MarkdownLink href={url || undefined} onLinkPress={options.onLinkPress}>
          {alt || url}
        </MarkdownLink>
      </Text>
    );
  }
  const Own = options.components?.img;
  if (Own) return <Own src={url} alt={alt} title={token.title ?? undefined} />;
  return <MarkdownImage key={url} src={url} alt={alt} onError={() => setFailed(url)} />;
}

/** The image a token is, one in a link of its own included. */
function imageOf(token: Token): Tokens.Image | undefined {
  if (token.type === 'image') return token as Tokens.Image;
  if (token.type !== 'link') return undefined;
  const [only, more] = (token as Tokens.Link).tokens;
  return only?.type === 'image' && !more ? (only as Tokens.Image) : undefined;
}

/** A paragraph, its images on lines of their own. */
function paragraph(tokens: readonly Token[], key: number, muted: boolean, options: Options) {
  const parts: ReactElement[] = [];
  let run: Token[] = [];
  const flush = () => {
    if (run.length > 0 && plainText(run).trim() !== '') {
      parts.push(
        <Text key={parts.length} size="md" tone={muted ? 'muted' : 'default'}>
          {inline(run, options)}
        </Text>,
      );
    }
    run = [];
  };
  for (const token of tokens) {
    const image = imageOf(token);
    if (!image) {
      run.push(token);
      continue;
    }
    flush();
    parts.push(<Picture key={parts.length} token={image} options={options} />);
  }
  flush();
  return parts.length === 1 ? (
    <View key={key}>{parts}</View>
  ) : (
    <View key={key} className="gap-3">
      {parts}
    </View>
  );
}

function Task({ item, options }: { item: Tokens.ListItem; options: Options }) {
  const index = options.tasks.indexOf(item);
  // A tight item has its box beside its text, a loose one inside its paragraph.
  const own = item.tokens.find((token) => token.type !== 'checkbox' && token.type !== 'space');
  const name =
    plainText(own ? [own] : [])
      .trim()
      .slice(0, 200) || 'Task';
  const checked = Boolean(item.checked);
  const { toggle } = options;
  if (toggle) {
    return (
      <Checkbox
        aria-label={name}
        checked={checked}
        hitSlop={12}
        onCheckedChange={(next) => toggle(index, next)}
      />
    );
  }
  return (
    <View
      accessible
      accessibilityRole="checkbox"
      accessibilityLabel={name}
      accessibilityState={{ checked, disabled: true }}
      aria-checked={checked}
      aria-disabled
    >
      <CheckboxBox checked={checked} />
    </View>
  );
}

function list(token: Tokens.List, key: number, muted: boolean, options: Options) {
  const start = typeof token.start === 'number' ? token.start : 1;
  // Room for the longest number.
  const widest = String(start + token.items.length - 1).length;
  return (
    <View key={key} role="list" className={token.loose ? 'gap-3' : 'gap-1'}>
      {token.items.map((item, index) => (
        <View key={index} role="listitem" className="flex-row">
          <View
            className="min-h-5 flex-row items-center"
            style={{ width: token.ordered ? 12 + widest * 9 * options.fontScale : 24 }}
          >
            {item.task ? (
              <Task item={item} options={options} />
            ) : (
              <Text size="md" tone={muted ? 'muted' : 'default'}>
                {token.ordered ? `${start + index}.` : '•'}
              </Text>
            )}
          </View>
          <View className="min-w-0 flex-1 gap-1">
            {item.tokens.map((child, at) => block(child, at, muted, options))}
          </View>
        </View>
      ))}
    </View>
  );
}

const alignments = { left: 'left', center: 'center', right: 'right' } as const;

function table(token: Tokens.Table, key: number, muted: boolean, options: Options) {
  // There is no table layout: a column is as wide as its longest text suggests,
  // and takes its share of the room that is left.
  const widths = token.header.map((head, column) => {
    const longest = Math.max(
      ...[head, ...token.rows.map((row) => row[column]!)].map((c) => plainText(c.tokens).length),
    );
    return Math.min(240, Math.max(56, longest * 8 + 24));
  });
  const row = (cells: Tokens.TableCell[], at: number, header: boolean) => (
    <View key={at} role="row" className="flex-row border-b border-divider">
      {cells.map((cell, column) => (
        <View
          key={column}
          role={header ? 'columnheader' : 'cell'}
          className="px-3 py-2"
          style={{ flexBasis: widths[column], flexGrow: widths[column], flexShrink: 0 }}
        >
          <Text
            size={header ? 'sm' : 'md'}
            weight={header ? 'semibold' : 'regular'}
            tone={muted ? 'muted' : 'default'}
            style={{ textAlign: alignments[cell.align ?? 'left'] }}
          >
            {inline(cell.tokens, options)}
          </Text>
        </View>
      ))}
    </View>
  );
  return (
    <ScrollView
      key={key}
      horizontal
      nestedScrollEnabled
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <View role="table" className="grow">
        {row(token.header, 0, true)}
        {token.rows.map((cells, at) => row(cells, at + 1, false))}
      </View>
    </ScrollView>
  );
}

function block(token: Token, key: number, muted: boolean, options: Options): ReactElement | null {
  switch (token.type) {
    case 'space':
    case 'def':
    case 'checkbox':
      return null;
    case 'heading': {
      const { depth, tokens } = token as Tokens.Heading;
      const level = Math.min(6, options.headingLevel + depth - 1);
      return (
        <Heading
          key={key}
          level={headings[depth - 1]!}
          className={cn(key > 0 && 'mt-2', (muted || depth === 6) && 'text-text-muted')}
          {...{ 'aria-level': level }}
        >
          {inline(tokens, options)}
        </Heading>
      );
    }
    case 'code': {
      const { text, lang } = token as Tokens.Code;
      return (
        <CodeBlock
          key={key}
          code={text}
          language={lang?.split(/\s/)[0] || undefined}
          lineNumbers={options.codeLineNumbers ?? false}
          // In a card or a sheet the card of the code needs an edge of its own.
          className="border border-divider"
        />
      );
    }
    case 'blockquote':
      return (
        <View key={key} className="flex-row gap-3">
          <View className="w-1 rounded-full bg-divider" />
          <View className="min-w-0 flex-1 gap-3">
            {(token as Tokens.Blockquote).tokens.map((child, at) =>
              block(child, at, true, options),
            )}
          </View>
        </View>
      );
    case 'list':
      return list(token as Tokens.List, key, muted, options);
    case 'table':
      return table(token as Tokens.Table, key, muted, options);
    case 'hr':
      return <View key={key} className="h-px bg-divider" />;
    case 'html':
      return (
        <Text key={key} size="md" tone={muted ? 'muted' : 'default'}>
          {token.raw.trimEnd()}
        </Text>
      );
    default:
      return paragraph(
        'tokens' in token && token.tokens ? token.tokens : [token],
        key,
        muted,
        options,
      );
  }
}

/**
 * Markdown as native views. A line like `[@Ada](mention:ada)` is a mention, and
 * code blocks are `CodeBlock`s.
 */
export function Markdown({
  children,
  headingLevel = 2,
  allowImage,
  renderMention,
  onTaskToggle,
  codeLineNumbers = false,
  onLinkPress,
  components,
  className,
  ...props
}: MarkdownProps) {
  const tokens = useMemo(() => parse(children), [children]);
  const tasks = useMemo(() => tasksOf(tokens), [tokens]);
  // What the text opens with is just there; what is added to it fades in.
  const [first] = useState(children);
  const [changed, setChanged] = useState(false);
  const { fontScale } = useWindowDimensions();
  if (!changed && children !== first) setChanged(true);

  const options: Options = {
    headingLevel,
    fontScale,
    allowImage,
    renderMention,
    codeLineNumbers,
    onLinkPress,
    components,
    tasks,
    toggle: onTaskToggle
      ? (index, checked) => {
          const changed = setTask(children, index, checked);
          if (changed !== null) onTaskToggle(changed);
        }
      : undefined,
  };
  const shown = tokens.filter((token) => token.type !== 'space' && token.type !== 'def');

  return (
    <View {...props} className={cn('w-full min-w-0 gap-3', className)}>
      {shown.map((token, index) => (
        <AnimatedView
          key={`${token.type} ${index}`}
          entering={changed ? arrive.entering : undefined}
        >
          {block(token, index, false, options)}
        </AnimatedView>
      ))}
    </View>
  );
}
