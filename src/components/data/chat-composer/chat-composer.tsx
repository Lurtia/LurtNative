import { BottomSheetTextInput, useBottomSheetInternal } from '@gorhom/bottom-sheet';
import { Paperclip, Send } from 'lucide-react-native';
import {
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type Ref,
} from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  ScrollView,
  Text as NativeText,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

import { AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { matchesAccept, type PickedFile, type PickFiles } from '../../../lib/files';
import { moveTransition, stateTransition, timing } from '../../../lib/motion';
import { useControllableState } from '../../../lib/use-controllable-state';
import { durations, textStyles } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { IconButton } from '../../forms/button/icon-button';
import { LoadingLine } from '../../forms/field/loading-line';
import { AttachmentPill } from './attachment-pill';

const SheetInput = withUniwind(BottomSheetTextInput) as unknown as typeof TextInput;

/** A file waiting to be sent. The composer only shows it: uploading it is yours. */
export interface ChatComposerAttachment {
  /** Tells the attachment from the others, so one may be there twice by name. */
  id: string;
  /** Shown on its pill. */
  name: string;
  /** The file itself. Set on those the composer adds; leave it out for one from elsewhere. */
  file?: PickedFile;
}

/** What `onSend` is given. */
export interface ChatComposerMessage {
  /** The text as typed, not trimmed. */
  text: string;
  attachments: ChatComposerAttachment[];
}

/**
 * Besides these, takes the props of a `TextInput`, which go on the input. It is
 * named "Message" unless you give it an `aria-label` or another `placeholder`.
 */
export interface ChatComposerProps extends Omit<
  TextInputProps,
  | 'children'
  | 'value'
  | 'defaultValue'
  | 'multiline'
  | 'editable'
  | 'style'
  | 'numberOfLines'
  | 'onChangeText'
> {
  /** Goes on the card, which is the outermost element. */
  className?: string;
  /** Goes on the card. */
  style?: StyleProp<ViewStyle>;
  /** The text. */
  value?: string;
  /** The text at first. @default '' */
  defaultValue?: string;
  /** Called with the new text as it is typed, and with `''` once it is sent. */
  onValueChange?: (value: string) => void;
  /** The files waiting to be sent. */
  attachments?: readonly ChatComposerAttachment[];
  /** The files at first. @default [] */
  defaultAttachments?: readonly ChatComposerAttachment[];
  /** Called with the new list when files are picked or removed, and without those sent. */
  onAttachmentsChange?: (attachments: ChatComposerAttachment[]) => void;
  /**
   * Called to send the message. The composer then empties. Return a promise to
   * hold the message while it is on its way: it shows the loading line, cannot
   * be edited or sent again, empties when the promise resolves and keeps the
   * message when it rejects. Saying why it failed is yours.
   */
  onSend?: (message: ChatComposerMessage) => void | PromiseLike<unknown>;
  /**
   * The return key sends instead of making a new line. On a touch keyboard that
   * leaves no way to type a new line, so it is off here, unlike on the web.
   * @default false
   */
  sendOnEnter?: boolean;
  /** How many lines the text grows to before it scrolls. @default 6 */
  maxRows?: number;
  /** Offers the button that picks files; it needs `onPickFiles`. @default true */
  attachable?: boolean;
  /**
   * Opens your file or image picker when the attach button is pressed, and
   * answers with what was picked. Lurt brings no picker of its own.
   */
  onPickFiles?: PickFiles;
  /** Which files may be attached, as on the web's `<input type="file">`. */
  accept?: string;
  /** More than one file at a time. With `false`, a new one takes the old one's place. @default true */
  multiple?: boolean;
  /**
   * A message is on its way: shows the loading line, and nothing can be sent.
   * The text can still be edited.
   * @default false
   */
  loading?: boolean;
  /**
   * What a screen reader announces when loading starts. An empty string says
   * nothing.
   * @default 'Sending'
   */
  loadingLabel?: string;
  /** @default false */
  disabled?: boolean;
  /** Nothing can be changed, though what is there can be sent. @default false */
  readOnly?: boolean;
  /** @default 'Message' */
  placeholder?: string;
  /** Names the button that picks files. @default 'Attach file' */
  attachLabel?: string;
  /** Names the send button. @default 'Send message' */
  sendLabel?: string;
  /** What the X of an attachment does, said before its name. @default 'Remove' */
  removeLabel?: string;
  /** Names the list of attachments. @default 'Attachments' */
  attachmentsLabel?: string;
  /** Tells screen readers which files were attached. @default (names) => `${names.join(', ')} attached` */
  addedMessage?: (names: string[]) => string;
  /** Tells screen readers which files were removed. @default (names) => `${names.join(', ')} removed` */
  removedMessage?: (names: string[]) => string;
  /** The text input. */
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

const none: readonly ChatComposerAttachment[] = [];
const attached = (names: string[]) => `${names.join(', ')} attached`;
const removed = (names: string[]) => `${names.join(', ')} removed`;

/** One line of text, and the 12px above and below it. */
const lineHeight = textStyles['body-md'].lineHeight;
const around = 24;
// Three rows of files and a glimpse of the next; the rest scroll.
const filesHigh = 162;

/** Text set the way the input sets it. */
const textStyle = {
  fontSize: textStyles['body-md'].fontSize,
  lineHeight,
  paddingTop: around / 2,
  paddingBottom: around / 2,
  paddingHorizontal: 0,
  includeFontPadding: false,
} as const;

/** A sent text, fading where it stood. */
function Sent({
  text,
  maxHeight,
  onDone,
}: {
  text: string;
  maxHeight: number;
  onDone: () => void;
}) {
  const opacity = useSharedValue(1);
  const done = useRef(onDone);
  useLayoutEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    opacity.value = withTiming(0, timing('fast', 'exit'));
    const timer = setTimeout(() => done.current(), durations.fast);
    return () => clearTimeout(timer);
  }, [opacity]);
  const fading = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <AnimatedView
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      pointerEvents="none"
      // The last lines, as an input scrolled to the caret shows them.
      className="absolute inset-x-0 bottom-0 justify-end overflow-hidden"
      style={[{ maxHeight }, fading]}
    >
      <NativeText className="shrink-0 font-sans text-text" style={textStyle}>
        {text}
      </NativeText>
    </AnimatedView>
  );
}

