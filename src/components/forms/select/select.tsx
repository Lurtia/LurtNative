import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import Search from 'lucide-react-native/icons/search';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  Platform,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

import { AnchoredPopup } from '../../../lib/anchored-popup';
import { AnimatedView } from '../../../lib/animated';
import { BottomPanel } from '../../../lib/bottom-panel';
import { cn } from '../../../lib/cn';
import { fade, moveTransition } from '../../../lib/motion';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { textStyles } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { useSheetOnPhones } from '../../overlays/sheet/sheet-on-phones';
import { Text } from '../../typography/text';
import { FieldBox, pickerRole } from '../field/field-box';
import { useFieldControl } from '../field/field-context';
import { fieldHint, FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldSizes, type FieldSize } from '../field/field-styles';
import { LoadingLine } from '../field/loading-line';
import { Leading, OptionList } from './option-list';
import { matches, toSections, type SelectOptions } from './options';

const SheetInput = withUniwind(BottomSheetTextInput) as unknown as typeof TextInput;

type Value<Multiple extends boolean | undefined> = Multiple extends true ? string[] : string | null;

export interface SelectProps<Multiple extends boolean | undefined = false> extends FieldProps {
  /** Options, or groups of options with a heading. */
  options: SelectOptions;
  /** Picks several values, and the list stays open. @default false */
  multiple?: Multiple;
  /** The picked value, or `null`; with `multiple`, a list of them. */
  value?: Value<Multiple>;
  defaultValue?: Value<Multiple>;
  onValueChange?: (value: Value<Multiple>) => void;
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Shown while nothing is picked. @default 'Choose an option' */
  placeholder?: ReactNode;
  /**
   * 32, 40 or 48px high; on a touch screen the first two are 44px.
   * @default 'sm'
   */
  size?: FieldSize;
  /** Puts a search field above the options. @default false */
  searchable?: boolean;
  /** Placeholder and accessible name of the search field. @default 'Search…' */
  searchPlaceholder?: string;
  /** Shown when there is no option to show, or the search matches none. @default 'No results' */
  emptyMessage?: ReactNode;
  /**
   * Tells screen readers how many options a search left.
   * @default (count) => `${count} results`, or '1 result'
   */
  resultsMessage?: (count: number) => string;
  /** @default false */
  disabled?: boolean;
  /** Goes on the outermost element. */
  className?: string;
  /** Goes on the outermost element. */
  style?: StyleProp<ViewStyle>;
  /** The field that is pressed. */
  ref?: Ref<ComponentRef<typeof View>>;
  /** Goes on what holds the options: the popover, or the content of the sheet. */
  popupClassName?: string;
  /**
   * On a screen narrower than 640px, the options come up as a sheet from the
   * bottom edge over a dimmed page instead of opening under the field.
   * @default false, or what a `SheetOnPhonesProvider` around it says
   */
  sheetOnPhones?: boolean;
  /** Name of the field when there is no `label`. */
  'aria-label'?: string;
  testID?: string;
}

const countResults = (count: number) => (count === 1 ? '1 result' : `${count} results`);
const valueMotion = fade('quick', 'fast');
const textSizes = { 'body-sm': 'sm', 'body-md': 'md', 'body-lg': 'lg' } as const;

/**
 * A field that picks one value, or several with `multiple`, from a list that
 * opens under it, or above it when there is no room below. With `sheetOnPhones`
 * the list comes up from the bottom edge on a phone. Name it with `label` or
 * `aria-label`.
 */
