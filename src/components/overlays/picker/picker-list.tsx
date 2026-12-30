import Check from 'lucide-react-native/icons/check';
import Plus from 'lucide-react-native/icons/plus';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, layout, stateTransition } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { useWindowed } from '../../../lib/windowed';
import { useColor } from '../../../theme/use-theme';
import { Crossfade } from '../../feedback/shared/crossfade';
import { CheckboxBox } from '../../forms/checkbox/checkbox-box';
import { Leading } from '../../forms/select/option-list';
import type { SelectOption } from '../../forms/select/options';
import { Text } from '../../typography/text';

/** One option of a Picker. */
export interface PickerOption extends SelectOption {
  /** A second line under the label. The search does not look through it. */
  description?: string;
  /**
   * Why the option cannot be picked now, such as `Needs a connection`. The row
   * looks disabled and the reason shows in the place of the description. Wins
   * over `disabled`.
   */
  unavailable?: string;
  /** A key hint at the end. It only shows the shortcut: listen for the keys yourself. */
  shortcut?: ReactNode;
  /** More words the search finds the option by. */
  keywords?: readonly string[];
}

/** Options under a heading. */
export interface PickerOptionGroup {
  /** The heading above these options. */
  label: string;
  /** A group without any is left out. */
  options: readonly PickerOption[];
}

/** Single options, groups of them, or both. */
export type PickerOptions = ReadonlyArray<PickerOption | PickerOptionGroup>;

export interface PickerSection {
  label: string | undefined;
  options: PickerOption[];
}

const rowMotion = fade('quick', 'fast');
const rowLayout = layout('quick');

// Past this many rows the list just changes: nobody sees them move, and animating
// hundreds of them stalls the screen. Only those near what is in view are drawn.
const inSight = 60;

function Row({
  label,
  hint,
  selected,
  multiple,
  disabled,
  off,
  animated,
  appear,
  onPress,
  children,
}: {
  label: string;
  hint: string | undefined;
  selected: boolean;
  multiple: boolean;
  disabled: boolean;
  /** Pressing it does nothing. */
  off: boolean;
  animated: boolean;
  appear: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const [pressed, setPressed] = useState(false);
  const marked = selected && !multiple;
  return (
    <AnimatedPressable
      accessibilityRole={multiple ? 'checkbox' : 'radio'}
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: selected, disabled: off }}
      aria-checked={selected}
      aria-disabled={off}
      // Left unset, or Pressable would write it over the state above.
      disabled={disabled ? true : undefined}
      onPress={() => {
        if (!off) onPress();
      }}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      entering={appear ? rowMotion.entering : undefined}
      exiting={animated ? rowMotion.exiting : undefined}
      layout={animated ? rowLayout : undefined}
      className={cn(
        'min-h-11 flex-row items-center gap-2.5 rounded-lg py-2 ps-4 pe-3.5 web:outline-none web:pointer-fine:min-h-10',
        marked ? 'bg-accent-soft' : pressed && !off ? 'bg-surface-hover' : 'bg-surface-hover/0',
      )}
      style={stateTransition(['backgroundColor'], pressed)}
    >
      {children}
    </AnimatedPressable>
  );
}

