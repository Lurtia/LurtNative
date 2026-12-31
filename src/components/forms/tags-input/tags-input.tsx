import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import { AccessibilityInfo, View, type TextInput, type TextInputProps } from 'react-native';

import { cn } from '../../../lib/cn';
import { FloatingPopup } from '../../../lib/floating-popup';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { Text } from '../../typography/text';
import { useFieldControl } from '../field/field-context';
import { fieldHint, FieldFrame, type FieldProps } from '../field/field-frame';
import type { FieldSize } from '../field/field-styles';
import { OptionList } from '../select/option-list';
import { matches } from '../select/options';
import { TagField } from '../tag-field/tag-field';

export interface TagsInputProps
  extends
    Omit<TextInputProps, 'children' | 'editable' | 'value' | 'defaultValue' | 'multiline'>,
    FieldProps {
  /** Goes on the outermost element; other props go on the input. */
  className?: string;
  /** 32, 40 or 48px high while the tags fit on one row. @default 'sm' */
  size?: FieldSize;
  value?: readonly string[];
  /** @default [] */
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  inputValue?: string;
  /** @default '' */
  defaultInputValue?: string;
  onInputValueChange?: (inputValue: string) => void;
  /** What ends a tag as it is typed or pasted. @default /[,;\t\n\r]/ */
  separator?: RegExp;
  /** Return a message to refuse a tag. */
  validate?: (tag: string, tags: readonly string[]) => ReactNode;
  /** Adds what is typed when the field is left. @default true */
  addOnBlur?: boolean;
  /** Read before a tag on its remove button. @default 'Remove' */
  removeLabel?: string;
  /** @default (tag) => `“${tag}” is already on the list.` */
  duplicateMessage?: (tag: string) => string;
  addedMessage?: (tags: string[]) => string;
  removedMessage?: (tags: string[]) => string;
  /** Tags to pick from, in a list under the field. */
  suggestions?: readonly string[];
  /** @default 'Suggestions' */
  suggestionsLabel?: string;
  resultsMessage?: (count: number) => string;
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  popupClassName?: string;
  /** @default false */
  readOnly?: boolean;
  /** @default false */
  disabled?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

const added = (tags: string[]) => `${tags.join(', ')} added`;
const removed = (tags: string[]) => `${tags.join(', ')} removed`;
const duplicate = (tag: string) => `“${tag}” is already on the list.`;
const results = (count: number) => (count === 1 ? '1 suggestion' : `${count} suggestions`);
const none: readonly string[] = [];

/** A field of short words: type one and press return or a comma to add it. */
export function TagsInput({
  className,
  size = 'sm',
  label,
  helper,
  error,
  loading: loadingProp,
  loadingLabel = 'Loading',
  value: valueProp,
  defaultValue = none,
  onValueChange,
  inputValue,
  defaultInputValue = '',
  onInputValueChange,
  separator = /[,;\t\n\r]/,
  validate,
  addOnBlur = true,
  removeLabel = 'Remove',
  duplicateMessage = duplicate,
  addedMessage = added,
  removedMessage = removed,
  suggestions,
  suggestionsLabel = 'Suggestions',
  resultsMessage = results,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  popupClassName,
  readOnly = false,
  disabled: disabledProp = false,
  placeholder = 'Add tags…',
  onFocus,
  onBlur,
  onChangeText,
  onSubmitEditing,
  onKeyPress,
  ref,
  'aria-label': ariaLabel,
  accessibilityLabel,
  accessibilityHint,
  ...props
}: TagsInputProps) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const anchor = useRef<ComponentRef<typeof View>>(null);
  useImperativeHandle(ref, () => input.current!);
  const [tags, setTags] = useControllableState<readonly string[]>(
    valueProp,
    defaultValue,
    onValueChange as (next: readonly string[]) => void,
  );
  const [text, setText] = useControllableState(inputValue, defaultInputValue, onInputValueChange);
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const [focused, setFocused] = useState(false);
  const [refusal, setRefusal] = useState<ReactNode>(null);
  const shownError = present(error) ? error : refusal;
  const control = useFieldControl({
    name: ariaLabel ?? accessibilityLabel ?? readText(label),
    hint: accessibilityHint ?? fieldHint({ helper, error: shownError }),
    invalid: present(shownError),
    disabled: disabledProp,
    loading: loadingProp,
  });
  const { disabled } = control;
  const locked = disabled || readOnly;

  const query = text.trim();
  const found = (suggestions ?? []).filter(
    (entry) => !tags.includes(entry) && (query === '' || matches(entry, query)),
  );
  const listed = open && !locked && found.length > 0;

  useEffect(() => {
    if (listed && query !== '') {
      AccessibilityInfo.announceForAccessibility(resultsMessage(found.length));
    }
  }, [listed, query, found.length, resultsMessage]);

  /** Adds what it can, and leaves what is refused in the input. */
  const add = (entries: string[], rest = '') => {
    let next = [...tags];
    const taken: string[] = [];
    const left: string[] = [];
    let problem: ReactNode = null;
    for (const entry of entries.map((each) => each.trim()).filter(Boolean)) {
      const message = next.includes(entry) ? duplicateMessage(entry) : validate?.(entry, next);
      if (present(message)) {
        problem = message;
        left.push(entry);
      } else {
        next = [...next, entry];
        taken.push(entry);
      }
    }
    if (taken.length) {
      setTags(next);
      AccessibilityInfo.announceForAccessibility(addedMessage(taken));
    }
    setRefusal(problem);
    setText([...left, rest].filter(Boolean).join(', '));
  };

  const remove = (tag: string) => {
    setTags(tags.filter((other) => other !== tag));
    setRefusal(null);
    AccessibilityInfo.announceForAccessibility(removedMessage([tag]));
  };

  return (
    <FieldFrame
      className={className}
      label={label}
      helper={helper}
      error={shownError}
      disabled={disabled}
    >
      <View ref={anchor} collapsable={false}>
        <TagField
          size={size}
          tags={tags.map((tag) => ({ value: tag, label: tag }))}
          onRemove={remove}
          removeLabel={removeLabel}
          focused={focused}
          invalid={control.invalid}
          disabled={disabled}
          readOnly={readOnly}
          loading={control.loading}
          loadingLabel={loadingLabel}
          inputRef={input}
          inputProps={{
            autoCapitalize: 'none',
            autoCorrect: false,
            submitBehavior: 'submit',
            returnKeyType: 'done',
            ...props,
            value: text,
            placeholder,
            'aria-label': control.label,
            'aria-disabled': disabled,
            'aria-busy': control.loading,
            accessibilityHint: control.hint,
            onChangeText: (next) => {
              onChangeText?.(next);
              setRefusal(null);
              if (suggestions) setOpen(true);
              const parts = next.split(separator);
              if (parts.length === 1) {
                setText(next);
                return;
              }
              // Pasted all at once, the last one is a tag too.
              const pasted = next.length - text.length > 1;
              add(pasted ? parts : parts.slice(0, -1), pasted ? '' : parts.at(-1));
            },
            onSubmitEditing: (event) => {
              onSubmitEditing?.(event);
              add([text]);
            },
            onKeyPress: (event) => {
              onKeyPress?.(event);
              if (event.nativeEvent.key !== 'Backspace' || text !== '' || locked) return;
              const last = tags.at(-1);
              if (last !== undefined) remove(last);
            },
            onFocus: (event) => {
              setFocused(true);
              if (suggestions) setOpen(true);
              onFocus?.(event);
            },
            onBlur: (event) => {
              setFocused(false);
              setOpen(false);
              if (addOnBlur && query !== '' && !locked) add([text]);
              onBlur?.(event);
            },
          }}
        />
      </View>
      {suggestions ? (
        <FloatingPopup
          open={listed}
          onClose={() => {
            setOpen(false);
            input.current?.blur();
          }}
          anchor={anchor}
          className={popupClassName}
        >
          <Text
            size="2xs"
            tone="muted"
            accessibilityRole="header"
            className={cn('px-4 pt-2 pb-1.5 text-overline-sm uppercase')}
          >
            {suggestionsLabel}
          </Text>
          <OptionList
            sections={[
              { label: undefined, options: found.map((entry) => ({ value: entry, label: entry })) },
            ]}
            selected={[]}
            multiple
            checks
            // Each row adds a tag: it is not a choice that stays checked.
            plain
            rich={false}
            emptyMessage={null}
            onPick={(tag) => add([tag])}
          />
        </FloatingPopup>
      ) : null}
    </FieldFrame>
  );
}
