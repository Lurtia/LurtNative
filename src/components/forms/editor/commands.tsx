// The built-in commands of the `/` menu, and their icons for the toolbars.

import AtSign from 'lucide-react-native/icons/at-sign';
import Bold from 'lucide-react-native/icons/letter-b';
import Code from 'lucide-react-native/icons/code';
import Heading1 from 'lucide-react-native/icons/heading-1';
import Heading2 from 'lucide-react-native/icons/heading-2';
import Heading3 from 'lucide-react-native/icons/heading-3';
import Italic from 'lucide-react-native/icons/italic';
import Link from 'lucide-react-native/icons/link';
import List from 'lucide-react-native/icons/list';
import ListChecks from 'lucide-react-native/icons/list-checks';
import ListOrdered from 'lucide-react-native/icons/list-ordered';
import Minus from 'lucide-react-native/icons/minus';
import Paperclip from 'lucide-react-native/icons/paperclip';
import SquareCode from 'lucide-react-native/icons/square-code';
import Strikethrough from 'lucide-react-native/icons/strikethrough';
import Table from 'lucide-react-native/icons/table';
import TextQuote from 'lucide-react-native/icons/text-quote';
import type { ReactNode } from 'react';

import type { EditorLabels } from './labels';
import type { EditorCommand } from './types';

/** A block a command or a button makes. */
export type BlockFormat =
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'bullet'
  | 'numbered'
  | 'task'
  | 'quote'
  | 'codeBlock'
  | 'divider'
  | 'table';

export type InlineFormat = 'bold' | 'italic' | 'strikethrough' | 'code';

export const icons: Record<BlockFormat | InlineFormat | 'link' | 'mention' | 'attach', ReactNode> =
  {
    heading1: <Heading1 key="heading1" />,
    heading2: <Heading2 key="heading2" />,
    heading3: <Heading3 key="heading3" />,
    bullet: <List key="bullet" />,
    numbered: <ListOrdered key="numbered" />,
    task: <ListChecks key="task" />,
    quote: <TextQuote key="quote" />,
    codeBlock: <SquareCode key="codeBlock" />,
    divider: <Minus key="divider" />,
    table: <Table key="table" />,
    bold: <Bold key="bold" />,
    italic: <Italic key="italic" />,
    strikethrough: <Strikethrough key="strikethrough" />,
    code: <Code key="code" />,
    link: <Link key="link" />,
    mention: <AtSign key="mention" />,
    attach: <Paperclip key="attach" />,
  };

/** A command of the menu; a built-in one says what it does with `format`. */
export interface MenuCommand extends EditorCommand {
  format?: BlockFormat | 'mention' | 'attach';
}

const blocks: readonly [BlockFormat, keywords: string, hint: string][] = [
  ['heading1', 'h1 title', '#'],
  ['heading2', 'h2 subtitle', '##'],
  ['heading3', 'h3', '###'],
  ['bullet', 'unordered ul', '-'],
  ['numbered', 'ordered ol', '1.'],
  ['task', 'checklist todo checkbox', '[ ]'],
  ['quote', 'blockquote', '>'],
  ['codeBlock', 'snippet fence pre', '```'],
  ['divider', 'horizontal rule line separator', '---'],
  ['table', 'grid', '| |'],
];

/** The commands in the order the menu lists them, then those of the caller. */
export function menuCommands(
  labels: EditorLabels,
  extra: readonly EditorCommand[],
  { mention, attach }: { mention: boolean; attach: boolean },
): MenuCommand[] {
  const own: MenuCommand[] = blocks.map(([format, keywords, hint]) => ({
    id: format,
    label: labels[format],
    keywords,
    hint,
    icon: icons[format],
    format,
  }));
  if (mention) {
    own.push({
      id: 'mention',
      label: labels.mention,
      keywords: 'at user',
      hint: '@',
      icon: icons.mention,
      format: 'mention',
    });
  }
  if (attach) {
    own.push({
      id: 'attach',
      label: labels.attach,
      keywords: 'image upload picture screenshot file',
      icon: icons.attach,
      format: 'attach',
    });
  }
  const replaced = new Set(extra.map((command) => command.id));
  return [...own.filter((command) => !replaced.has(command.id)), ...extra];
}
