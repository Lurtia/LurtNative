import Check from 'lucide-react-native/icons/check';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import {
  Children,
  isValidElement,
  useContext,
  useMemo,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import { View, type PressableProps, type ViewProps } from 'react-native';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { renderIcon } from '../../../lib/icon';
import { fade, stateTransition } from '../../../lib/motion';
import { plainText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { usePresenceList } from '../../../lib/use-presence-list';
import { durations } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { usePressState } from '../../forms/button/use-press-state';
import { Text } from '../../typography/text';
import { Avatar } from '../avatar';
import { ColorDot } from '../color-dot';
import { ListRowContext } from './list-context';

export interface ListProps extends ViewProps {
  className?: string;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** Sections of rows, one under another, as in the Settings of a phone. */
export function List({ className, ...props }: ListProps) {
  return <View {...props} className={cn('w-full gap-6', className)} />;
}

export interface ListSectionProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** A short heading over the card. */
  title?: ReactNode;
  /** A note under the card. */
  footer?: ReactNode;
  /** `ListItem`s, or other rows. Give each a `key`: they animate in and out. */
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** A group of rows on one card, with a line between them. */
export function ListSection({ className, title, footer, children, ...props }: ListSectionProps) {
  const rows = useMemo(() => Children.toArray(children).filter(isValidElement), [children]);
  const { entries, exited, entered } = usePresenceList(rows, (row) => row.key!);
  const firstKey = entries.find((entry) => entry.present)?.key;
  const heading = plainText(title);
  const note = plainText(footer);

  return (
    <View {...props} className={cn('w-full gap-2', className)}>
      {heading !== undefined ? (
        <Text accessibilityRole="header" size="sm" weight="semibold" tone="muted" className="px-4">
          {heading}
        </Text>
      ) : (
        title
      )}
      {/* The shadow is on the outside: the clip within would cut it off. */}
      <View className="rounded-xl bg-surface-raised shadow-soft-2">
        <View role="list" className="overflow-hidden rounded-xl">
          {entries.map((entry) => (
            <Collapse
              key={entry.key}
              open={entry.present}
              appear={entry.fresh}
              onOpened={() => entered(entry.key)}
              onClosed={() => exited(entry.key)}
            >
              <ListRowContext value={{ first: entry.key === firstKey }}>
                {entry.item}
              </ListRowContext>
            </Collapse>
          ))}
        </View>
      </View>
      {note !== undefined ? (
        <Text size="xs" tone="muted" className="px-4">
          {note}
        </Text>
      ) : (
        footer
      )}
    </View>
  );
}

export interface ListItemProps extends Omit<PressableProps, 'children' | 'disabled' | 'style'> {
  className?: string;
  title: ReactNode;
  /** A second line under the title. */
  description?: ReactNode;
  /** An icon or an avatar at the start. */
  leading?: ReactNode;
  /**
   * Draws `leading`, an icon, in white on a rounded square of this colour, as
   * the icons of the iOS Settings are.
   */
  leadingColor?: string;
  /** What the row is set to, muted, at the end. */
  value?: ReactNode;
  /** A control or a mark at the end, such as a `Switch`. */
  trailing?: ReactNode;
  /** A chevron at the end. @default true for a row with `onPress` that leads somewhere */
  chevron?: boolean;
  /** Shows a check mark: the chosen row of a section where one is picked. */
  selected?: boolean;
  /** A row that removes or signs out: its title is in the danger colour. */
  destructive?: boolean;
  /** @default false */
  disabled?: boolean;
  ref?: Ref<ComponentRef<typeof View>>;
  style?: ViewProps['style'];
}

const swap = fade('quick', 'fast');
// A new value waits for the old one to leave: the two would otherwise be read as one.
const turn = fade('quick', 'fast').entering.delay(durations.fast);

// An icon takes the size and colour of the row; these have their own.
const ownSize = (leading: ReactNode) =>
  isValidElement(leading) && (leading.type === Avatar || leading.type === ColorDot);

/** One row of a `ListSection`. */
export function ListItem({
  className,
  title,
  description,
  leading,
  leadingColor,
  value,
  trailing,
  chevron,
  selected,
  destructive = false,
  disabled = false,
  onPress,
  onLongPress,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  ...props
}: ListItemProps) {
  const row = useContext(ListRowContext);
  const press = usePressState({ onPressIn, onPressOut, onHoverIn, onHoverOut });
  const interactive = Boolean(onPress || onLongPress);
  const active = interactive && !disabled && (press.pressed || press.hovered);
  const subtle = useColor('text-subtle');
  const muted = useColor('text-muted');
  const accent = useColor('accent-text');
  const tileInk = '#ffffff';
  const hasLeading = present(leading);
  const name = plainText(title);
  const detail = plainText(description);
  const setting = plainText(value);
  // A row that removes or signs out leads nowhere.
  const showChevron =
    chevron ?? (interactive && !destructive && !present(trailing) && selected === undefined);

  const content = (
    <>
      {hasLeading ? (
        <View
          aria-hidden={leadingColor !== undefined}
          className={cn(
            'items-center justify-center',
            leadingColor !== undefined ? 'size-7 rounded-md' : 'min-w-7',
          )}
          style={leadingColor !== undefined ? { backgroundColor: leadingColor } : undefined}
        >
          {ownSize(leading)
            ? leading
            : renderIcon(leading, {
                size: leadingColor !== undefined ? 16 : 20,
                color: leadingColor !== undefined ? tileInk : muted,
              })}
        </View>
      ) : null}
      <View className="min-w-0 flex-1 gap-0.5">
        {name !== undefined ? (
          <Text
            size="lg"
            tone={disabled ? 'disabled' : destructive ? 'danger' : 'default'}
            className="shrink"
          >
            {name}
          </Text>
        ) : (
          title
        )}
        {detail !== undefined ? (
          <Text size="sm" tone={disabled ? 'disabled' : 'muted'}>
            {detail}
          </Text>
        ) : (
          description
        )}
      </View>
      {setting !== undefined ? (
        <AnimatedView
          key={setting}
          entering={turn}
          exiting={swap.exiting}
          className="max-w-[45%] shrink"
        >
          <Text size="md" tone={disabled ? 'disabled' : 'muted'} numberOfLines={1}>
            {setting}
          </Text>
        </AnimatedView>
      ) : (
        value
      )}
      {/* A box of its own: a control that aligns itself would otherwise sit at the top. */}
      {present(trailing) ? <View className="shrink-0">{trailing}</View> : null}
      {selected !== undefined ? (
        <View aria-hidden className="size-5 items-center justify-center">
          {selected ? (
            <AnimatedView entering={swap.entering} exiting={swap.exiting}>
              <Check size={20} color={accent} />
            </AnimatedView>
          ) : null}
        </View>
      ) : null}
      {showChevron ? (
        <View aria-hidden className="-me-1">
          <ChevronRight size={18} color={subtle} />
        </View>
      ) : null}
    </>
  );

  // Under the text, not the icon.
  const line =
    row && !row.first ? (
      <View
        aria-hidden
        className="absolute end-0 top-0 h-px bg-divider"
        style={{ start: hasLeading ? 56 : 16 }}
      />
    ) : null;
  const classes = cn(
    'min-h-12 w-full flex-row items-center gap-3 bg-surface-raised px-4 py-2.5',
    active && 'bg-surface-hover',
    className,
  );

  if (!interactive) {
    return (
      <View role="listitem" {...(props as ViewProps)} className={classes}>
        {line}
        {content}
      </View>
    );
  }
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...props}
      {...press.handlers}
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      accessibilityState={{ disabled, ...(selected !== undefined && { selected }) }}
      aria-disabled={disabled}
      className={classes}
      style={[stateTransition(['backgroundColor'], press.pressed), props.style]}
    >
      {line}
      {content}
    </AnimatedPressable>
  );
}