/**
 * The text box of a chat: a button that attaches files, a text input that grows
 * with what is typed, and the send button, which lights up once there is
 * something to send. Attached files are listed above.
 *
 * Text of only spaces is not sent, unless files go with it.
 */
export function ChatComposer({
  className,
  style,
  value: valueProp,
  defaultValue = '',
  onValueChange,
  attachments: attachmentsProp,
  defaultAttachments = none,
  onAttachmentsChange,
  onSend,
  sendOnEnter = false,
  maxRows = 6,
  attachable = true,
  onPickFiles,
  accept,
  multiple = true,
  loading = false,
  loadingLabel = 'Sending',
  placeholder = 'Message',
  disabled = false,
  readOnly = false,
  attachLabel = 'Attach file',
  sendLabel = 'Send message',
  removeLabel = 'Remove',
  attachmentsLabel = 'Attachments',
  addedMessage = attached,
  removedMessage = removed,
  ref,
  onFocus,
  onBlur,
  onSubmitEditing,
  'aria-label': ariaLabel,
  ...props
}: ChatComposerProps) {
  const id = useId();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useImperativeHandle(ref, () => input.current!);
  const inSheet = useBottomSheetInternal(true) !== null;
  const Input = inSheet && Platform.OS !== 'web' ? SheetInput : TextInput;
  const reduced = useReducedMotion();
  const accent = useColor('accent');
  const muted = useColor(disabled ? 'disabled-text' : 'text-muted');

  const [text, setText] = useControllableState(valueProp, defaultValue, onValueChange);
  const [attachments, setAttachments] = useControllableState<readonly ChatComposerAttachment[]>(
    attachmentsProp,
    defaultAttachments,
    onAttachmentsChange as ((next: readonly ChatComposerAttachment[]) => void) | undefined,
  );
  const [pending, setPending] = useState(false);
  const [focused, setFocused] = useState(false);
  const [height, setHeight] = useState(lineHeight + around);

  // A text that empties without being typed away, as on sending, fades out.
  const [seen, setSeen] = useState(text);
  const [typed, setTyped] = useState(text);
  const [sent, setSent] = useState('');
  if (text !== seen) {
    setSeen(text);
    setTyped(text);
    setSent(text === '' && typed !== '' ? seen : '');
  }

  const busy = loading || pending;
  const locked = disabled || readOnly || pending;
  const something = text.trim() !== '' || attachments.length > 0;
  const canSend = something && !disabled && !busy;

  // What a promise or a picker that answers later finds here.
  const latest = useRef({ text, attachments, setText, setAttachments });
  useLayoutEffect(() => {
    latest.current = { text, attachments, setText, setAttachments };
  });
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const sending = useRef(false);

  // The files the composer opens with are just there; any added later fades in.
  const [initial] = useState(() => new Set(attachments.map((attachment) => attachment.id)));

  // A file added below what is shown is scrolled to.
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const count = useRef(attachments.length);
  const grew = useRef(false);
  useLayoutEffect(() => {
    grew.current = attachments.length > count.current;
    count.current = attachments.length;
  }, [attachments.length]);

  const added = useRef(0);
  const pick = async () => {
    const picked = await onPickFiles?.({ accept, multiple });
    if (!mounted.current || !picked) return;
    const next = picked
      .filter((file) => matchesAccept(file, accept))
      .map((file) => ({ id: `${id}${++added.current}`, name: file.name, file }));
    if (next.length === 0) return;
    const now = latest.current;
    now.setAttachments(multiple ? [...now.attachments, ...next] : next.slice(0, 1));
    const names = (multiple ? next : next.slice(0, 1)).map((attachment) => attachment.name);
    AccessibilityInfo.announceForAccessibility(addedMessage(names));
  };

  const remove = (gone: ChatComposerAttachment) => {
    setAttachments(attachments.filter((attachment) => attachment.id !== gone.id));
    AccessibilityInfo.announceForAccessibility(removedMessage([gone.name]));
  };

  /** Takes what was sent out of the composer, and leaves what came since. */
  const clear = (message: ChatComposerMessage) => {
    const now = latest.current;
    if (now.text === message.text) now.setText('');
    if (message.attachments.length > 0) {
      const gone = new Set(message.attachments.map((attachment) => attachment.id));
      now.setAttachments(now.attachments.filter((attachment) => !gone.has(attachment.id)));
    }
  };

  const release = () => {
    sending.current = false;
    if (mounted.current) setPending(false);
  };

  const send = () => {
    if (!canSend || sending.current) return;
    const message = { text, attachments: [...attachments] };
    const result = onSend?.(message);
    if (typeof result?.then !== 'function') return clear(message);
    sending.current = true;
    setPending(true);
    result.then(
      () => {
        if (mounted.current) clear(message);
        release();
      },
      () => release(),
    );
  };

  const attaching = attachments.length > 0;
  const radius = attaching ? 28 : 22;
  const maxHeight = maxRows * lineHeight + around;

  return (
    <Pressable
      // Not an element of its own for a screen reader: a tap on the card types.
      accessible={false}
      disabled={disabled}
      onPress={() => input.current?.focus()}
      className={cn('w-full min-w-0 web:outline-none', className)}
      style={style}
    >
      <AnimatedView
        className={cn('p-1.5', disabled ? 'bg-disabled-bg' : 'bg-surface-raised shadow-soft-4')}
        style={[
          { borderRadius: radius },
          stateTransition(['backgroundColor', 'borderRadius', 'boxShadow']),
        ]}
      >
        <AutoHeight>
          <View className={cn(attaching && 'pb-2')}>
            <ScrollView
              ref={list}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              style={{ maxHeight: filesHigh, flexGrow: 0 }}
              onContentSizeChange={() => {
                if (grew.current) list.current?.scrollToEnd({ animated: !reduced });
                grew.current = false;
              }}
            >
              <View
                role={attaching ? 'list' : 'none'}
                aria-label={attaching ? attachmentsLabel : undefined}
                className="flex-row flex-wrap gap-2 overflow-hidden"
              >
                {attachments.map((attachment) => (
                  <AttachmentPill
                    key={attachment.id}
                    name={attachment.name}
                    removeLabel={removeLabel}
                    disabled={locked}
                    appear={!initial.has(attachment.id)}
                    onRemove={() => remove(attachment)}
                  />
                ))}
              </View>
            </ScrollView>
          </View>
        </AutoHeight>
        {/* The buttons stay with the last line as the text grows. */}
        <View className="flex-row items-end gap-1.5">
          {attachable && onPickFiles ? (
            <IconButton
              aria-label={attachLabel}
              variant="ghost-neutral"
              size="md"
              disabled={locked}
              className="mb-0.5"
              onPress={() => void pick()}
            >
              <Paperclip />
            </IconButton>
          ) : null}
          <AnimatedView
            className={cn(
              'min-w-0 flex-1 overflow-hidden',
              !(attachable && onPickFiles) && 'ms-2.5',
            )}
            style={[{ height }, moveTransition(['height'], 'base', reduced)]}
          >
            {/* At the bottom, so that the last line keeps its place while the height eases. */}
            <View
              className="absolute inset-x-0 bottom-0"
              onLayout={(event) => {
                const next = event.nativeEvent.layout.height;
                if (next > 0) setHeight(next);
              }}
            >
              <Input
                ref={input}
                {...props}
                multiline
                value={text}
                // Not `editable={false}` while it is sent: that would drop the keyboard.
                onChangeText={(next) => {
                  if (pending) return;
                  setTyped(next);
                  setText(next);
                }}
                editable={!disabled && !readOnly}
                onFocus={(event) => {
                  setFocused(true);
                  onFocus?.(event);
                }}
                onBlur={(event) => {
                  setFocused(false);
                  onBlur?.(event);
                }}
                submitBehavior={sendOnEnter ? 'submit' : 'newline'}
                returnKeyType={sendOnEnter ? 'send' : 'default'}
                onSubmitEditing={(event) => {
                  onSubmitEditing?.(event);
                  if (sendOnEnter) send();
                }}
                placeholder={placeholder}
                placeholderTextColor={sent ? 'transparent' : muted}
                selectionColor={accent}
                cursorColor={accent}
                aria-label={ariaLabel ?? (placeholder || 'Message')}
                aria-disabled={disabled}
                aria-busy={busy}
                textAlignVertical="center"
                className={cn(
                  'font-sans web:outline-none',
                  disabled ? 'text-disabled-text' : 'text-text',
                )}
                style={[textStyle, { maxHeight, minHeight: lineHeight + around }]}
              />
              {sent ? <Sent text={sent} maxHeight={maxHeight} onDone={() => setSent('')} /> : null}
            </View>
          </AnimatedView>
          <IconButton
            aria-label={sendLabel}
            variant={something ? 'primary' : 'secondary'}
            size="md"
            disabled={disabled || !something}
            // With nothing to send it keeps the look of the secondary button.
            className={cn('mb-0.5', !disabled && !something && 'bg-button-secondary')}
            onPress={send}
          >
            <Send />
          </IconButton>
        </View>
        <LoadingLine loading={busy} label={loadingLabel} />
        <AnimatedView
          pointerEvents="none"
          className="absolute inset-0 border-2 border-accent"
          style={[
            { borderRadius: radius, opacity: focused ? 1 : 0 },
            stateTransition(['opacity', 'borderRadius']),
          ]}
        />
      </AnimatedView>
    </Pressable>
  );
}
