import Check from 'lucide-react-native/icons/check';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { choiceRole } from '../../../lib/choice-role';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { fade, layout, stateTransition } from '../../../lib/motion';
import { useWindowed } from '../../../lib/windowed';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import { CheckboxBox } from '../checkbox/checkbox-box';
import type { Section, SelectOption } from './options';

// A row that is filtered out leaves at once, so that it is not read over the
// ones that move into its place.
const rowMotion = fade('quick', 'instant');
const rowLayout = layout('quick');

// Past this many rows the list just changes: nobody sees them move, and animating
// hundreds of them stalls the screen. Only those near what is in view are drawn.
const inSight = 60;

/** The slot of an option's `leading`, as wide in every row so that the labels line up. */
export function Leading({ children, disabled }: { children?: ReactNode; disabled?: boolean }) {
  const color = useColor(disabled ? 'disabled-text' : 'text-muted');
  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className={cn('min-w-5 items-center justify-center', disabled && 'opacity-50')}
    >
      {renderIcon(children, { size: 16, color })}
    </View>
  );
}

function Option({
  item,
  selected,
  multiple,
  rich,
  animated,
  appear,
  checks,
  plain,
  onPick,
}: {
  item: SelectOption;
  selected: boolean;
  multiple: boolean;
  /** Some option has a `leading`, so every row keeps room for one. */
  rich: boolean;
  animated: boolean;
  appear: boolean;
  /** With `multiple`, marks with a tick at the end instead of a box. */
  checks: boolean;
  plain: boolean;
  onPick: (value: string) => void;
}) {
  const [pressed, setPressed] = useState(false);
  const check = useColor('accent');
  const disabled = item.disabled ?? false;
  const marked = selected && !multiple;
  const boxed = multiple && !checks;

  return (
    <AnimatedPressable
      accessibilityLabel={item.label}
      {...(plain
        ? { accessibilityRole: 'button' as const, accessibilityState: { disabled } }
        : choiceRole(multiple ? 'checkbox' : 'radio', selected, disabled))}
      disabled={disabled}
      onPress={() => onPick(item.value)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      entering={appear ? rowMotion.entering : undefined}
      exiting={animated ? rowMotion.exiting : undefined}
      layout={animated ? rowLayout : undefined}
      className={cn(
        'min-h-11 flex-row items-center rounded-lg py-2 ps-4 pe-3.5 web:outline-none web:pointer-fine:min-h-10',
        boxed ? 'gap-2.5' : 'gap-2',
        marked ? 'bg-accent-soft' : pressed ? 'bg-surface-hover' : 'bg-surface-raised',
      )}
      style={stateTransition(['backgroundColor'], pressed)}
    >
      {boxed ? <CheckboxBox checked={selected} disabled={disabled} active={pressed} /> : null}
      {rich ? <Leading disabled={disabled}>{item.leading}</Leading> : null}
      <Text
        size="md"
        weight={boxed || marked ? 'medium' : 'regular'}
        tone={disabled ? 'disabled' : marked ? 'accent' : 'default'}
        className="min-w-0 flex-1"
      >
        {item.label}
      </Text>
      {boxed ? null : (
        // It keeps its room, so picking moves nothing.
        <AnimatedView
          className="size-4"
          style={[
            { opacity: selected ? 1 : 0, transform: [{ scale: selected ? 1 : 0.6 }] },
            stateTransition(['opacity', 'transform']),
          ]}
        >
          <Check size={16} color={check} />
        </AnimatedView>
      )}
    </AnimatedPressable>
  );
}

/** The options of a select, by group. It is mounted anew each time the list opens. */
export function OptionList({
  sections,
  selected,
  multiple,
  rich,
  emptyMessage,
  checks = false,
  plain = false,
  onPick,
}: {
  checks?: boolean;
  /** A press does something with the row, which then does not stay checked. */
  plain?: boolean;
  sections: Section[];
  selected: string[];
  multiple: boolean;
  rich: boolean;
  emptyMessage: ReactNode;
  onPick: (value: string) => void;
}) {
  // The rows the list opens with are just there; any added later fades in.
  const [opened, setOpened] = useState(false);
  const shown = sections.filter((section) => section.options.length > 0);
  const count = shown.reduce((total, section) => total + section.options.length, 0);
  const animated = count <= inSight;
  const windowed = useWindowed(
    shown.map((section) => section.options),
    (item) => item.value,
  );
  const row = (item: SelectOption) => (
    <Option
      key={item.value}
      item={item}
      selected={selected.includes(item.value)}
      multiple={multiple}
      rich={rich}
      animated={animated}
      appear={animated && opened}
      checks={checks}
      plain={plain}
      onPick={onPick}
    />
  );

  return (
    <View className="gap-1" onLayout={() => setOpened(true)}>
      {count === 0 ? (
        <AnimatedView entering={rowMotion.entering} exiting={rowMotion.exiting}>
          <Text size="md" tone="muted" className="px-4 py-2.5">
            {emptyMessage}
          </Text>
        </AnimatedView>
      ) : null}
      {shown.map((section, index) => (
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
    </View>
  );
}
