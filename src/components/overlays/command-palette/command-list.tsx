import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Search from 'lucide-react-native/icons/search';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { fade, layout, stateTransition } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import { matchRanges, type CommandPaletteMatch } from './match-ranges';

/** One row of the palette. */
export interface CommandPaletteCommand {
  /** Unique among all the commands, those of other groups included. */
  value: string;
  /** The text of the row, which the search looks through. */
  label: string;
  /** A 16px icon before the label. */
  icon?: ReactNode;
  /** A key hint at the end. It only shows the shortcut: listen for the keys yourself. */
  shortcut?: ReactNode;
  /** More words the search finds the command by. */
  keywords?: readonly string[];
  /** A second line under the label. The search does not look through it. */
  description?: string;
  /**
   * Why the command cannot be run now, such as `Needs a connection`. The row
   * looks disabled and the reason shows in the place of the description. Wins
   * over `disabled`.
   */
  unavailable?: string;
  /** Shown, but not to be run. @default false */
  disabled?: boolean;
  /**
   * The `value` of the step, among `steps`, that running the command goes to.
   * The palette then stays open.
   */
  step?: string;
  /**
   * The parts of the label to mark, in order, such as those a search on a server
   * matched. By default, where the typed text is found.
   */
  labelMatches?: readonly CommandPaletteMatch[];
  /** The same for `description`. */
  descriptionMatches?: readonly CommandPaletteMatch[];
  /** Runs the command. */
  onSelect?: () => void;
  /** Whether running it closes the palette. @default true */
  closeOnSelect?: boolean;
}

/** Commands under a heading. */
export interface CommandPaletteGroup {
  /** The heading above these commands. */
  label: string;
  /** A group without any is left out. */
  commands: readonly CommandPaletteCommand[];
}

/** Single commands, groups of them, or both. */
export type CommandPaletteCommands = ReadonlyArray<CommandPaletteCommand | CommandPaletteGroup>;

export interface CommandSection {
  label: string | undefined;
  commands: CommandPaletteCommand[];
}

/** Single commands that follow each other share a section without a heading. */
export function toCommandSections(commands: CommandPaletteCommands): CommandSection[] {
  const sections: CommandSection[] = [];
  for (const entry of commands) {
    if ('commands' in entry) {
      sections.push({ label: entry.label, commands: [...entry.commands] });
      continue;
    }
    const last = sections.at(-1);
    if (last && last.label === undefined) last.commands.push(entry);
    else sections.push({ label: undefined, commands: [entry] });
  }
  return sections;
}

const rowMotion = fade('quick', 'fast');
const rowLayout = layout('quick');
// Past this many rows the list just changes: nobody sees them move, and animating
// hundreds of them stalls the screen.
const inSight = 60;

/** `text` with the matched parts marked. Ranges are in order and do not overlap. */
export function Highlighted({
  text,
  ranges,
}: {
  text: string;
  ranges: readonly CommandPaletteMatch[];
}) {
  const parts: ReactNode[] = [];
  let at = 0;
  for (const [start, end] of ranges) {
    const from = Math.max(start, at);
    const to = Math.min(end, text.length);
    // Ranges from a server may be stale, or cross each other.
    if (from >= to) continue;
    if (from > at) parts.push(text.slice(at, from));
    parts.push(
      <Text key={from} size="md" className="bg-accent-soft">
        {text.slice(from, to)}
      </Text>,
    );
    at = to;
  }
  if (parts.length === 0) return text;
  parts.push(text.slice(at));
  return parts;
}

