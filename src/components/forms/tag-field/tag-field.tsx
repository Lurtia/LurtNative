import { BottomSheetTextInput, useBottomSheetInternal } from '@gorhom/bottom-sheet';
import type { ComponentRef, ReactNode, RefObject } from 'react';
import { Platform, TextInput, View, type TextInputProps } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { textStyles } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { FieldBox } from '../field/field-box';
import { fieldSizes, type FieldSize } from '../field/field-styles';
import { LoadingLine } from '../field/loading-line';
import { chipHeights, TagChip } from './tag-chip';

const SheetInput = withUniwind(BottomSheetTextInput) as unknown as typeof TextInput;

export interface FieldTag {
  value: string;
  label: string;
  leading?: ReactNode;
}

const boxes: Record<FieldSize, { box: string; ring: string }> = {
  sm: {
    box: 'min-h-11 py-[3px] rounded-control-sm web:pointer-fine:min-h-8',
    ring: 'rounded-control-sm',
  },
  md: {
    box: 'min-h-11 py-[5px] rounded-control-md web:pointer-fine:min-h-10',
    ring: 'rounded-control-md',
  },
  lg: { box: 'min-h-12 py-[7px] rounded-control-lg', ring: 'rounded-control-lg' },
};
const sides: Record<FieldSize, string> = { sm: 'px-[5px]', md: 'px-[7px]', lg: 'px-[9px]' };
const textIndent: Record<FieldSize, string> = { sm: 'ps-2', md: 'ps-2.5', lg: 'ps-3' };

export interface TagFieldProps {
  size: FieldSize;
  tags: FieldTag[];
  onRemove: (value: string) => void;
  removeLabel: string;
  focused: boolean;
  invalid: boolean;
  disabled: boolean;
  readOnly: boolean;
  loading: boolean;
  loadingLabel: string;
  inputRef: RefObject<ComponentRef<typeof TextInput> | null>;
  inputProps: TextInputProps;
  /** After the tags and the input, such as a chevron. */
  end?: ReactNode;
}

/** The pill of a field that holds several values: chips, then what is typed. */
export function TagField({
  size,
  tags,
  onRemove,
  removeLabel,
  focused,
  invalid,
  disabled,
  readOnly,
  loading,
  loadingLabel,
  inputRef,
  inputProps: { placeholder, onKeyPress, ...inputProps },
  end,
}: TagFieldProps) {
  const inSheet = useBottomSheetInternal(true) !== null;
  const muted = useColor(disabled ? 'disabled-text' : 'text-muted');
  const accent = useColor('accent');
  const Input = inSheet && Platform.OS !== 'web' ? SheetInput : TextInput;
  const text = textStyles[fieldSizes[size].text];

  return (
    <FieldBox
      size={size}
      focused={focused}
      invalid={invalid}
      disabled={disabled}
      accessible={false}
      onPress={() => inputRef.current?.focus()}
      className={cn('gap-0 px-0', boxes[size].box, sides[size])}
      ringClassName={boxes[size].ring}
    >
      <View className="min-w-0 flex-1">
        {/* A new row opens and closes smoothly. */}
        <AutoHeight>
          <View className="flex-row flex-wrap items-center gap-1">
            <LayoutAnimationConfig skipEntering>
              {tags.map((tag) => (
                <TagChip
                  key={tag.value}
                  label={tag.label}
                  leading={tag.leading}
                  size={size}
                  disabled={disabled}
                  removeLabel={removeLabel}
                  onRemove={disabled || readOnly ? undefined : () => onRemove(tag.value)}
                />
              ))}
            </LayoutAnimationConfig>
            <View className={cn('min-w-20 flex-1 justify-center', chipHeights[size])}>
              <Input
                disableFullscreenUI
                ref={inputRef}
                {...inputProps}
                editable={!disabled && !readOnly}
                placeholder={tags.length > 0 ? undefined : placeholder}
                placeholderTextColor={muted}
                selectionColor={accent}
                cursorColor={accent}
                onKeyPress={onKeyPress}
                className={cn(
                  'h-full p-0 font-sans web:outline-none',
                  tags.length === 0 && textIndent[size],
                  disabled ? 'text-disabled-text' : 'text-text',
                )}
                style={[{ fontSize: text.fontSize, includeFontPadding: false }, inputProps.style]}
              />
            </View>
          </View>
        </AutoHeight>
      </View>
      {end}
      <LoadingLine loading={loading} label={loadingLabel} />
    </FieldBox>
  );
}
