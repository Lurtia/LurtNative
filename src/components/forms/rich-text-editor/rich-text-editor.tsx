import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import { Image, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  EnrichedTextInput,
  type EnrichedTextInputInstance,
  type EnrichedTextInputProps,
  type HtmlStyle,
  type OnChangeStateEvent,
  type TextShortcut,
} from 'react-native-enriched-html';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import type { PickFiles } from '../../../lib/files';
import { GrowBox } from '../../../lib/grow-box';
import { stateTransition } from '../../../lib/motion';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { useOneAtATime } from '../../../lib/use-one-at-a-time';
import { textStyles } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { icons } from '../editor/commands';
import { defaultEditorLabels, type EditorLabels } from '../editor/labels';
import { fileMarkdown, uploadedFile } from '../editor/markdown-syntax';
import { SuggestionMenu } from '../editor/suggestion-menu';
import { EditorToolbar, type ToolbarItem } from '../editor/toolbar';
import type { Trigger } from '../editor/triggers';
import type { EditorMention, EditorUpload } from '../editor/types';
import { useSuggestions } from '../editor/use-suggestions';
import { UploadList, useUploads } from '../editor/use-uploads';
import { fieldHint, FieldFrame, type FieldProps } from '../field/field-frame';
import { htmlToMarkdown, markdownToHtml, plainText, unknownImage, type Images } from './convert';
import { LinkForm } from './link-form';

export interface RichTextEditorProps extends Pick<FieldProps, 'label' | 'helper' | 'error'> {
  /** Goes on the outermost element. */
  className?: string;
  /** Goes on the outermost element. */
  style?: StyleProp<ViewStyle>;
  /** The document, as Markdown. */
  value?: string;
  /** The text at first. @default '' */
  defaultValue?: string;
  /** Called with the document as Markdown, as it is edited. */
  onValueChange?: (value: string) => void;
  /** Shown while the document is empty. */
  placeholder?: string;
  /** @default false */
  disabled?: boolean;
  /** The text can be read, but not changed. @default false */
  readOnly?: boolean;
  /** @default false */
  autoFocus?: boolean;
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
  /** Shows the formatting buttons. Typed shortcuts work without them. @default true */
  toolbar?: boolean;
  /** The height of the empty editor, in lines. @default 4 */
  minRows?: number;
  /** How many lines it grows to before it scrolls. @default 16 */
  maxRows?: number;
  /** The built-in words, for translation. */
  labels?: Partial<EditorLabels>;
  onFocus?: EnrichedTextInputProps['onFocus'];
  onBlur?: EnrichedTextInputProps['onBlur'];
  /** Names the text where there is no `label`. */
  'aria-label'?: string;
  testID?: string;
  /** The native text view. */
  ref?: Ref<EnrichedTextInputInstance>;
}

const noMentions: readonly EditorMention[] = [];
const lineHeight = textStyles['body-md'].lineHeight;
/** The 10px above and below the text. */
const around = 20;
/** The widest an attached image is put in. */
const imageWidth = 280;

/** Markdown typed at the start of a line is formatted as it is typed. */
const shortcuts: TextShortcut[] = [
  { trigger: '# ', style: 'h1' },
  { trigger: '## ', style: 'h2' },
  { trigger: '### ', style: 'h3' },
  { trigger: '- ', style: 'unordered_list' },
  { trigger: '1. ', style: 'ordered_list' },
  { trigger: '[] ', style: 'checkbox_list' },
  { trigger: '> ', style: 'blockquote' },
  { trigger: '```', style: 'codeblock' },
];

/** The formats of the toolbar, and how the native view names them. */
const formats = {
  heading2: 'h2',
  bold: 'bold',
  italic: 'italic',
  strikethrough: 'strikeThrough',
  link: 'link',
  code: 'inlineCode',
  codeBlock: 'codeBlock',
  quote: 'blockQuote',
  bullet: 'unorderedList',
  numbered: 'orderedList',
  task: 'checkboxList',
} as const;

type Format = keyof typeof formats;

/** The size an image is shown at: its own, shrunk to fit. */
async function sizeOf(url: string) {
  try {
    const { width, height } = await Image.getSize(url);
    const scale = Math.min(1, imageWidth / width);
    return { width: Math.round(width * scale), height: Math.round(height * scale) };
  } catch {
    return unknownImage;
  }
}

