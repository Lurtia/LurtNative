import SmilePlus from 'lucide-react-native/icons/face-slightly-smiling-plus';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, Text as RNText, View } from 'react-native';

import { AnimatedPressable, AnimatedText, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, stateTransition } from '../../../lib/motion';
import { useControllableState } from '../../../lib/use-controllable-state';
import { durations } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { usePressState } from '../../forms/button/use-press-state';
import { Sheet, SheetContent } from '../../overlays/sheet';
import { TagGroup, type TagGroupProps } from '../tag/tag-group';

/** Everyone's reaction with one emoji. */
export interface Reaction {
  emoji: string;
  /** How many have reacted with it, the current user included. */
  count: number;
  /** Whether the current user is one of them. */
  reacted?: boolean;
  /** Their names, said to a screen reader. */
  users?: readonly string[] | undefined;
}

/** What the current user did. */
export interface ReactionChange {
  emoji: string;
  action: 'add' | 'remove';
}

/** An emoji to pick, and the name a screen reader says for it. */
export interface ReactionEmoji {
  emoji: string;
  name: string;
}

/** What `Reactions` says. Each one given replaces the English one. */
export interface ReactionsLabels {
  /** Names the row. */
  group: string;
  /** Names the button that adds one, and titles the sheet. */
  add: string;
  /** Who reacted, from their names. */
  names: (users: readonly string[]) => string;
  /** Names the button of one emoji; `names` is empty where no names are known. */
  reaction: (emoji: string, count: number, names: string) => string;
}

const english: ReactionsLabels = {
  group: 'Reactions',
  add: 'Add reaction',
  names: (users) =>
    users.length > 1 ? `${users.slice(0, -1).join(', ')} and ${users.at(-1)}` : (users[0] ?? ''),
  reaction: (emoji, count, names) => (names ? `${emoji} ${count}: ${names}` : `${emoji} ${count}`),
};

const offered: readonly ReactionEmoji[] = [
  ['👍', 'thumbs up'],
  ['👎', 'thumbs down'],
  ['❤️', 'heart'],
  ['🎉', 'party'],
  ['😂', 'tears of joy'],
  ['😊', 'smile'],
  ['😮', 'surprised'],
  ['😢', 'sad'],
  ['🤔', 'thinking'],
  ['😍', 'heart eyes'],
  ['😎', 'cool'],
  ['😅', 'relieved'],
  ['🙏', 'thank you'],
  ['👏', 'clapping'],
  ['🙌', 'hooray'],
  ['💪', 'strong'],
  ['👀', 'eyes'],
  ['🔥', 'fire'],
  ['✅', 'done'],
  ['🚀', 'rocket'],
  ['💯', 'a hundred'],
  ['💡', 'idea'],
  ['⭐', 'star'],
  ['🤝', 'agreed'],
].map(([emoji, name]) => ({ emoji: emoji!, name: name! }));

export interface ReactionsProps extends Omit<TagGroupProps, 'children' | 'role'> {
  /** The reactions, one per emoji, in the order they are shown. */
  value?: readonly Reaction[];
  /** The reactions to start with, uncontrolled. @default [] */
  defaultValue?: readonly Reaction[];
  /**
   * Called when the current user adds or takes back a reaction, with every
   * reaction as it is then and what was done.
   */
  onValueChange?: (value: Reaction[], change: ReactionChange) => void;
  /** Shows the reactions, without a way to change them. @default false */
  readOnly?: boolean;
  /** @default false */
  disabled?: boolean;
  /**
   * The current user's name, as it is among `users`: added to them and taken out
   * as the user reacts.
   * @default 'You'
   */
  currentUser?: string;
  /** The emoji the sheet offers, in place of its own. */
  emojis?: readonly ReactionEmoji[];
  /** A picker of your own, such as a full emoji picker, in place of the grid. */
  renderPicker?: (select: (emoji: string) => void) => ReactNode;
  /** Replaces what the row says, such as in another language. */
  labels?: Partial<ReactionsLabels>;
}

/** The row after the current user has added or taken back one emoji. */
function toggled(
  reactions: readonly Reaction[],
  { emoji, action }: ReactionChange,
  user: string,
): Reaction[] {
  const add = action === 'add';
  if (!reactions.some((reaction) => reaction.emoji === emoji)) {
    return [...reactions, { emoji, count: 1, reacted: true, users: [user] }];
  }
  return reactions.flatMap((reaction) => {
    if (reaction.emoji !== emoji) return [reaction];
    const count = reaction.count + (add ? 1 : -1);
    if (count < 1) return [];
    const others = reaction.users?.filter((name) => name !== user);
    return [
      { ...reaction, count, reacted: add, users: others && (add ? [...others, user] : others) },
    ];
  });
}

const swap = fade('quick', 'fast');
// The new count waits for the old one to leave.
const turn = fade('quick', 'fast').entering.delay(durations.instant);

const pill = 'min-h-6.5 flex-row items-center rounded-control';
// What is pressed is taller than the pill, 44px: a `hitSlop` does not reach past
// the box around a button. The row takes the room back outside.
const target = 'py-[9px]';