function Option({
  item,
  selected,
  multiple,
  rich,
  animated,
  appear,
  onPick,
}: {
  item: PickerOption;
  selected: boolean;
  multiple: boolean;
  /** Some option has a `leading`, so every row keeps room for one. */
  rich: boolean;
  animated: boolean;
  appear: boolean;
  onPick: (item: PickerOption) => void;
}) {
  const check = useColor('accent');
  const blocked = Boolean(item.unavailable);
  const off = blocked || (item.disabled ?? false);
  const marked = selected && !multiple;
  const detail = item.unavailable || item.description;

  return (
    <Row
      label={item.label}
      hint={detail}
      selected={selected}
      multiple={multiple}
      // One with a reason is still reached, to hear it.
      disabled={(item.disabled ?? false) && !blocked}
      off={off}
      animated={animated}
      appear={appear}
      onPress={() => onPick(item)}
    >
      {multiple ? <CheckboxBox checked={selected} disabled={off} /> : null}
      {rich ? <Leading disabled={off}>{item.leading}</Leading> : null}
      <View className="min-w-0 flex-1">
        <Text
          size="md"
          weight={multiple || marked ? 'medium' : 'regular'}
          tone={off ? 'disabled' : marked ? 'accent' : 'default'}
        >
          {item.label}
        </Text>
        {detail ? (
          <Text size="xs" tone="muted">
            {detail}
          </Text>
        ) : null}
      </View>
      {present(item.shortcut) ? (
        typeof item.shortcut === 'string' ? (
          <Text size="xs" tone="muted">
            {item.shortcut}
          </Text>
        ) : (
          item.shortcut
        )
      ) : null}
      {multiple ? null : (
        // It keeps its room, so picking moves nothing.
        <AnimatedView
          aria-hidden
          className="size-4"
          style={[
            { opacity: selected ? 1 : 0, transform: [{ scale: selected ? 1 : 0.6 }] },
            stateTransition(['opacity', 'transform']),
          ]}
        >
          <Check size={16} color={check} />
        </AnimatedView>
      )}
    </Row>
  );
}

export interface PickerListProps {
  sections: PickerSection[];
  selected: readonly string[];
  multiple: boolean;
  /** Shown when there is no option and nothing to create. */
  message: ReactNode;
  /** Tells one message from another, to cross-fade them. */
  messageKey: string;
  onPick: (item: PickerOption) => void;
  /** The text of the create row, or `null` without one. */
  createText: string | null;
  createUnavailable: string | undefined;
  onCreate: () => void;
}

/** The options of a picker, by group. It is mounted anew each time it opens. */
export function PickerList({
  sections,
  selected,
  multiple,
  message,
  messageKey,
  onPick,
  createText,
  createUnavailable,
  onCreate,
}: PickerListProps) {
  // The rows the list opens with are just there; any added later fades in.
  const [opened, setOpened] = useState(false);
  const accent = useColor('accent');
  const count = sections.reduce((total, section) => total + section.options.length, 0);
  const rich = sections.some((section) => section.options.some((item) => present(item.leading)));
  const animated = count <= inSight;
  const windowed = useWindowed(
    sections.map((section) => section.options),
    (item) => item.value,
  );
  const row = (item: PickerOption) => (
    <Option
      key={item.value}
      item={item}
      selected={selected.includes(item.value)}
      multiple={multiple}
      rich={rich}
      animated={animated}
      appear={animated && opened}
      onPick={onPick}
    />
  );

  return (
    <View className="gap-1" onLayout={() => setOpened(true)}>
      {count === 0 && createText === null ? (
        <AnimatedView entering={rowMotion.entering} exiting={rowMotion.exiting}>
          <Crossfade swapKey={messageKey}>
            <Text size="md" tone="muted" className="px-4 py-2.5">
              {message}
            </Text>
          </Crossfade>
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
              size="2xs"
              tone="muted"
              accessibilityRole="header"
              className="px-4 pt-3 pb-1.5 text-overline-sm uppercase"
            >
              {section.label}
            </Text>
          )}
          {animated ? section.options.map(row) : windowed(index, row)}
        </AnimatedView>
      ))}
      {createText !== null ? (
        <AnimatedView entering={rowMotion.entering} exiting={rowMotion.exiting}>
          <Row
            label={createText}
            hint={createUnavailable}
            selected={false}
            multiple={false}
            disabled={false}
            off={Boolean(createUnavailable)}
            animated={false}
            appear={false}
            onPress={onCreate}
          >
            <Plus size={16} color={accent} />
            <View className="min-w-0 flex-1">
              <Text size="md" tone="accent">
                {createText}
              </Text>
              {createUnavailable ? (
                <Text size="xs" tone="muted">
                  {createUnavailable}
                </Text>
              ) : null}
            </View>
          </Row>
        </AnimatedView>
      ) : null}
    </View>
  );
}