function Command({
  command,
  query,
  highlight,
  animated,
  appear,
  onRun,
}: {
  command: CommandPaletteCommand;
  query: string;
  highlight: boolean;
  animated: boolean;
  appear: boolean;
  onRun: (command: CommandPaletteCommand) => void;
}) {
  const [pressed, setPressed] = useState(false);
  const { icon, shortcut, label, description, unavailable, step, disabled = false } = command;
  const blocked = Boolean(unavailable);
  const off = blocked || disabled;
  const text = useColor(off ? 'disabled-text' : 'text');
  const muted = useColor(off ? 'disabled-text' : 'text-muted');
  const detail = unavailable || description;
  const marked = (of: string, ranges: readonly CommandPaletteMatch[] | undefined) =>
    highlight ? <Highlighted text={of} ranges={ranges ?? matchRanges(of, query)} /> : of;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={detail}
      accessibilityState={{ disabled: off }}
      aria-disabled={off}
      // One with a reason is still reached, to hear it.
      // Left unset, or Pressable would write it over the state above.
      disabled={disabled && !blocked ? true : undefined}
      onPress={() => {
        if (!off) onRun(command);
      }}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      entering={appear ? rowMotion.entering : undefined}
      exiting={animated ? rowMotion.exiting : undefined}
      layout={animated ? rowLayout : undefined}
      className={cn(
        'min-h-11 flex-row items-center gap-2.5 rounded-lg px-3.5 py-2 web:outline-none',
        pressed && !off ? 'bg-surface-hover' : 'bg-surface-hover/0',
      )}
      style={stateTransition(['backgroundColor'], pressed)}
    >
      {present(icon) ? (
        <View
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          className="size-4 items-center justify-center"
        >
          {renderIcon(icon, { size: 16, color: text })}
        </View>
      ) : null}
      <View className="min-w-0 flex-1">
        <Text size="md" tone={off ? 'disabled' : 'default'}>
          {marked(label, command.labelMatches)}
        </Text>
        {detail ? (
          <Text size="xs" tone="muted">
            {unavailable ? unavailable : marked(detail, command.descriptionMatches)}
          </Text>
        ) : null}
      </View>
      {present(shortcut) ? (
        typeof shortcut === 'string' ? (
          <Text size="xs" tone={off ? 'disabled' : 'muted'}>
            {shortcut}
          </Text>
        ) : (
          shortcut
        )
      ) : null}
      {step !== undefined ? (
        // It leads on rather than does something.
        <ChevronRight size={16} color={muted} />
      ) : null}
    </AnimatedPressable>
  );
}

export interface CommandListProps {
  sections: CommandSection[];
  query: string;
  highlight: boolean;
  onRun: (command: CommandPaletteCommand) => void;
  /** Shown in place of the rows: the title of an empty search, or that it searches. */
  emptyTitle: string;
  emptyDescription: ReactNode;
  loadingMessage: ReactNode;
  loading: boolean;
}

/** The results of one step. */
export function CommandList({
  sections,
  query,
  highlight,
  onRun,
  emptyTitle,
  emptyDescription,
  loadingMessage,
  loading,
}: CommandListProps) {
  // The rows it opens with are just there; any added later fades in.
  const [opened, setOpened] = useState(false);
  const muted = useColor('text-muted');
  const count = sections.reduce((total, section) => total + section.commands.length, 0);
  const animated = count <= inSight;

  return (
    <View className="gap-1 px-3 pb-2" onLayout={() => setOpened(true)}>
      {count === 0 ? (
        <AnimatedView entering={rowMotion.entering} exiting={rowMotion.exiting}>
          {loading ? (
            <Text size="sm" tone="muted" className="p-8 text-center">
              {loadingMessage}
            </Text>
          ) : (
            <View className="items-center gap-2 p-8">
              <View className="size-12 items-center justify-center rounded-full bg-row" aria-hidden>
                <Search size={22} color={muted} />
              </View>
              <Text size="lg" weight="semibold" className="text-center">
                {emptyTitle}
              </Text>
              {query !== '' && present(emptyDescription) ? (
                <Text size="sm" tone="muted" className="text-center">
                  {emptyDescription}
                </Text>
              ) : null}
            </View>
          )}
        </AnimatedView>
      ) : null}
      {sections.map((section, index) => (
        <AnimatedView
          key={section.label === undefined ? `loose ${index}` : `group ${section.label}`}
          layout={animated ? rowLayout : undefined}
          className="gap-1"
        >
          {section.label === undefined ? null : (
            <Text
              size="xs"
              weight="semibold"
              tone="muted"
              accessibilityRole="header"
              className="px-3.5 pt-3 pb-1"
            >
              {section.label}
            </Text>
          )}
          {section.commands.map((command) => (
            <Command
              key={command.value}
              command={command}
              query={query}
              highlight={highlight}
              animated={animated}
              appear={animated && opened}
              onRun={onRun}
            />
          ))}
        </AnimatedView>
      ))}
    </View>
  );
}