/**
 * A what-you-see-is-what-you-get editor whose value is Markdown, with a
 * formatting toolbar, `@` mentions and uploads. It draws with the native text
 * view of `react-native-enriched-html`, so it needs the New Architecture and a
 * build of your own: it does not run in Expo Go.
 */
export function RichTextEditor({
  className,
  style,
  label,
  helper,
  error,
  value: valueProp,
  defaultValue = '',
  onValueChange,
  placeholder,
  disabled = false,
  readOnly = false,
  autoFocus = false,
  mentions = noMentions,
  onMentionQueryChange,
  filterMentions = true,
  mentionsLoading = false,
  onUpload,
  onPickFiles,
  accept,
  onUploadingChange,
  toolbar = true,
  minRows = 4,
  maxRows = 16,
  labels: labelsProp,
  onFocus,
  onBlur,
  'aria-label': ariaLabel,
  testID,
  ref,
}: RichTextEditorProps) {
  const labels = useMemo(() => ({ ...defaultEditorLabels, ...labelsProp }), [labelsProp]);
  const input = useRef<EnrichedTextInputInstance>(null);
  useImperativeHandle(ref, () => input.current!);

  const [value, setValue] = useControllableState(valueProp, defaultValue, onValueChange);
  const editable = !disabled && !readOnly;
  const [focused, setFocused] = useState(false);
  // Before anybody has been in the text, the caret at its end says nothing.
  const [shownVisited, setShownVisited] = useState(false);
  const visited = useRef(false);

  // The sizes and alt texts of the images, which only one side of each holds.
  const [images] = useState<Images>(() => new Map());
  const [initial] = useState(() => {
    const html = markdownToHtml(value, images);
    return { html, markdown: value, viewed: htmlToMarkdown(html, images) };
  });
  // The Markdown the parent has, and the Markdown the view would give back.
  const known = useRef(initial.markdown);
  const viewed = useRef(initial.viewed);
  // How many edits there have been, and how many of them this render knows of.
  const edits = useRef(0);
  const [edited, setEdited] = useState(0);

  const changed = (html: string) => {
    const next = htmlToMarkdown(html, images);
    if (next === viewed.current) return;
    viewed.current = next;
    known.current = next;
    edits.current += 1;
    setEdited(edits.current);
    setValue(next);
  };

  /**
   * Markdown says nothing of the size of an image, which the view needs: asks
   * each one for its own and shows the document again, if it is still as it was.
   */
  const measure = async () => {
    const unknown = [...images].filter(([, image]) => !image.width);
    if (!unknown.length) return;
    const shown = viewed.current;
    await Promise.all(
      unknown.map(async ([url, image]) => images.set(url, { ...image, ...(await sizeOf(url)) })),
    );
    if (viewed.current === shown) input.current?.setValue(markdownToHtml(known.current, images));
  };
  useEffect(() => {
    void measure();
    // Only for the document it opens with; a new value measures its own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // After an edit too, so a value the parent refused to change stays put.
  useEffect(() => {
    // Typed on since this was drawn: its value is the editor's own, a key behind.
    if (edited !== edits.current) return;
    if (valueProp === undefined || valueProp === known.current) return;
    const html = markdownToHtml(valueProp, images);
    known.current = valueProp;
    viewed.current = htmlToMarkdown(html, images);
    input.current?.setValue(html);
    void measure();
    // `measure` reads only refs and the map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueProp, edited, images]);

  const [state, setState] = useState<OnChangeStateEvent>();
  const selection = useRef({ start: 0, end: 0, text: '' });
  // The link the caret was last on.
  const under = useRef({ url: '', start: 0, end: 0, text: '' });
  const [linking, setLinking] = useState<{
    href: string;
    start: number;
    end: number;
    text: string;
  }>();

  // The keyboard that comes with a field holds up the frames of what is moving,
  // so the address is asked for once the form is in its place.
  const [settled, setSettled] = useState(false);
  if (!linking && settled) setSettled(false);
  // The same on the way out: back to the text once the form has closed.
  const returning = useRef(false);

  // What is typed after an `@`, as the view reports it.
  const [trigger, setTrigger] = useState<Trigger | null>(null);
  const asked = useRef(0);
  const hasMentions = mentions.length > 0 || Boolean(onMentionQueryChange);
  const indicators = useMemo(() => (hasMentions ? ['@'] : []), [hasMentions]);

  const { menu } = useSuggestions({
    trigger: editable ? trigger : null,
    mentions,
    filterMentions,
    onMentionQueryChange,
    mentionsLoading,
    commands: [],
    labels,
    onPickMention: (mention) => {
      input.current?.setMention('@', `@${mention.label}`, { id: mention.id });
      setTrigger(null);
    },
    onPickCommand: () => {},
  });

  /** Adds a paragraph under the text, for what has no caret to go to. */
  const append = (markdown: string) => {
    const next = [known.current.trimEnd(), markdown].filter(Boolean).join('\n\n');
    const html = markdownToHtml(next, images);
    input.current?.setValue(html);
    changed(html);
  };

  const uploads = useUploads({
    onUpload: editable ? onUpload : undefined,
    accept,
    onUploadingChange,
    onUploaded: (result, file) => {
      const { name, image } = uploadedFile(result, file);
      if (image) {
        void sizeOf(result.url).then((size) => {
          images.set(result.url, { alt: name, ...size });
          if (!visited.current) return append(fileMarkdown(result, file));
          // After what is selected, not in its place.
          const { start, end } = selection.current;
          if (start !== end) input.current?.setSelection(end, end);
          input.current?.setImage(result.url, size.width, size.height);
        });
      } else {
        if (!visited.current) return append(fileMarkdown(result, file));
        const { end } = selection.current;
        input.current?.setLink(end, end, name, result.url);
      }
    },
  });

  const takesFiles = Boolean(onUpload && onPickFiles) && editable;
  const oneAtATime = useOneAtATime();
  const pickFiles = async () => {
    if (!takesFiles) return;
    const files = await oneAtATime(() => onPickFiles!({ accept, multiple: true }));
    if (files?.length) uploads.add(files);
  };

  const closeLink = () => {
    returning.current = true;
    setLinking(undefined);
  };
  const openLink = () => {
    if (linking) return closeLink();
    returning.current = false;
    const link = under.current;
    const on = state?.link.isActive && link.url !== '';
    const { url, ...at } = on ? link : { url: '', ...selection.current };
    setLinking({ href: url, ...at });
  };
  const applyLink = (href: string) => {
    if (!linking) return;
    const { start, end, text: said } = linking;
    // Nothing selected: the address is its own text.
    input.current?.setLink(start, end, said || href, href);
    closeLink();
  };
  const removeLink = () => {
    if (!linking) return;
    input.current?.removeLink(linking.start, linking.end);
    closeLink();
  };

  const item = (key: Format | 'mention' | 'attach'): ToolbarItem => {
    const style = key === 'mention' || key === 'attach' ? undefined : state?.[formats[key]];
    return {
      key,
      label: key === 'heading2' ? labels.heading : labels[key],
      icon: icons[key],
      pressed:
        key === 'mention' || key === 'attach'
          ? undefined
          : shownVisited && Boolean(style?.isActive),
      // Where the caret is says nothing until someone has put it there.
      disabled: shownVisited && style?.isBlocking,
    };
  };
  const groups: ToolbarItem[][] = [
    [item('heading2'), item('bold'), item('italic'), item('strikethrough')],
    [item('link'), item('code'), item('codeBlock')],
    [item('quote'), item('bullet'), item('numbered'), item('task')],
    [
      ...(hasMentions ? [item('mention')] : []),
      ...(onUpload && onPickFiles ? [item('attach')] : []),
    ],
  ];

  const press = (key: string) => {
    if (key === 'attach') return void pickFiles();
    if (key === 'link') return openLink();
    const view = input.current;
    if (!view) return;
    view.focus();
    const actions: Record<string, () => void> = {
      heading2: () => view.toggleH2(),
      bold: () => view.toggleBold(),
      italic: () => view.toggleItalic(),
      strikethrough: () => view.toggleStrikeThrough(),
      code: () => view.toggleInlineCode(),
      codeBlock: () => view.toggleCodeBlock(),
      quote: () => view.toggleBlockQuote(),
      bullet: () => view.toggleUnorderedList(),
      numbered: () => view.toggleOrderedList(),
      task: () => view.toggleCheckboxList(false),
      mention: () => view.startMention('@'),
    };
    actions[key]?.();
  };

  const text = useColor(disabled ? 'disabled-text' : 'text');
  const muted = useColor(disabled ? 'disabled-text' : 'text-muted');
  const accent = useColor('accent');
  const accentSoft = useColor('accent-soft');
  const line = useColor('line');
  const soft = useColor('surface-raised');
  const htmlStyle = useMemo<HtmlStyle>(
    () => ({
      h1: { fontSize: textStyles['heading-h2'].fontSize, bold: true },
      h2: { fontSize: textStyles['heading-h3'].fontSize, bold: true },
      h3: { fontSize: textStyles['heading-h4'].fontSize, bold: true },
      h4: { fontSize: textStyles['heading-h5'].fontSize, bold: true },
      h5: { fontSize: textStyles['heading-h6'].fontSize, bold: true },
      h6: { fontSize: textStyles['heading-h6'].fontSize, bold: true },
      a: { color: accent, textDecorationLine: 'underline' },
      mention: {
        color: accent,
        backgroundColor: accentSoft,
        textDecorationLine: 'none',
        borderRadius: 4,
      },
      code: { color: text, backgroundColor: soft },
      codeblock: { color: text, backgroundColor: soft, borderRadius: 8 },
      blockquote: { borderColor: line, borderWidth: 3, gapWidth: 10, color: muted },
      ul: { bulletColor: muted, bulletSize: 5, marginLeft: 4, gapWidth: 8 },
      ol: { markerColor: muted, marginLeft: 4, gapWidth: 8 },
      ulCheckbox: { boxColor: accent, boxSize: 16, marginLeft: 4, gapWidth: 8 },
    }),
    [accent, accentSoft, line, muted, soft, text],
  );

  const invalid = present(error);
  const name = ariaLabel ?? readText(label);
  const spoken = useMemo(() => plainText(value) || placeholder, [value, placeholder]);
  const minHeight = minRows * lineHeight + around;
  const maxHeight = maxRows * lineHeight + around;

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
        {toolbar ? (
          <EditorToolbar
            label={labels.toolbar}
            groups={groups}
            disabled={!editable}
            onPress={press}
            className="px-1.5 pt-1.5"
          />
        ) : null}
        <Collapse
          open={Boolean(linking) && editable}
          onOpened={() => setSettled(true)}
          onClosed={() => {
            if (returning.current) input.current?.focus();
            returning.current = false;
          }}
        >
          {linking ? (
            <LinkForm
              key={`${linking.start} ${linking.href}`}
              focused={settled}
              href={linking.href}
              labels={labels}
              onApply={applyLink}
              onRemove={removeLink}
            />
          ) : null}
        </Collapse>
        <GrowBox initialHeight={minHeight}>
          <EnrichedTextInput
            ref={input}
            testID={testID}
            defaultValue={initial.html}
            placeholder={placeholder}
            placeholderTextColor={muted}
            selectionColor={accent}
            cursorColor={accent}
            editable={editable}
            autoFocus={autoFocus}
            mentionIndicators={indicators}
            htmlStyle={htmlStyle}
            textShortcuts={shortcuts}
            // A native view of its own: React Native's `aria-*` names do not reach it,
            // and on iOS it hides its text from a screen reader, which is told it here.
            accessibilityLabel={name}
            accessibilityState={{ disabled }}
            accessibilityValue={{ text: spoken }}
            accessibilityHint={fieldHint({ helper, error })}
            style={{
              fontFamily: 'Inter-Regular',
              fontSize: textStyles['body-md'].fontSize,
              lineHeight,
              color: text,
              paddingVertical: around / 2,
              paddingHorizontal: 15,
              minHeight,
              maxHeight,
            }}
            onChangeHtml={(event) => changed(event.nativeEvent.value)}
            onChangeState={(event) => setState(event.nativeEvent)}
            onChangeSelection={(event) => {
              const { start, end, text: selected } = event.nativeEvent;
              selection.current = { start, end, text: selected };
            }}
            onLinkDetected={({ url, start, end, text: said }) => {
              under.current = { url, start, end, text: said };
            }}
            onStartMention={() => {
              asked.current += 1;
              setTrigger({ kind: 'mention', start: asked.current, query: '' });
            }}
            onChangeMention={({ text: query }) =>
              setTrigger({ kind: 'mention', start: asked.current, query })
            }
            onEndMention={() => setTrigger(null)}
            onFocus={(event) => {
              setFocused(true);
              visited.current = true;
              setShownVisited(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
          />
        </GrowBox>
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
