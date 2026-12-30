import { BottomSheetTextInput, useBottomSheetInternal } from '@gorhom/bottom-sheet';
import { Search, X } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  Text as NativeText,
  TextInput,
  View,
  type ViewProps,
} from 'react-native';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import { withUniwind } from 'uniwind';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, stateTransition } from '../../../lib/motion';
import { useAnnouncement } from '../../../lib/use-announcement';
import { textStyles } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import { defaultEmojis, type Emoji } from './emojis';
import { search } from './search';

const SheetInput = withUniwind(BottomSheetTextInput) as unknown as typeof TextInput;

/** What an `EmojiPicker` says. Each one given replaces the English one. */
export interface EmojiPickerLabels {
  /** Names the search field. */
  search: string;
  placeholder: string;
  /** Names the button that empties the search. */
  clear: string;
  /** Names the grid of emoji. */
  grid: string;
  /** Shown when the search finds none. */
  empty: string;
  /** Said to a screen reader as the search changes what is found. */
  found: (count: number) => string;
}

const english: EmojiPickerLabels = {
  search: 'Search emoji',
  placeholder: 'Search or paste',
  clear: 'Clear search',
  grid: 'Emoji',
  empty: 'No emoji found',
  found: (count) => (count === 1 ? '1 emoji found' : `${count} emoji found`),
};

export interface EmojiPickerProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** Called with the emoji that is picked. */
  onSelect?: (emoji: string) => void;
  /**
   * The emoji to choose from, in the order they are shown.
   * @default a set of 63 common ones
   */
  emojis?: readonly Emoji[];
  /** Replaces what the picker says, such as in another language. */
  labels?: Partial<EmojiPickerLabels>;
}

const columns = 7;
const motion = fade('quick', 'fast');

function Cell({
  entry,
  onSelect,
}: {
  entry: Emoji;
  onSelect?: ((emoji: string) => void) | undefined;
}) {
  const [pressed, setPressed] = useState(false);
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={entry.name}
      onPress={() => onSelect?.(entry.emoji)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      className={cn(
        'h-11 flex-1 items-center justify-center rounded-lg web:cursor-pointer web:outline-none',
        pressed ? 'bg-surface-pressed' : 'bg-transparent',
      )}
      style={stateTransition(['backgroundColor'], pressed)}
    >
      <NativeText allowFontScaling={false} className="text-text" style={{ fontSize: 22 }}>
        {entry.emoji}
      </NativeText>
    </AnimatedPressable>
  );
}

/**
 * A grid of emoji under a field that searches them, or takes any other emoji
 * typed or pasted into it. It keeps its size whatever it finds. Put it in a
 * `Sheet` to open it from a button.
 */
export function EmojiPicker({
  onSelect,
  emojis = defaultEmojis,
  labels,
  className,
  ...props
}: EmojiPickerProps) {
  const text = { ...english, ...labels };
  const [query, setQuery] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const inSheet = useBottomSheetInternal(true) !== null;
  const muted = useColor('text-muted');
  const accent = useColor('accent');
  const found = search(emojis, query);
  const key = found.map((entry) => entry.emoji).join(' ');
  // The grid the picker opens with is just there; what a search brings fades in.
  const [first] = useState(key);
  const [searched, setSearched] = useState(false);
  if (!searched && key !== first) setSearched(true);
  useAnnouncement(query.trim() !== '', text.found(found.length));

  const rows: (readonly Emoji[])[] = [];
  for (let start = 0; start < found.length; start += columns) {
    rows.push(found.slice(start, start + columns));
  }
  const Input = inSheet && Platform.OS !== 'web' ? SheetInput : TextInput;
  // On Android the drag of a Sheet takes a swipe over a plain scroll view.
  const Grid = inSheet && Platform.OS === 'android' ? GestureScrollView : ScrollView;

  return (
    <View {...props} className={cn('w-72 max-w-full gap-2', className)}>
      <View className="h-11 flex-row items-center gap-2 rounded-control bg-surface-inset ps-4">
        <Search size={16} color={muted} />
        <Input
          ref={input}
          aria-label={text.search}
          placeholder={text.placeholder}
          placeholderTextColor={muted}
          selectionColor={accent}
          cursorColor={accent}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          onChangeText={setQuery}
          onSubmitEditing={() => {
            if (query.trim() && found[0]) onSelect?.(found[0].emoji);
          }}
          className="h-11 min-w-0 flex-1 p-0 font-sans text-text web:outline-none"
          style={{ fontSize: textStyles['body-md'].fontSize, includeFontPadding: false }}
        />
        <View className="size-11 items-center justify-center">
          {query ? (
            <AnimatedView entering={motion.entering} exiting={motion.exiting}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={text.clear}
                className="size-11 items-center justify-center web:cursor-pointer"
                onPress={() => {
                  input.current?.clear();
                  setQuery('');
                }}
              >
                <X size={16} color={muted} />
              </Pressable>
            </AnimatedView>
          ) : null}
        </View>
      </View>
      {/* A height of its own: a search changes what is in it, not its size. */}
      <View className="h-50">
        <AnimatedView
          key={key}
          entering={searched ? motion.entering : undefined}
          exiting={motion.exiting}
          className="absolute inset-0"
        >
          <Grid
            aria-label={text.grid}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="gap-0.5 py-1"
          >
            {found.length === 0 ? (
              <Text size="sm" tone="muted" className="py-6 text-center">
                {text.empty}
              </Text>
            ) : (
              rows.map((row) => (
                <View key={row[0]!.emoji} className="flex-row">
                  {row.map((entry) => (
                    <Cell key={entry.emoji} entry={entry} onSelect={onSelect} />
                  ))}
                  {Array.from({ length: columns - row.length }, (_, index) => (
                    <View key={index} className="flex-1" />
                  ))}
                </View>
              ))
            )}
          </Grid>
        </AnimatedView>
      </View>
    </View>
  );
}
