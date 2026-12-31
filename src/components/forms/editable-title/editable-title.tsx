import { BottomSheetTextInput, useBottomSheetInternal } from '@gorhom/bottom-sheet';
import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type Ref,
} from 'react';
import { Platform, Text, TextInput, View, type TextInputProps } from 'react-native';
import { withUniwind } from 'uniwind';

import { AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { stateTransition } from '../../../lib/motion';
import { useControllableState } from '../../../lib/use-controllable-state';
import { useColor } from '../../../theme/use-theme';
import type { HeadingLevel } from '../../typography/text/heading';
import { headingVariants } from '../../typography/text/text-variants';

const SheetInput = withUniwind(BottomSheetTextInput) as unknown as typeof TextInput;

/** A title is one line of text, however many it takes to show it. */
const oneLine = (text: string) => text.replace(/[\r\n]+/g, ' ');

/** Besides these, takes every prop of React Native's `TextInput`. */
export interface EditableTitleProps extends Omit<
  TextInputProps,
  'children' | 'value' | 'defaultValue' | 'multiline' | 'editable'
> {
  /** Goes on the outermost element; other props go on the input. */
  className?: string;
  /** The title, controlled. Set it in `onValueChange` at once, or the old one shows until you do. */
  value?: string;
  /** @default '' */
  defaultValue?: string;
  /**
   * Called with a new title, trimmed, when an edit is saved: on the done key, on
   * leaving the field, and when it is removed while being edited. Never called
   * with an empty title or with the one it already has.
   */
  onValueChange?: (value: string) => void;
  /** The text style. @default 'h1' */
  level?: HeadingLevel;
  /** @default false */
  disabled?: boolean;
  /** @default false */
  readOnly?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/**
 * A title that is edited where it stands. The done key or leaving it saves.
 *
 * Give it a `key` of what it titles, so that an unsaved edit of one record is
 * never saved onto the next.
 */
export function EditableTitle({
  className,
  value: valueProp,
  defaultValue = '',
  onValueChange,
  level = 'h1',
  disabled = false,
  readOnly = false,
  placeholder,
  onChangeText,
  onFocus,
  onBlur,
  onSubmitEditing,
  onPressIn,
  onPressOut,
  style,
  ref,
  'aria-label': ariaLabel = 'Title',
  ...props
}: EditableTitleProps) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useImperativeHandle(ref, () => input.current!);
  const [value, setValue] = useControllableState(valueProp, defaultValue, onValueChange);
  // What has been typed and not saved; null while nothing has.
  const [draft, setDraft] = useState<string | null>(null);
  // The same, at once: a submit and the blur after it must not save twice.
  const typed = useRef<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const inSheet = useBottomSheetInternal(true) !== null;
  const Input = inSheet && Platform.OS !== 'web' ? SheetInput : TextInput;
  const faint = useColor(disabled ? 'disabled-text' : 'text-subtle');
  const accent = useColor('accent');
  const locked = disabled || readOnly;
  const shown = oneLine(draft ?? value);
  // What the field and its copy that sizes it must share, or they wrap apart.
  const look = cn(headingVariants({ level }), 'w-full px-3.5 py-0.5');

  const commit = () => {
    const next = typed.current?.trim();
    typed.current = null;
    setDraft(null);
    if (!next || next === value.trim() || locked) return;
    setValue(next);
  };

  // For the field that goes while it is being edited, which may see no blur.
  const latest = useRef(commit);
  useLayoutEffect(() => {
    latest.current = commit;
  });
  useEffect(() => () => latest.current(), []);

  return (
    <AnimatedView
      className={cn(
        'w-full rounded-control-lg border-2',
        focused ? 'border-accent' : 'border-transparent',
        pressed && !focused && !locked ? 'bg-surface-hover' : 'bg-transparent',
        className,
      )}
      style={stateTransition(['borderColor', 'backgroundColor'], pressed)}
    >
      <AutoHeight>
        {/*
          Sizes the field to its text: an input does not measure itself again
          when the app changes what is in it.
        */}
        <View>
          <Text
            aria-hidden
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            className={cn(look, 'opacity-0')}
            style={[{ includeFontPadding: false }, style]}
          >
            {/* The space of no width keeps a line under an empty title. */}
            {shown || placeholder}
            {'\u200b'}
          </Text>
          <Input
            disableFullscreenUI
            {...props}
            ref={input}
            accessibilityRole="header"
            aria-label={ariaLabel}
            aria-disabled={disabled}
            multiline
            scrollEnabled={false}
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            editable={!locked}
            value={shown}
            placeholder={placeholder}
            placeholderTextColor={faint}
            selectionColor={accent}
            onChangeText={(text) => {
              const next = oneLine(text);
              typed.current = next;
              setDraft(next);
              onChangeText?.(next);
            }}
            onSubmitEditing={(event) => {
              commit();
              onSubmitEditing?.(event);
            }}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              commit();
              onBlur?.(event);
            }}
            onPressIn={(event) => {
              setPressed(true);
              onPressIn?.(event);
            }}
            onPressOut={(event) => {
              setPressed(false);
              onPressOut?.(event);
            }}
            className={cn(
              look,
              'absolute inset-0 web:outline-none',
              disabled && 'text-disabled-text',
            )}
            style={[{ includeFontPadding: false, textAlignVertical: 'top' }, style]}
          />
        </View>
      </AutoHeight>
    </AnimatedView>
  );
}
