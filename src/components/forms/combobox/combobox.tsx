import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import Plus from 'lucide-react-native/icons/plus';
import {
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  Platform,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { BottomPanel } from '../../../lib/bottom-panel';
import { cn } from '../../../lib/cn';
import { FloatingPopup } from '../../../lib/floating-popup';
import { renderIcon } from '../../../lib/icon';
import { fade, layout, stateTransition } from '../../../lib/motion';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { textStyles } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { useSheetOnPhones } from '../../overlays/sheet/sheet-on-phones';
import { Text } from '../../typography/text';
import { usePressState } from '../button/use-press-state';
import { FieldBox, pickerRole } from '../field/field-box';
import { useFieldControl } from '../field/field-context';
import { fieldHint, FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldTextSizes, type FieldSize } from '../field/field-styles';
import { LoadingLine } from '../field/loading-line';
import { OptionList } from '../select/option-list';
import { matches, toSections, type SelectOption, type SelectOptions } from '../select/options';
import { TagChip } from '../tag-field/tag-chip';
import { TagField } from '../tag-field/tag-field';

const SheetInput = withUniwind(BottomSheetTextInput) as unknown as typeof TextInput;

export type ComboboxValue<Multiple extends boolean | undefined = true> = Multiple extends false
  ? string | null
  : string[];

export interface ComboboxProps<Multiple extends boolean | undefined = true>
  extends
    Omit<TextInputProps, 'children' | 'editable' | 'value' | 'defaultValue' | 'multiline'>,
    FieldProps {
  /** Goes on the outermost element; other props go on the input. */
  className?: string;
  /** Options, or groups of options with a heading. */
  options: SelectOptions;
  /** Picks several, shown as chips in the field. @default true */
  multiple?: Multiple;
  value?: ComboboxValue<Multiple>;
  defaultValue?: ComboboxValue<Multiple>;
  onValueChange?: (value: ComboboxValue<Multiple>) => void;
  inputValue?: string;
  defaultInputValue?: string;
  onInputValueChange?: (inputValue: string) => void;
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Which options a search keeps; `null` keeps all, for a search done elsewhere. */
  filter?: ((option: SelectOption, query: string) => boolean) | null;
  /** Offers to create what is typed when no option is called that. */
  onCreate?: (text: string) => void;
  /** @default (text) => `Create “text”` */
  createLabel?: (text: string) => string;
  createIcon?: ReactNode;
  /** @default 'No results' */
  emptyMessage?: ReactNode;
  /** Shown while `loading` and there is nothing yet. @default 'Searching…' */
  loadingMessage?: ReactNode;
  resultsMessage?: (count: number) => string;
  /** @default 'Remove' */
  removeLabel?: string;
  addedMessage?: (labels: string[]) => string;
  removedMessage?: (labels: string[]) => string;
  popupClassName?: string;
  /** As on `Select`: on a phone the list comes up from the bottom edge. */
  sheetOnPhones?: boolean;
  /** 32, 40 or 48px high while the chips fit on one row. @default 'sm' */
  size?: FieldSize;
  /** @default false */
  readOnly?: boolean;
  /** @default false */
  disabled?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

const results = (count: number) => (count === 1 ? '1 result' : `${count} results`);
const added = (labels: string[]) => `${labels.join(', ')} added`;
const removed = (labels: string[]) => `${labels.join(', ')} removed`;
const create = (text: string) => `Create “${text}”`;
const motion = fade('quick', 'fast');

function CreateRow({
  icon,
  label,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  onPress: () => void;
}) {
  const { pressed, handlers } = usePressState();
  const accent = useColor('accent');
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      {...handlers}
      onPress={onPress}
      entering={motion.entering}
      exiting={motion.exiting}
      layout={layout('quick')}
      className={cn(
        'min-h-11 flex-row items-center gap-2.5 rounded-lg px-3.5 py-2 web:outline-none',
        pressed ? 'bg-surface-hover' : 'bg-surface-raised',
      )}
      style={stateTransition(['backgroundColor'], pressed)}
    >
      <View aria-hidden>{renderIcon(icon, { size: 16, color: accent })}</View>
      <Text size="md" tone="accent" className="min-w-0 flex-1">
        {label}
      </Text>
    </AnimatedPressable>
  );
}

/** A field you search in to pick from a list: several values, or one. */
export function Combobox<Multiple extends boolean | undefined = true>({
  className,
  options,
  multiple,
  label,
  helper,
  error,
  loading: loadingProp,
  loadingLabel = 'Loading',
  value: valueProp,
  defaultValue,
  onValueChange,
  inputValue,
  defaultInputValue,
  onInputValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  filter,
  onCreate,
  createLabel = create,
  createIcon = <Plus />,
  emptyMessage = 'No results',
  loadingMessage = 'Searching…',
  resultsMessage = results,
  removeLabel = 'Remove',
  addedMessage = added,
  removedMessage = removed,
  popupClassName,
  sheetOnPhones,
  size = 'sm',
  readOnly = false,
  disabled: disabledProp = false,
  placeholder = 'Search…',
  onFocus,
  onBlur,
  onChangeText,
  onKeyPress,
  ref,
  'aria-label': ariaLabel,
  accessibilityLabel,
  accessibilityHint,
  ...props
}: ComboboxProps<Multiple>) {
  const several = multiple !== false;
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const anchor = useRef<ComponentRef<typeof View>>(null);
  // The search of the sheet, which holds its own text.
  const search = useRef<ComponentRef<typeof TextInput>>(null);
  useImperativeHandle(ref, () => input.current!);
  const [value, setValue] = useControllableState<string[] | string | null>(
    valueProp,
    defaultValue ?? (several ? [] : null),
    onValueChange as (next: string[] | string | null) => void,
  );
  const selected = Array.isArray(value) ? value : value == null ? [] : [value];
  const sections = toSections(options);
  const flat = sections.flatMap((section) => section.options);

  // A picked option stays known after a new search has left it out.
  const [kept, setKept] = useState<ReadonlyMap<string, SelectOption>>(new Map());
  const news = selected.flatMap((entry) => {
    const option = flat.find((item) => item.value === entry);
    return option && kept.get(entry)?.label !== option.label ? [option] : [];
  });
  if (news.length) setKept(new Map([...kept, ...news.map((item) => [item.value, item] as const)]));
  const optionOf = (entry: string) => flat.find((item) => item.value === entry) ?? kept.get(entry);
  const labelOf = (entry: string) => optionOf(entry)?.label ?? entry;

  const pickedText = several || selected[0] === undefined ? '' : labelOf(selected[0]);
  const [own, setOwn] = useState(defaultInputValue ?? pickedText);
  const text = inputValue ?? own;
  // The text the app last heard of.
  const told = useRef(text);
  // What the sheet's field, which holds its own text, has in it.
  const written = useRef(text);
  const setText = (next: string) => {
    setOwn(next);
    told.current = next;
    onInputValueChange?.(next);
  };
  // With one value the input holds its name, which is not a search until typed in.
  const [typed, setTyped] = useState(false);
  const [synced, setSynced] = useState(pickedText);
  if (!several && synced !== pickedText) {
    setSynced(pickedText);
    setOwn(pickedText);
    setTyped(false);
  }
  // Told after the render: the handler may set state of the app's own.
  const tell = useEffectEvent((next: string) => {
    if (several || next === told.current) return;
    told.current = next;
    onInputValueChange?.(next);
  });
  useEffect(() => tell(synced), [synced]);
  // A text the app puts in place of what is typed goes into the sheet's field too.
  useEffect(() => {
    if (inputValue === undefined || inputValue === written.current) return;
    written.current = inputValue;
    search.current?.setNativeProps({ text: inputValue });
  }, [inputValue]);

  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const [focused, setFocused] = useState(false);
  const asSheet = useSheetOnPhones(sheetOnPhones, open);
  const control = useFieldControl({
    name: ariaLabel ?? accessibilityLabel ?? readText(label),
    hint: accessibilityHint ?? fieldHint({ helper, error }),
    invalid: present(error),
    disabled: disabledProp,
    loading: loadingProp,
  });
  const { disabled, loading } = control;
  const locked = disabled || readOnly;
  const muted = useColor('text-muted');
  const accent = useColor('accent');

  const query = several || typed ? text.trim() : '';
  const keeps = (item: SelectOption) =>
    query === '' || filter === null || (filter ? filter(item, query) : matches(item.label, query));
  const found = sections.map((section) => ({ ...section, options: section.options.filter(keeps) }));
  const count = found.reduce((total, section) => total + section.options.length, 0);
  const creating =
    onCreate !== undefined &&
    query !== '' &&
    !flat.some((item) => item.label.toLowerCase() === query.toLowerCase());
  const listed = open && !locked;
  const rich = flat.some((item) => present(item.leading));

  useEffect(() => {
    if (listed && query !== '' && !loading) {
      AccessibilityInfo.announceForAccessibility(resultsMessage(count));
    }
  }, [listed, query, count, loading, resultsMessage]);

  const emit = (next: string[] | string | null) => setValue(next);
  const clearQuery = () => {
    search.current?.clear();
    setText('');
    setTyped(false);
  };
  const remove = (entry: string) => {
    emit(selected.filter((other) => other !== entry));
    AccessibilityInfo.announceForAccessibility(removedMessage([labelOf(entry)]));
  };
  const pick = (entry: string) => {
    if (several) {
      const has = selected.includes(entry);
      emit(has ? selected.filter((other) => other !== entry) : [...selected, entry]);
      AccessibilityInfo.announceForAccessibility(
        (has ? removedMessage : addedMessage)([labelOf(entry)]),
      );
      clearQuery();
      return;
    }
    emit(entry);
    setText(labelOf(entry));
    setTyped(false);
    setOpen(false);
    input.current?.blur();
    Keyboard.dismiss();
  };
  /** Leaving puts back the name of the pick; an emptied field drops it. */
  const leave = () => {
    setOpen(false);
    if (several) {
      clearQuery();
      return;
    }
    if (typed && text === '') emit(null);
    else setText(pickedText);
    setTyped(false);
  };

  const list = (
    <View className="gap-1">
      {count === 0 && !creating ? (
        <AnimatedView
          key={loading ? 'loading' : 'empty'}
          entering={motion.entering}
          exiting={motion.exiting}
        >
          <Text size="md" tone="muted" className="px-3.5 py-2.5">
            {loading ? loadingMessage : emptyMessage}
          </Text>
        </AnimatedView>
      ) : null}
      {count > 0 ? (
        <OptionList
          sections={found}
          selected={selected}
          multiple={several}
          checks
          rich={rich}
          emptyMessage={null}
          onPick={pick}
        />
      ) : null}
      <LayoutAnimationConfig skipEntering>
        {creating ? (
          <CreateRow
            icon={createIcon}
            label={createLabel(query)}
            onPress={() => {
              onCreate(query);
              clearQuery();
            }}
          />
        ) : null}
      </LayoutAnimationConfig>
    </View>
  );

  const inputProps: TextInputProps = {
    autoCorrect: false,
    submitBehavior: 'submit',
    returnKeyType: 'search',
    // With one value the field holds its name: typing starts a new search.
    selectTextOnFocus: !several,
    ...props,
    value: text,
    onChangeText: (next) => {
      written.current = next;
      onChangeText?.(next);
      setText(next);
      setTyped(true);
      setOpen(true);
    },
    onKeyPress: (event) => {
      onKeyPress?.(event);
      if (!several || event.nativeEvent.key !== 'Backspace' || text !== '' || locked) return;
      const last = selected.at(-1);
      if (last !== undefined) remove(last);
    },
    'aria-label': control.label,
    'aria-disabled': disabled,
    'aria-busy': loading,
    'aria-expanded': listed,
    accessibilityHint: control.hint,
  };
  const tags = several
    ? selected.map((entry) => ({
        value: entry,
        label: labelOf(entry),
        leading: optionOf(entry)?.leading,
      }))
    : [];

  if (asSheet) {
    const shown = several ? '' : pickedText;
    const Input = Platform.OS === 'web' ? TextInput : SheetInput;
    return (
      <FieldFrame
        className={className}
        // There is no input to take it until the sheet is open.
        style={props.style}
        label={label}
        helper={helper}
        error={error}
        disabled={disabled}
      >
        <FieldBox
          size={size}
          focused={open}
          invalid={control.invalid}
          disabled={disabled}
          accessibilityRole={pickerRole}
          aria-label={control.label}
          accessibilityValue={{
            text: (several ? tags.map((tag) => tag.label).join(', ') : shown) || placeholder,
          }}
          // The chips are inside the pressed field, where a screen reader cannot
          // reach their X: the field removes them itself.
          accessibilityActions={
            locked
              ? []
              : tags.map((tag) => ({
                  name: `remove:${tag.value}`,
                  label: `${removeLabel} ${tag.label}`,
                }))
          }
          onAccessibilityAction={(event) => {
            const { actionName } = event.nativeEvent;
            if (actionName.startsWith('remove:')) remove(actionName.slice('remove:'.length));
          }}
          accessibilityHint={control.hint}
          aria-expanded={open}
          onPress={() => {
            Keyboard.dismiss();
            if (!readOnly) setOpen(true);
          }}
          className={tags.length > 0 ? 'rounded-control-sm px-[5px] py-[3px]' : undefined}
          ringClassName={tags.length > 0 ? 'rounded-control-sm' : undefined}
        >
          <View className="min-w-0 flex-1 flex-row flex-wrap items-center gap-1">
            <LayoutAnimationConfig skipEntering>
              {tags.map((tag) => (
                <TagChip
                  key={tag.value}
                  label={tag.label}
                  leading={tag.leading}
                  size={size}
                  disabled={disabled}
                  removeLabel={removeLabel}
                  onRemove={locked ? undefined : () => remove(tag.value)}
                />
              ))}
            </LayoutAnimationConfig>
            {tags.length === 0 ? (
              <Text
                numberOfLines={1}
                size={fieldTextSizes[size]}
                tone={disabled ? 'disabled' : shown ? 'default' : 'muted'}
              >
                {shown || placeholder}
              </Text>
            ) : null}
          </View>
          <LoadingLine loading={loading} label={loadingLabel} />
        </FieldBox>
        <BottomPanel
          open={listed}
          onOpenChange={(next) => (next ? setOpen(true) : leave())}
          height="85%"
          contentClassName={cn('px-2', popupClassName)}
          header={
            <View className="mb-1 h-11 flex-row items-center rounded-control bg-surface-inset px-4">
              <Input
                disableFullscreenUI
                ref={search}
                {...inputProps}
                // Uncontrolled: the sheet draws it a frame behind, which would
                // move the caret about.
                value={undefined}
                // The name of the one pick is not a search.
                defaultValue={several || typed ? text : ''}
                placeholder={String(placeholder)}
                placeholderTextColor={muted}
                selectionColor={accent}
                cursorColor={accent}
                className="h-11 min-w-0 flex-1 p-0 font-sans text-text web:outline-none"
                style={{ fontSize: textStyles['body-md'].fontSize, includeFontPadding: false }}
              />
              <LoadingLine loading={loading} label="" />
            </View>
          }
        >
          {list}
        </BottomPanel>
      </FieldFrame>
    );
  }

  return (
    <FieldFrame
      className={className}
      label={label}
      helper={helper}
      error={error}
      disabled={disabled}
    >
      <View ref={anchor} collapsable={false}>
        <TagField
          size={size}
          tags={tags}
          onRemove={remove}
          removeLabel={removeLabel}
          focused={focused}
          invalid={control.invalid}
          disabled={disabled}
          readOnly={readOnly}
          loading={loading}
          loadingLabel={loadingLabel}
          inputRef={input}
          inputProps={{
            ...inputProps,
            placeholder,
            onFocus: (event) => {
              setFocused(true);
              setOpen(true);
              onFocus?.(event);
            },
            onBlur: (event) => {
              setFocused(false);
              leave();
              onBlur?.(event);
            },
          }}
        />
      </View>
      <FloatingPopup
        open={listed}
        onClose={() => {
          setOpen(false);
          input.current?.blur();
        }}
        anchor={anchor}
        className={popupClassName}
      >
        {list}
      </FloatingPopup>
    </FieldFrame>
  );
}