function Pill({
  emoji,
  count,
  reacted,
  disabled,
  readOnly,
  label,
  onPress,
}: {
  emoji: string;
  count: number;
  reacted: boolean;
  disabled: boolean;
  readOnly: boolean;
  label: string;
  onPress: () => void;
}) {
  const press = usePressState();
  const active = !disabled && !readOnly && (press.pressed || press.hovered);
  const box = cn(
    pill,
    'gap-1 ps-2 pe-2.5',
    disabled
      ? 'bg-disabled-bg'
      : reacted
        ? active
          ? 'bg-accent-soft-pressed'
          : 'bg-accent-soft'
        : active
          ? 'bg-row-hover'
          : 'bg-row',
  );
  const content = (
    <>
      <RNText className="text-[13px]" style={{ includeFontPadding: false }}>
        {emoji}
      </RNText>
      <AnimatedText
        key={count}
        entering={turn}
        exiting={swap.exiting}
        className={cn(
          'text-label-xs font-semibold',
          disabled ? 'text-disabled-text' : reacted ? 'text-accent' : 'text-text-muted',
        )}
        style={{ includeFontPadding: false, fontVariant: ['tabular-nums'] }}
      >
        {count}
      </AnimatedText>
    </>
  );

  if (readOnly) {
    return (
      <View accessible aria-label={label} className={box}>
        {content}
      </View>
    );
  }
  return (
    <AnimatedPressable
      accessibilityRole="button"
      aria-label={label}
      accessibilityState={{ selected: reacted, disabled }}
      aria-selected={reacted}
      disabled={disabled}
      onPress={onPress}
      {...press.handlers}
      className={target}
    >
      <AnimatedView className={box} style={stateTransition(['backgroundColor'], press.pressed)}>
        {content}
      </AnimatedView>
    </AnimatedPressable>
  );
}

/**
 * A row of emoji reactions with their counts. Pressing one adds the current
 * user's own or takes it back; the last button picks another emoji from a sheet.
 */
export function Reactions({
  value: valueProp,
  defaultValue = [],
  onValueChange,
  readOnly = false,
  disabled = false,
  currentUser = 'You',
  emojis = offered,
  renderPicker,
  labels,
  className,
  ...props
}: ReactionsProps) {
  const text = { ...english, ...labels };
  const [reactions, setReactions] = useControllableState<readonly Reaction[]>(
    valueProp,
    defaultValue,
  );
  const [open, setOpen] = useState(false);
  const muted = useColor(disabled ? 'disabled-text' : 'text-muted');
  const add = usePressState();
  // For a pill on its way out, whose handlers are of an earlier render.
  const latest = useRef(reactions);
  useLayoutEffect(() => {
    latest.current = reactions;
  });

  const commit = (next: Reaction[], what: ReactionChange) => {
    setReactions(next);
    onValueChange?.(next, what);
  };

  const press = (emoji: string) => {
    const reaction = latest.current.find((each) => each.emoji === emoji);
    if (!reaction || readOnly || disabled) return;
    const what: ReactionChange = { emoji, action: reaction.reacted ? 'remove' : 'add' };
    const next = toggled(latest.current, what, currentUser);
    latest.current = next;
    commit(next, what);
  };

  const pick = (emoji: string) => {
    setOpen(false);
    // Picking what one has already reacted with takes nothing back.
    if (reactions.find((each) => each.emoji === emoji)?.reacted) return;
    const what: ReactionChange = { emoji, action: 'add' };
    commit(toggled(reactions, what, currentUser), what);
  };

  return (
    <>
      <View pointerEvents="box-none" className={readOnly ? undefined : '-my-[9px]'}>
        <TagGroup
          aria-label={text.group}
          {...props}
          pointerEvents="box-none"
          role="group"
          className={cn('gap-1', !readOnly && 'gap-y-0', className)}
        >
          {reactions.map(({ emoji, count, reacted = false, users }) => (
            <Pill
              key={emoji}
              emoji={emoji}
              count={count}
              reacted={reacted}
              disabled={disabled}
              readOnly={readOnly}
              label={text.reaction(emoji, count, users?.length ? text.names(users) : '')}
              onPress={() => press(emoji)}
            />
          ))}
          {readOnly ? null : (
            <AnimatedPressable
              key="add"
              accessibilityRole="button"
              aria-label={text.add}
              accessibilityState={{ disabled, expanded: open }}
              aria-expanded={open}
              disabled={disabled}
              onPress={() => setOpen(true)}
              {...add.handlers}
              className={cn(target, 'px-[5px]')}
            >
              <AnimatedView
                className={cn(
                  pill,
                  'w-8.5 justify-center',
                  disabled
                    ? 'bg-disabled-bg'
                    : add.pressed || add.hovered || open
                      ? 'bg-row-hover'
                      : 'bg-row',
                )}
                style={stateTransition(['backgroundColor'], add.pressed)}
              >
                <SmilePlus size={16} color={muted} />
              </AnimatedView>
            </AnimatedPressable>
          )}
        </TagGroup>
      </View>
      {readOnly ? null : (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent title={text.add}>
            {renderPicker ? (
              renderPicker(pick)
            ) : (
              <View className="flex-row flex-wrap pb-2">
                {emojis.map(({ emoji, name }) => (
                  <Pressable
                    key={emoji}
                    accessibilityRole="button"
                    aria-label={name}
                    onPress={() => pick(emoji)}
                    // Just under a sixth: six whole sixths can round to more than the row.
                    className="min-h-12 w-[16.6%] items-center justify-center rounded-control active:bg-row"
                  >
                    <RNText className="text-[26px]">{emoji}</RNText>
                  </Pressable>
                ))}
              </View>
            )}
          </SheetContent>
        </Sheet>
      )}
    </>
  );
}
