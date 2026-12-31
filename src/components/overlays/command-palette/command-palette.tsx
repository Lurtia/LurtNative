import Search from 'lucide-react-native/icons/search';
import X from 'lucide-react-native/icons/x';
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ComponentRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  AccessibilityInfo,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Keyframe,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { bezier, fade, layout, moveTransition } from '../../../lib/motion';
import { useKeyboardHeight } from '../../../lib/use-keyboard-height';
import { durations, textStyles } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { LoadingLine } from '../../forms/field/loading-line';
import { matches } from '../../forms/select/options';
import { Text } from '../../typography/text';
import { afterClose } from '../shared/after-close';
import { Backdrop } from '../shared/backdrop';
import { OverlayModal, useOpenProgress } from '../shared/overlay-modal';
import { Toggle, useDisclosure } from '../shared/toggle';
import {
  CommandList,
  toCommandSections,
  type CommandPaletteCommand,
  type CommandPaletteCommands,
  type CommandSection,
} from './command-list';

/** A list of commands of its own, that a command leads to. */
export interface CommandPaletteStep {
  /** What a command's `step` and `path` name it by. */
  value: string;
  /** Says where the palette is, in the chip beside the search field. */
  label: string;
  commands: CommandPaletteCommands;
  /** The text of the empty search field in this step. @default the palette's `placeholder` */
  placeholder?: string;
  /** As the palette's `filter`, for this step. @default the palette's `filter` */
  filter?: ((command: CommandPaletteCommand, query: string) => boolean) | null;
}

export interface CommandPaletteProps {
  /**
   * The commands, or groups of commands with a heading. While `loading`, keep
   * passing those of the last search until the next ones arrive.
   */
  commands: CommandPaletteCommands;
  /** The steps that commands lead to. */
  steps?: readonly CommandPaletteStep[];
  /** The steps the palette has gone through, the one it shows last. Empty is `commands`. */
  path?: readonly string[];
  /** The path each time the palette opens. @default [] */
  defaultPath?: readonly string[];
  /** Called with the new path as a command is run or a step is left. */
  onPathChange?: (path: string[]) => void;
  /** The name of the button that goes back a step. @default (step) => `${step}, back` */
  backLabel?: (step: string) => string;
  /** Marks what the typed text matched in labels and descriptions. @default true */
  highlightMatches?: boolean;
  /** Called with the command that is run, after its own `onSelect`. */
  onSelect?: (command: CommandPaletteCommand) => void;
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The text in the search field. */
  query?: string;
  /** The text each time the palette opens. @default '' */
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** An element that opens the palette, such as a `Button`. */
  trigger?: ReactElement;
  /**
   * Whether the typed text keeps a command. By default its label or one of its
   * keywords contains the text, whatever the case and accents. Pass `null` where
   * `commands` already are the results of a search, such as one on a server.
   */
  filter?: ((command: CommandPaletteCommand, query: string) => boolean) | null;
  /** Results are on the way: a line runs along the search field. @default false */
  loading?: boolean;
  /** Told to screen readers when loading starts. @default 'Loading' */
  loadingLabel?: string;
  /** The name of the dialog and of the list. @default 'Command palette' */
  label?: string;
  /** The text of the empty search field, and its name. @default 'Type a command or search…' */
  placeholder?: string;
  /** The title when nothing matches. @default (query) => `No results for “${query}”` */
  emptyTitle?: (query: string) => string;
  /** The line under it, shown once something is typed. @default 'Try a shorter word.' */
  emptyDescription?: ReactNode;
  /** Shown while loading with no result to show yet. @default 'Searching…' */
  loadingMessage?: ReactNode;
  /**
   * Tells screen readers how many commands the typed text left.
   * @default (count) => `${count} results`, or '1 result'
   */
  resultsMessage?: (count: number) => string;
  /** The button that closes it: its text on a phone, its name on a tablet. @default 'Cancel' */
  closeLabel?: string;
  /** Merged with the panel's classes. */
  className?: string;
}