export function Select<Multiple extends boolean | undefined = false>({
  options,
  multiple,
  value: valueProp,
  defaultValue,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  placeholder = 'Choose an option',
  size = 'sm',
  searchable = false,
  searchPlaceholder = 'Search…',
  emptyMessage = 'No results',
  resultsMessage = countResults,
  label,
  helper,
  error,
  loading: loadingProp,
  loadingLabel = 'Loading',
  disabled: disabledProp = false,
  className,
  style,
  ref,
  popupClassName,
  sheetOnPhones,
  'aria-label': ariaLabel,
  testID,
}: SelectProps<Multiple>) {
  const isMultiple = Boolean(multiple);
  const [value, setValue] = useControllableState<Value<Multiple>>(
    valueProp,
    defaultValue ?? ((isMultiple ? [] : null) as Value<Multiple>),
    onValueChange,
  );
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const [query, setQuery] = useState('');
  const asSheet = useSheetOnPhones(sheetOnPhones, open);
  const field = useRef<ComponentRef<typeof View>>(null);
  const reduced = useReducedMotion();
  const control = useFieldControl({
    name: ariaLabel ?? readText(label),
    hint: fieldHint({ helper, error }),
    invalid: present(error),
    disabled: disabledProp,
    loading: loadingProp,
  });
  const { disabled, loading } = control;
  const chevron = useColor(disabled ? 'disabled-text' : 'text-muted');
  const muted = useColor('text-muted');
  const accent = useColor('accent');

  const selected = Array.isArray(value) ? value : value == null ? [] : [value as string];
  const sections = toSections(options);
  const flat = sections.flatMap((section) => section.options);
  const rich = flat.some((item) => present(item.leading));
  const picked = selected.map((entry) => flat.find((item) => item.value === entry));
  const text = selected.map((entry, index) => picked[index]?.label ?? entry).join(', ');
  const leading = picked.length === 1 ? picked[0]?.leading : undefined;
  const search = searchable ? query.trim() : '';
  const found = sections.map((section) => ({
    ...section,
    options: section.options.filter((item) => search === '' || matches(item.label, search)),
  }));
  const count = found.reduce((total, section) => total + section.options.length, 0);
  const sizing = fieldSizes[size];
  const shownValue = text || (typeof placeholder === 'string' ? placeholder : '');
  const Input = Platform.OS === 'web' || !asSheet ? TextInput : SheetInput;

  // A list opens with an empty search.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) setQuery('');
  }

  useEffect(() => {
    if (open && search !== '' && count > 0) {
      AccessibilityInfo.announceForAccessibility(resultsMessage(count));
    }
  }, [open, search, count, resultsMessage]);

  const pick = (next: string) => {
    if (isMultiple) {
      const list = selected.includes(next)
        ? selected.filter((entry) => entry !== next)
        : [...selected, next];
      setValue(list as Value<Multiple>);
      return;
    }
    setValue(next as Value<Multiple>);
    setOpen(false);
  };

  const searchField = searchable ? (
    <View className="h-11 flex-row items-center gap-2 rounded-control bg-surface-inset ps-4 pe-3.5">
      <Search size={16} color={muted} />
      <Input
        disableFullscreenUI
        aria-label={searchPlaceholder}
        placeholder={searchPlaceholder}
        placeholderTextColor={muted}
        selectionColor={accent}
        cursorColor={accent}
        autoCorrect={false}
        returnKeyType="search"
        defaultValue={query}
        onChangeText={setQuery}
        aria-busy={loading}
        className="h-11 min-w-0 flex-1 p-0 font-sans text-text web:outline-none"
        style={{ fontSize: textStyles['body-md'].fontSize, includeFontPadding: false }}
      />
      <LoadingLine loading={loading} label="" />
    </View>
  ) : null;
  const list = (
    <OptionList
      sections={found}
      selected={selected}
      multiple={isMultiple}
      rich={rich}
      emptyMessage={emptyMessage}
      onPick={pick}
    />
  );

  return (
    <FieldFrame
      className={className}
      style={style}
      label={label}
      helper={helper}
      error={error}
      disabled={disabled}
    >
      {/* What the list opens from. */}
      <View ref={field} collapsable={false}>
        <FieldBox
          ref={ref}
          testID={testID}
          size={size}
          focused={open}
          invalid={control.invalid}
          disabled={disabled}
          accessibilityRole={pickerRole}
          accessibilityLabel={control.label}
          accessibilityValue={{ text: shownValue }}
          accessibilityHint={control.hint}
          accessibilityState={{ expanded: open, disabled, busy: loading }}
          aria-expanded={open}
          aria-busy={loading}
          aria-disabled={disabled}
          onPress={() => {
            Keyboard.dismiss();
            setOpen(true);
          }}
        >
          <View className="min-w-0 flex-1">
            {/* A new value cross-fades with the old one in the same spot. */}
            <AnimatedView
              key={`${text}|${selected.join()}`}
              entering={valueMotion.entering}
              exiting={valueMotion.exiting}
              className="flex-row items-center gap-1.5"
            >
              {present(leading) ? <Leading disabled={disabled}>{leading}</Leading> : null}
              {text === '' && typeof placeholder !== 'string' ? (
                placeholder
              ) : (
                <Text
                  numberOfLines={1}
                  size={textSizes[sizing.text]}
                  tone={disabled ? 'disabled' : text ? 'default' : 'muted'}
                  className="shrink"
                >
                  {shownValue}
                </Text>
              )}
            </AnimatedView>
          </View>
          <AnimatedView
            style={[
              { transform: [{ rotate: open ? '180deg' : '0deg' }] },
              moveTransition(['transform'], 'quick', reduced),
            ]}
          >
            <ChevronDown size={sizing.icon} color={chevron} />
          </AnimatedView>
          <LoadingLine loading={loading} label={loadingLabel} />
        </FieldBox>
      </View>

      {asSheet ? (
        <BottomPanel
          open={open && !disabled}
          onOpenChange={setOpen}
          height={searchable ? '85%' : undefined}
          contentClassName={cn('px-2', popupClassName)}
          header={searchField}
        >
          {list}
        </BottomPanel>
      ) : (
        <AnchoredPopup
          open={open && !disabled}
          onOpenChange={setOpen}
          anchor={field}
          header={searchField}
          className={popupClassName}
        >
          {list}
        </AnchoredPopup>
      )}
    </FieldFrame>
  );
}
