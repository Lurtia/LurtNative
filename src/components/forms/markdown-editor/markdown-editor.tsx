import { BottomSheetTextInput, useBottomSheetInternal } from '@gorhom/bottom-sheet';
import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { withUniwind } from 'uniwind';

import { AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import type { PickFiles } from '../../../lib/files';
import { GrowBox } from '../../../lib/grow-box';
import { fade, stateTransition } from '../../../lib/motion';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { useOneAtATime } from '../../../lib/use-one-at-a-time';
import { durations, textStyles } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import { Tab, Tabs, TabsList } from '../../navigation/tabs';
import { icons, menuCommands, type BlockFormat, type MenuCommand } from '../editor/commands';
import { defaultEditorLabels, type EditorLabels } from '../editor/labels';
import { fileMarkdown, mentionMarkdown } from '../editor/markdown-syntax';
import { SuggestionMenu } from '../editor/suggestion-menu';
import { EditorToolbar, type ToolbarItem } from '../editor/toolbar';
import { triggerAt, type Trigger } from '../editor/triggers';
import type { EditorCommand, EditorMention, EditorTrigger, EditorUpload } from '../editor/types';
import { useSuggestions } from '../editor/use-suggestions';
import { UploadList, useUploads } from '../editor/use-uploads';
import { fieldHint, FieldFrame, type FieldProps } from '../field/field-frame';
import { changeOf, rewrite, taken } from './change';
import {
  applyEdit,
  formatBlock,
  insertLink,
  insertParagraph,
  insertText,
  mapOffset,
  replaceQuery,
  toggleWrap,
  type Edit,
  type Selection,
} from './editing';

const SheetInput = withUniwind(BottomSheetTextInput) as unknown as typeof TextInput;

export type MarkdownEditorMode = 'write' | 'preview';

/** What the editor can be told to do from outside, through `actionsRef`. */
export interface MarkdownEditorActions {
  /**
   * Opens your file picker, as the attach button does. Does nothing without
   * `onUpload` and `onPickFiles`, or while the editor is disabled or read only.
   */
  openFilePicker: () => void;
}

/**
 * Besides these, takes the props of a `TextInput`, which go on the input.
 * Without a `label`, give it an `aria-label`.
 */
export interface MarkdownEditorProps
  extends
    Omit<
      TextInputProps,
      | 'children'
      | 'style'
      | 'value'
      | 'defaultValue'
      | 'multiline'
      | 'editable'
      | 'numberOfLines'
      | 'onChangeText'
    >,
    Pick<FieldProps, 'label' | 'helper' | 'error'> {
  /** Goes on the outermost element. */
  className?: string;
  /** Goes on the outermost element. */
  style?: StyleProp<ViewStyle>;
  /** The Markdown. */
  value?: string;
  /** The text at first. @default '' */
  defaultValue?: string;
  /** Called with the new text as it changes. */
  onValueChange?: (value: string) => void;
  /** Who `@` offers. */
  mentions?: readonly EditorMention[];
  /**
   * Called with what is typed after `@`, and with `null` when the list closes,
   * to search for mentions elsewhere.
   */
  onMentionQueryChange?: (query: string | null) => void;
  /**
   * Whether `mentions` are matched against what is typed. Turn it off when they
   * are already the results of a search.
   * @default true
   */
  filterMentions?: boolean;
  /** Shows that mentions are still on their way. @default false */
  mentionsLoading?: boolean;
  /**
   * Your own commands of the `/` menu, after the built-in ones. `false` turns
   * the menu off, and `/` is then plain text.
   */
  commands?: readonly EditorCommand[] | false;
  /**
   * Lists of your own that a character opens, such as `#` for issues or `:` for
   * emoji.
   */
  triggers?: readonly EditorTrigger[];
  /** To act on the editor from outside, such as with an attach button of your own. */
  actionsRef?: Ref<MarkdownEditorActions>;
  /** Sends a file. With it, and `onPickFiles`, files can be attached. */
  onUpload?: EditorUpload;
  /**
   * Opens your file or image picker and answers with what was picked. Lurt
   * brings no picker of its own.
   */
  onPickFiles?: PickFiles;
  /** Which files are taken, as on the web's `<input type="file">`. */
  accept?: string;
  /** Called as the first upload starts and as the last one ends. */
  onUploadingChange?: (uploading: boolean) => void;
  /**
   * Draws the text for the Preview tab, such as with `Markdown` from
   * `@lurtia/lurt-native/markdown`. Without it there are no tabs.
   */
  renderPreview?: (value: string) => ReactNode;
  /** Which tab is open. */
  mode?: MarkdownEditorMode;
  /** @default 'write' */
  defaultMode?: MarkdownEditorMode;
  onModeChange?: (mode: MarkdownEditorMode) => void;
  /** Shows the formatting buttons. `/` works without them. @default true */
  toolbar?: boolean;
  /** The height of the empty editor, in lines. @default 4 */
  minRows?: number;
  /** How many lines it grows to before it scrolls. @default 16 */
  maxRows?: number;
  /** @default false */
  disabled?: boolean;
  /** @default false */
  readOnly?: boolean;
  /** The built-in words, for translation. */
  labels?: Partial<EditorLabels>;
  /** The text input. */
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

const noMentions: readonly EditorMention[] = [];
const noCommands: readonly EditorCommand[] = [];
const appear = fade('quick', 'fast');

const lineHeight = textStyles['body-md'].lineHeight;
/** The 10px above and below the text. */
const around = 20;
const toolbarHeight = 46;
/** What the inline formats of the toolbar wrap the selection in. */
const markers: Record<string, string> = {
  bold: '**',
  italic: '_',
  strikethrough: '~~',
  code: '`',
};

/**
 * A Markdown editor: a text input with a formatting toolbar, `/` commands, `@`
 * mentions, lists of your own, uploads and a preview. The value is the Markdown
 * as typed. A return in a list continues it, and an address pasted over a
 * selection links it.
 */
export function MarkdownEditor({
  className,
  style,
  label,
  helper,
  error,
  value: valueProp,
  defaultValue = '',
  onValueChange,
  mentions = noMentions,
  onMentionQueryChange,
  filterMentions = true,
  mentionsLoading = false,
  commands: commandsProp = noCommands,
  triggers,
  actionsRef,
  onUpload,
  onPickFiles,
  accept,
  onUploadingChange,
  renderPreview,
  mode: modeProp,
  defaultMode = 'write',
  onModeChange,
  toolbar = true,
  minRows = 4,
  maxRows = 16,
  disabled = false,
  readOnly = false,
  labels: labelsProp,
  placeholder,
  ref,
  onFocus,
  onBlur,
  onSelectionChange,
  'aria-label': ariaLabel,
  ...props
}: MarkdownEditorProps) {
  const labels = useMemo(() => ({ ...defaultEditorLabels, ...labelsProp }), [labelsProp]);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useImperativeHandle(ref, () => input.current!);
  const inSheet = useBottomSheetInternal(true) !== null;
  const Input = inSheet && Platform.OS !== 'web' ? SheetInput : TextInput;
  const accent = useColor('accent');
  const muted = useColor(disabled ? 'disabled-text' : 'text-muted');

  const [value, setValue] = useControllableState(valueProp, defaultValue, onValueChange);
  const [mode, setMode] = useControllableState<MarkdownEditorMode>(
    modeProp,
    defaultMode,
    onModeChange,
  );
  const shownMode = renderPreview ? mode : 'write';
  const writing = shownMode === 'write';
  const editable = !disabled && !readOnly;
  const [focused, setFocused] = useState(false);

  // What is being typed that opens a list, found in the text and the caret.
  const [trigger, setTrigger] = useState<Trigger | null>(null);
  const kinds = {
    mention: mentions.length > 0 || Boolean(onMentionQueryChange),
    command: commandsProp !== false,
    custom: triggers,
  };

  // The text and the selection as they are now, ahead of the next render.
  const text = useRef(value);
  const selection = useRef<Selection>({ start: value.length, end: value.length });
  // The selection to set once the input holds the text it belongs to.
  const wanted = useRef<Selection | null>(null);
  // How many edits there have been, and how many of them this render knows of.
  const edits = useRef(0);
  const [edited, setEdited] = useState(0);
  const emit = (next: string) => {
    edits.current += 1;
    setEdited(edits.current);
    setValue(next);
  };

  /**
   * `typed`: the text changed at the caret. A caret that only moves closes or
   * narrows a list but opens none: the return after "see /table" is a new line.
   */
  const refresh = (typed: boolean) => {
    const { start, end } = selection.current;
    const found = start === end && editable ? triggerAt(text.current, start, kinds) : null;
    setTrigger((before) => {
      const same =
        found &&
        before?.kind === found.kind &&
        before.start === found.start &&
        before.character === found.character;
      if (!found || (!typed && !same)) return null;
      return same && before.query === found.query ? before : found;
    });
  };

  const apply = (edit: Edit) => {
    text.current = applyEdit(text.current, edit);
    selection.current = edit.selection;
    wanted.current = edit.selection;
    emit(text.current);
    refresh(true);
  };
  useEffect(() => {
    const next = wanted.current;
    if (!next) return;
    wanted.current = null;
    input.current?.setSelection?.(next.start, next.end);
  });

  // A value replaced from outside, or kept by a parent that refused an edit: the
  // caret stays with its text.
  useLayoutEffect(() => {
    // Typed on since this was drawn: its value is the editor's own, a key behind.
    if (edited !== edits.current || value === text.current) return;
    const { start, end } = selection.current;
    const from = mapOffset(text.current, value, start);
    selection.current = { start: from, end: Math.max(from, mapOffset(text.current, value, end)) };
    text.current = value;
    // A caret still waiting belongs to the edit that was not taken.
    wanted.current = null;
    setTrigger(null);
  }, [value, edited]);

  const change = (next: string) => {
    const before = text.current;
    if (next === before) return;
    const made = changeOf(before, next, selection.current);
    const instead = rewrite(before, made);
    if (instead) return apply(instead);
    const result = taken(before, made);
    // A correction of the keyboard may change more than the diff says.
    text.current = next;
    selection.current = result.selection;
    // A caret still waiting to be set belongs to a text that was typed over.
    wanted.current = null;
    emit(next);
    refresh(true);
  };

  // A selection may be reported before or after the text it belongs to.
  const moved = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(moved.current), []);
  const latestRefresh = useRef(refresh);
  useLayoutEffect(() => {
    latestRefresh.current = refresh;
  });

  /** An edit of the selection as it is now, from a button. */
  const format = (edit: (value: string, at: Selection) => Edit | null) => {
    if (!editable) return;
    input.current?.focus();
    const made = edit(text.current, selection.current);
    if (made) apply(made);
  };

  const uploads = useUploads({
    onUpload: editable ? onUpload : undefined,
    accept,
    onUploadingChange,
    onUploaded: (result, file) => {
      const { start, end } = selection.current;
      const edit = insertParagraph(text.current, end, fileMarkdown(result, file));
      // Someone typing on keeps their place.
      const shift = (at: number) => (at < edit.start ? at : at + edit.insert.length);
      const keep = input.current?.isFocused()
        ? { start: shift(start), end: shift(end) }
        : edit.selection;
      apply({ ...edit, selection: keep });
      // An `@` or `/` before the file opens nothing.
      setTrigger(null);
    },
  });

  const takesFiles = Boolean(onUpload && onPickFiles) && editable;
  const oneAtATime = useOneAtATime();
  const pickFiles = async () => {
    if (!takesFiles) return;
    const files = await oneAtATime(() => onPickFiles!({ accept, multiple: true }));
    if (files?.length) uploads.add(files);
  };
  useImperativeHandle(actionsRef, () => ({ openFilePicker: () => void pickFiles() }));

  /** Types a character that opens a list, apart from the word before it. */
  const openList = (character: '@' | '/') => {
    format((current, at) => {
      const before = current[at.start - 1];
      const space = before && !/\s/.test(before) ? ' ' : '';
      return insertText(at, `${space}${character}`);
    });
  };

  const commands = useMemo(
    () =>
      commandsProp === false
        ? []
        : menuCommands(labels, commandsProp, {
            mention: mentions.length > 0 || Boolean(onMentionQueryChange),
            attach: Boolean(onUpload && onPickFiles),
          }),
    [commandsProp, labels, mentions.length, onMentionQueryChange, onUpload, onPickFiles],
  );

  const pickCommand = (command: MenuCommand, { start }: Trigger) => {
    const end = selection.current.start;
    const { format: kind, insert } = command;
    setTrigger(null);
    apply(
      replaceQuery(text.current, start, end, (without, at) => {
        if (kind === 'mention') return insertText(at, '@');
        if (kind === 'attach') return insertText(at, '');
        if (kind) return formatBlock(without, at, kind);
        return insertText(at, insert ?? '');
      }),
    );
    if (kind === 'attach') void pickFiles();
    command.onSelect?.();
  };

  const { menu } = useSuggestions({
    trigger: writing && editable ? trigger : null,
    mentions,
    filterMentions,
    onMentionQueryChange,
    mentionsLoading,
    commands,
    triggers,
    labels,
    onPickSuggestion: ({ insert }, { start }) => {
      const end = selection.current.start;
      const space = /\s$/.test(insert) || /^\s/.test(text.current.slice(end)) ? '' : ' ';
      apply(insertText({ start, end }, `${insert}${space}`));
      // After the edit: what was put in may read as the character asking again.
      setTrigger(null);
    },
    onPickMention: (mention, { start }) => {
      const end = selection.current.start;
      const space = /^\s/.test(text.current.slice(end)) ? '' : ' ';
      apply(insertText({ start, end }, `${mentionMarkdown(mention)}${space}`));
      setTrigger(null);
    },
    onPickCommand: pickCommand,
  });

  const item = (
    key: BlockFormat | 'bold' | 'italic' | 'strikethrough' | 'code' | 'link' | 'mention' | 'attach',
  ): ToolbarItem => ({
    key,
    label: key === 'heading2' ? labels.heading : labels[key],
    icon: icons[key],
  });
  const groups: ToolbarItem[][] = [
    [item('heading2'), item('bold'), item('italic'), item('strikethrough')],
    [item('link'), item('code'), item('codeBlock')],
    [item('quote'), item('bullet'), item('numbered'), item('task')],
    [
      ...(kinds.mention ? [item('mention')] : []),
      ...(onUpload && onPickFiles ? [item('attach')] : []),
    ],
  ];

  const press = (key: string) => {
    if (key === 'mention') return openList('@');
    if (key === 'attach') return void pickFiles();
    if (key === 'link') return format(insertLink);
    const marker = markers[key];
    if (marker) return format((current, at) => toggleWrap(current, at, marker));
    format((current, at) => formatBlock(current, at, key as BlockFormat));
  };

  const invalid = present(error);
  const name = ariaLabel ?? readText(label);
  const minHeight = minRows * lineHeight + around;
  const maxHeight = maxRows * lineHeight + around;
  // As high as what it takes the place of, so the switch is calm.
  const previewRoom = toolbar ? toolbarHeight : 0;

  // What was not there at first fades in as the tab is switched to.
  const [opened] = useState(shownMode);
  const [switched, setSwitched] = useState(false);
  if (!switched && shownMode !== opened) setSwitched(true);

  return (
    <FieldFrame
      className={className}
      label={label}
      helper={helper}
      error={error}
      disabled={disabled}
    >
      <View
        style={style}
        className={cn(
          'w-full min-w-0 rounded-xl border',
          disabled
            ? 'border-line bg-disabled-bg'
            : invalid
              ? 'border-danger bg-danger-field'
              : 'border-line-input bg-surface',
        )}
      >
        {renderPreview ? (
          <View className="flex-row px-1.5 pt-1.5">
            <Tabs
              variant="pill"
              value={shownMode}
              onValueChange={(next) => {
                if (next === 'preview') input.current?.blur();
                setTrigger(null);
                setMode(next as MarkdownEditorMode);
              }}
            >
              <TabsList aria-label={labels.mode} className="bg-row">
                {(['write', 'preview'] as const).map((value) => (
                  <Tab
                    key={value}
                    value={value}
                    hitSlop={{ top: 8, bottom: 8 }}
                    className="h-7 px-3"
                  >
                    {labels[value]}
                  </Tab>
                ))}
              </TabsList>
            </Tabs>
          </View>
        ) : null}
        <AutoHeight>
          {/* Kept while previewing, so the caret and the undo history survive. */}
          <AnimatedView
            style={[
              { opacity: writing ? 1 : 0 },
              stateTransition(['opacity']),
              // Back from the preview it waits for that to fade: not both at once.
              writing && { transitionDelay: durations.fast },
              !writing && { height: 0, overflow: 'hidden' },
            ]}
            accessibilityElementsHidden={!writing}
            importantForAccessibility={writing ? 'auto' : 'no-hide-descendants'}
            pointerEvents={writing ? 'auto' : 'none'}
          >
            {toolbar ? (
              <EditorToolbar
                label={labels.toolbar}
                groups={groups}
                disabled={!editable}
                onPress={press}
                className="px-1.5 pt-1.5"
              />
            ) : null}
            <Pressable accessible={false} onPress={() => input.current?.focus()}>
              <GrowBox initialHeight={minHeight}>
                <Input
                  disableFullscreenUI
                  ref={input}
                  {...props}
                  multiline
                  value={value}
                  onChangeText={change}
                  onSelectionChange={(event) => {
                    onSelectionChange?.(event);
                    selection.current = event.nativeEvent.selection;
                    clearTimeout(moved.current);
                    moved.current = setTimeout(() => latestRefresh.current(false), 0);
                  }}
                  onFocus={(event) => {
                    setFocused(true);
                    onFocus?.(event);
                  }}
                  onBlur={(event) => {
                    setFocused(false);
                    onBlur?.(event);
                  }}
                  editable={editable}
                  placeholder={placeholder}
                  placeholderTextColor={muted}
                  selectionColor={accent}
                  cursorColor={accent}
                  aria-label={name}
                  aria-disabled={disabled}
                  accessibilityHint={fieldHint({ helper, error })}
                  textAlignVertical="top"
                  className={cn(
                    'font-sans web:outline-none',
                    disabled ? 'text-disabled-text' : 'text-text',
                  )}
                  style={{
                    fontSize: textStyles['body-md'].fontSize,
                    lineHeight,
                    paddingVertical: around / 2,
                    paddingHorizontal: 15,
                    includeFontPadding: false,
                    minHeight,
                    maxHeight,
                  }}
                />
              </GrowBox>
            </Pressable>
          </AnimatedView>
          {writing ? null : (
            <AnimatedView
              key="preview"
              entering={switched ? appear.entering : undefined}
              exiting={appear.exiting}
              className="p-1"
            >
              <ScrollView
                nestedScrollEnabled
                aria-label={labels.preview}
                style={{
                  minHeight: minHeight + previewRoom - 8,
                  maxHeight: maxHeight + previewRoom,
                  flexGrow: 0,
                }}
                contentContainerClassName="px-[11px] py-2.5"
              >
                {value.trim() ? (
                  renderPreview!(value)
                ) : (
                  <Text size="md" tone="muted">
                    {labels.emptyPreview}
                  </Text>
                )}
              </ScrollView>
            </AnimatedView>
          )}
        </AutoHeight>
        <SuggestionMenu {...menu} />
        {onUpload ? (
          <UploadList
            uploads={uploads.uploads}
            remove={uploads.remove}
            retry={uploads.retry}
            labels={labels}
            disabled={!editable}
          />
        ) : null}
        <AnimatedView
          pointerEvents="none"
          className={cn(
            'absolute -inset-px rounded-xl border-2',
            focused ? 'border-accent' : 'border-danger',
          )}
          style={[
            { opacity: !disabled && (focused || invalid) ? 1 : 0 },
            stateTransition(['opacity', 'borderColor']),
          ]}
        />
      </View>
    </FieldFrame>
  );
}