const defaultEmptyTitle = (query: string) => (query ? `No results for “${query}”` : 'No results');
const countResults = (count: number) => (count === 1 ? '1 result' : `${count} results`);
const backTo = (step: string) => `${step}, back`;
const noPath: readonly string[] = [];
const chipMotion = fade('quick', 'fast');
const chipLayout = layout('quick');

// A step comes from the side it is on: deeper from the right, back from the left.
function stepMotion(direction: number, reduced: boolean) {
  if (reduced || direction === 0) return fade('quick', 'fast').entering;
  return (
    new Keyframe({
      0: { opacity: 0, transform: [{ translateX: direction * 24 }] },
      100: { opacity: 1, transform: [{ translateX: 0 }], easing: bezier('emphasized') },
    })
      .duration(durations.base)
      // The last list is nearly gone by then, so that the words do not lie on each other.
      .delay(durations.instant)
      .reduceMotion(ReduceMotion.Never)
  );
}

type Controller = ReturnType<typeof usePalette>;

function usePalette({
  commands,
  steps,
  path: pathProp,
  defaultPath = noPath,
  onPathChange,
  onSelect,
  open,
  setOpen,
  query: queryProp,
  defaultQuery = '',
  onQueryChange,
  filter,
  loading = false,
}: CommandPaletteProps & { open: boolean; setOpen: (open: boolean) => void }) {
  const [ownQuery, setOwnQuery] = useState(defaultQuery);
  const [ownPath, setOwnPath] = useState(defaultPath);
  const query = queryProp ?? ownQuery;
  const path = pathProp ?? ownPath;
  const setQuery = (next: string) => {
    if (next === query) return;
    setOwnQuery(next);
    onQueryChange?.(next);
  };
  const setPath = (next: readonly string[]) => {
    setOwnPath(next);
    onPathChange?.([...next]);
  };
  // How deep it was when it opened: there is no going back past that.
  const [start, setStart] = useState({ open, depth: path.length });
  if (start.open !== open) {
    // Each time it opens, it is as the defaults say.
    if (open) {
      setOwnQuery(defaultQuery);
      setOwnPath(defaultPath);
    }
    setStart({ open, depth: open ? (pathProp ?? defaultPath).length : start.depth });
  }
  const step = steps?.find((entry) => entry.value === path.at(-1));
  const canGoBack = step !== undefined && path.length > start.depth;

  // Which way the last step went.
  const depth = step ? path.length : 0;
  const [walk, setWalk] = useState({ depth, direction: 0 });
  if (walk.depth !== depth) setWalk({ depth, direction: depth > walk.depth ? 1 : -1 });
  else if (!open && walk.direction !== 0) setWalk({ depth, direction: 0 });

  // Once it has gone, it is as it was: not inside the fade.
  const reset = useEffectEvent(() => {
    if (query !== defaultQuery) setQuery(defaultQuery);
    if (path.join('\n') !== defaultPath.join('\n')) setPath(defaultPath);
  });
  const [wasOpen, setWasOpen] = useState(false);
  if (open && !wasOpen) setWasOpen(true);
  useEffect(() => {
    if (open || !wasOpen) return;
    const timer = setTimeout(() => {
      setWasOpen(false);
      reset();
    }, durations.base);
    return () => clearTimeout(timer);
  }, [open, wasOpen]);

  const search = query.trim();
  const keep = step?.filter === undefined ? filter : step.filter;
  const kept = (command: CommandPaletteCommand) => {
    if (search === '' || keep === null) return true;
    if (keep) return keep(command, search);
    return [command.label, ...(command.keywords ?? [])].some((text) => matches(text, search));
  };
  const found = toCommandSections(step?.commands ?? commands)
    .map((section) => ({ ...section, commands: section.commands.filter(kept) }))
    .filter((section) => section.commands.length > 0);

  // With nothing new to show yet, the last results of this step stay while it loads.
  const signature = `${step?.value}|${found.flatMap((s) => s.commands.map((c) => c.value)).join()}`;
  const [last, setLast] = useState<{
    signature: string;
    step: string | undefined;
    sections: CommandSection[];
  }>({ signature: '', step: undefined, sections: [] });
  if (!loading && signature !== last.signature) {
    setLast({ signature, step: step?.value, sections: found });
  }
  const sections =
    loading && found.length === 0 && last.step === step?.value ? last.sections : found;

  const goBack = () => {
    setPath(path.slice(0, -1));
    setQuery('');
  };
  const run = (command: CommandPaletteCommand) => {
    const act = () => {
      command.onSelect?.();
      onSelect?.(command);
    };
    if (command.step !== undefined) {
      act();
      setPath([...path, command.step]);
      setQuery('');
    } else if (command.closeOnSelect === false) {
      act();
    } else {
      setOpen(false);
      // It is in a window of its own, which has to be gone before a dialog opens.
      afterClose(true, act);
    }
  };

  return {
    open,
    setOpen,
    query,
    setQuery,
    search,
    step,
    canGoBack,
    goBack,
    run,
    sections,
    walk,
    loading,
  };
}

function Panel({
  palette,
  label = 'Command palette',
  placeholder = 'Type a command or search…',
  backLabel = backTo,
  highlightMatches = true,
  emptyTitle = defaultEmptyTitle,
  emptyDescription = 'Try a shorter word.',
  loadingMessage = 'Searching…',
  loadingLabel = 'Loading',
  resultsMessage = countResults,
  closeLabel = 'Cancel',
  className,
}: CommandPaletteProps & { palette: Controller }) {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const reduced = useReducedMotion();
  const phone = window.width < 640;
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const muted = useColor('text-muted');
  const accent = useColor('accent');
  const progress = useOpenProgress(palette.open);
  const { open, search, step, canGoBack, goBack, sections, loading, walk } = palette;
  const hint = step?.placeholder ?? placeholder;
  const count = sections.reduce((total, section) => total + section.commands.length, 0);
  const title = emptyTitle(search);

  // Once it is drawn, or Android does not bring the keyboard up. Also when it is
  // opened again while on its way out, which keeps it mounted.
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => input.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, [open]);

  const where = step?.label;
  useEffect(() => {
    if (!open || loading) return;
    const said = count === 0 ? title : search ? resultsMessage(count) : where;
    if (said) AccessibilityInfo.announceForAccessibility(said);
  }, [open, loading, count, search, title, where, resultsMessage]);

  const motion = useAnimatedStyle(() => {
    const away = reduced ? 0 : 1 - progress.value;
    return phone
      ? { opacity: progress.value, transform: [{ translateY: away * 24 }, { scale: 1 }] }
      : {
          opacity: progress.value,
          transform: [{ translateY: away * 8 }, { scale: 1 - away * 0.04 }],
        };
  });

  const top = Math.max(insets.top + 16, Math.min(80, window.height * 0.0875));
  const room = window.height - top - Math.max(insets.bottom, keyboard) - 16;

  const chip = canGoBack && step ? step.label : null;
  const field = (
    <View className="h-12 flex-1 flex-row items-center gap-3 rounded-control bg-row ps-4.5 pe-3">
      <Search size={18} color={muted} />
      {chip !== null ? (
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={backLabel(chip)}
          onPress={goBack}
          hitSlop={8}
          entering={chipMotion.entering}
          exiting={chipMotion.exiting}
          layout={chipLayout}
          className="h-7 max-w-40 flex-row items-center gap-1 rounded-control bg-key ps-2.5 pe-2 shadow-soft-1"
        >
          <Text size="xs" weight="medium" tone="muted" numberOfLines={1} className="shrink">
            {chip}
          </Text>
          <X size={14} color={muted} />
        </AnimatedPressable>
      ) : null}
      <Animated.View layout={chipLayout} style={styles.fill}>
        <TextInput
          disableFullscreenUI
          ref={input}
          aria-label={step ? `${step.label}, ${hint}` : placeholder}
          aria-busy={loading}
          placeholder={hint}
          placeholderTextColor={muted}
          selectionColor={accent}
          cursorColor={accent}
          autoCorrect={false}
          returnKeyType="go"
          submitBehavior="submit"
          value={palette.query}
          onChangeText={palette.setQuery}
          onKeyPress={(event) => {
            if (event.nativeEvent.key === 'Backspace' && palette.query === '' && canGoBack) {
              goBack();
            }
          }}
          // Enter runs the first command there is.
          onSubmitEditing={() => {
            const first = sections
              .flatMap((section) => section.commands)
              .find((command) => !command.disabled && !command.unavailable);
            if (first) palette.run(first);
          }}
          className="h-12 p-0 font-sans text-text web:outline-none"
          style={{ fontSize: textStyles['body-lg'].fontSize, includeFontPadding: false }}
        />
      </Animated.View>
      <LoadingLine loading={loading} label={loadingLabel} />
    </View>
  );

  const results = (
    <Animated.View
      // A step brings a list of its own: its rows do not fold in among the last.
      key={step?.value ?? ''}
      entering={walk.direction === 0 ? undefined : stepMotion(walk.direction, reduced)}
      exiting={fade('quick', 'fast').exiting}
    >
      <CommandList
        sections={sections}
        query={search}
        highlight={highlightMatches}
        onRun={palette.run}
        emptyTitle={title}
        emptyDescription={emptyDescription}
        loadingMessage={loadingMessage}
        loading={loading}
      />
    </Animated.View>
  );

  const close = () => palette.setOpen(false);
  const header = (
    <View className="flex-row items-center gap-1 p-3">
      {field}
      {phone ? (
        <Pressable
          accessibilityRole="button"
          onPress={close}
          hitSlop={6}
          className="h-12 justify-center px-2"
        >
          <Text size="lg" weight="medium" tone="accent">
            {closeLabel}
          </Text>
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          onPress={close}
          hitSlop={6}
          className="ms-1 size-9 items-center justify-center rounded-control bg-key shadow-soft-1"
        >
          <X size={16} color={muted} />
        </Pressable>
      )}
    </View>
  );

  if (phone) {
    return (
      <AnimatedView
        testID="command-palette"
        role="dialog"
        aria-label={label}
        className={cn('bg-surface-raised', className)}
        style={[StyleSheet.absoluteFill, { paddingTop: insets.top }, motion]}
      >
        {header}
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{
            paddingBottom: Math.max(insets.bottom, keyboard) + 16,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          }}
        >
          {results}
        </ScrollView>
      </AnimatedView>
    );
  }

  return (
    <>
      <Backdrop progress={progress} onPress={close} />
      <AnimatedView
        pointerEvents="box-none"
        className="items-center"
        style={[StyleSheet.absoluteFill, { paddingTop: top }]}
      >
        <Animated.View
          testID="command-palette"
          role="dialog"
          aria-label={label}
          style={[{ width: Math.min(440, window.width - 32) }, motion]}
        >
          <View className={cn('rounded-xl bg-surface-raised shadow-soft-6', className)}>
            <View className="overflow-hidden rounded-xl">
              {header}
              <AnimatedView
                style={[
                  { maxHeight: Math.max(120, Math.min(480, room - 72)) },
                  moveTransition(['maxHeight'], 'base', reduced),
                ]}
              >
                <ScrollView keyboardShouldPersistTaps="handled" className="grow-0">
                  <AutoHeight>{results}</AutoHeight>
                </ScrollView>
              </AnimatedView>
            </View>
          </View>
        </Animated.View>
      </AnimatedView>
    </>
  );
}

/**
 * Search and run anything: the whole screen on a phone, a dialog near the top on
 * a tablet. Takes the commands as data. Render one of it, near the root of the app.
 */
export function CommandPalette(props: CommandPaletteProps) {
  const { open: openProp, defaultOpen = false, onOpenChange, trigger } = props;
  const state = useDisclosure(openProp, defaultOpen, onOpenChange);
  const palette = usePalette({ ...props, open: state.open, setOpen: state.setOpen });

  return (
    <>
      {trigger ? <Toggle state={state} to render={trigger} /> : null}
      <OverlayModal
        open={state.open}
        // Back leaves a step before it closes the palette.
        onRequestClose={() => (palette.canGoBack ? palette.goBack() : state.setOpen(false))}
      >
        <Panel {...props} palette={palette} />
      </OverlayModal>
    </>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1, minWidth: 0 } });
