import CircleQuestionMark from 'lucide-react-native/icons/circle-question-mark';
import Trash2 from 'lucide-react-native/icons/trash';
import TriangleAlert from 'lucide-react-native/icons/triangle-exclamation-point';
import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { View, type GestureResponderEvent, type ViewProps } from 'react-native';

import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { renderIcon } from '../../../lib/icon';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useColor } from '../../../theme/use-theme';
import { Crossfade, textKey } from '../../feedback/shared/crossfade';
import { Button, type ButtonProps } from '../../forms/button/button';
import { Heading, Text } from '../../typography/text';
import { DialogSurface } from '../modal/dialog-surface';
import {
  createDisclosure,
  Toggle,
  useDisclosure,
  type Disclosure,
  type TriggerProps,
} from '../shared/toggle';
import { SheetOnPhonesContext, useSheetOnPhones } from '../sheet/sheet-on-phones';

/** The Figma "Tone" property. */
export type AlertDialogTone = 'neutral' | 'warning' | 'danger';
/** The Figma "Layout" property. */
export type AlertDialogLayout = 'default' | 'centered';

const marks = {
  neutral: { Icon: CircleQuestionMark, box: 'bg-accent-soft', ink: 'accent' },
  warning: { Icon: TriangleAlert, box: 'bg-warning-soft', ink: 'warning' },
  danger: { Icon: Trash2, box: 'bg-danger-soft', ink: 'danger' },
} as const;

interface AlertDialogState extends Disclosure {
  /** The promise `onConfirm` returned has not settled. */
  working: boolean;
  /** Runs what the confirm button answers, and closes if nothing says no. */
  answer: (run: () => unknown) => void;
}

const { Context: AlertDialogContext, useParts: useAlertDialog } =
  createDisclosure<AlertDialogState>('AlertDialog');

export interface AlertDialogProps {
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null | undefined)?.then === 'function';

/**
 * Asks before an action that is hard to undo. A press outside and a swipe do not
 * close it; Android's back button and the escape gesture answer as Cancel does.
 */
export function AlertDialog({
  open,
  defaultOpen = false,
  onOpenChange,
  children,
}: AlertDialogProps) {
  const state = useDisclosure(open, defaultOpen, onOpenChange);
  const [working, setWorking] = useState(false);
  const [wasOpen, setWasOpen] = useState(state.open);
  // A dialog on its way out keeps its spinner, until it is opened again.
  if (state.open !== wasOpen) {
    setWasOpen(state.open);
    if (state.open) setWorking(false);
  }

  const running = useRef(false);
  const openNow = useRef(state.open);
  // Counts the openings, so that an answer to an earlier question closes nothing.
  const session = useRef(0);
  useLayoutEffect(() => {
    openNow.current = state.open;
    if (!state.open) return;
    session.current += 1;
    running.current = false;
  }, [state.open]);

  const { setOpen } = state;
  const answer = useCallback(
    (run: () => unknown) => {
      if (running.current) return;
      const result = run();
      if (result === false) return;
      if (!isThenable(result)) {
        setOpen(false);
        return;
      }
      const asked = session.current;
      running.current = true;
      setWorking(true);
      const settle = (close: boolean) => {
        if (session.current !== asked) return;
        running.current = false;
        if (!openNow.current) return;
        // Cleared also where it closes: the caller may keep it open.
        setWorking(false);
        if (close) setOpen(false);
      };
      result.then(
        (value) => settle(value !== false),
        (reason: unknown) => {
          // The dialog stays for another try; the error is not swallowed.
          console.error(reason);
          settle(false);
        },
      );
    },
    [setOpen],
  );

  return <AlertDialogContext value={{ ...state, working, answer }}>{children}</AlertDialogContext>;
}

/** Opens the alert dialog. Pass the button as `render`. */
export function AlertDialogTrigger(props: TriggerProps) {
  return <Toggle {...props} state={useAlertDialog('AlertDialogTrigger')} to />;
}

/** Props for one of the two buttons; its variant, size and state are the dialog's. */
export type AlertDialogButtonProps = Omit<
  ButtonProps,
  'variant' | 'size' | 'children' | 'loading' | 'disabled'
>;

export interface AlertDialogContentProps extends Omit<ViewProps, 'children'> {
  /** Merged with the dialog's classes; a conflicting class wins over the built-in one. */
  className?: string;
  /**
   * The mark, its colour and, for `danger`, a red confirm button.
   * @default 'neutral'
   */
  tone?: AlertDialogTone;
  /**
   * `centered` is narrower, centres the text and stacks full-width buttons,
   * the confirm button first.
   * @default 'default'
   */
  layout?: AlertDialogLayout;
  /** The question, and the name of the dialog. A change of plain text cross-fades. */
  title: ReactNode;
  /** What happens on confirming. */
  description?: ReactNode;
  /** The glyph in the round mark; `null` leaves the mark out. Defaults to that of the tone. */
  icon?: ReactNode;
  /** Between the description and the buttons, such as a field to type a name in. */
  children?: ReactNode;
  /** @default 'Cancel' */
  cancelLabel?: ReactNode;
  /** Say what happens, such as "Delete project". @default 'Continue' */
  confirmLabel?: ReactNode;
  /**
   * Runs on the confirm button, and what it returns answers for the dialog:
   *
   * - nothing, or any other value: the dialog closes;
   * - a promise: it stays open and pending until the promise settles, which then
   *   answers in its place;
   * - `false`, or a promise that rejects: it stays open, for another try.
   */
  onConfirm?: (event: GestureResponderEvent) => unknown;
  /**
   * The Figma "Pending" state: a spinner in the confirm button, a disabled
   * cancel button, and the back button does nothing. A returned promise sets it
   * by itself.
   * @default false
   */
  pending?: boolean;
  /** Disables the confirm button, such as until a name is typed. @default false */
  confirmDisabled?: boolean;
  /** Passed to the cancel button. */
  cancelProps?: AlertDialogButtonProps;
  /** Passed to the confirm button, such as `loadingLabel`. */
  confirmProps?: AlertDialogButtonProps;
  /**
   * On a screen narrower than 640px, a sheet from the bottom edge, as wide as
   * the screen.
   * @default false, or what a `SheetOnPhonesProvider` around it says
   */
  sheetOnPhones?: boolean;
}

/** The content of the dialog, its backdrop included. */
export function AlertDialogContent({
  className,
  tone = 'neutral',
  layout = 'default',
  title,
  description,
  icon,
  children,
  cancelLabel = 'Cancel',
  confirmLabel = 'Continue',
  onConfirm,
  pending = false,
  confirmDisabled = false,
  cancelProps,
  confirmProps,
  sheetOnPhones,
  ...props
}: AlertDialogContentProps) {
  const dialog = useAlertDialog('AlertDialogContent');
  const sheet = useSheetOnPhones(sheetOnPhones, dialog.open);
  const { open, setOpen } = dialog;
  const centered = layout === 'centered';
  const busy = pending || dialog.working;

  // What it showed last while open: a dialog that closes does not change under
  // the fade, when the parent resets its state in the same breath.
  const [held, setHeld] = useState({ busy, confirmDisabled });
  if (open && (held.busy !== busy || held.confirmDisabled !== confirmDisabled)) {
    setHeld({ busy, confirmDisabled });
  }
  const shown = open ? { busy, confirmDisabled } : held;

  const mark = marks[tone];
  const ink = useColor(mark.ink);
  const glyph = icon === undefined ? <mark.Icon /> : icon;
  const cancel = () => {
    if (!busy) setOpen(false);
  };

  const markView = present(glyph) ? (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className={cn(
        'items-center justify-center rounded-full',
        mark.box,
        centered ? 'size-12' : 'me-3 size-10',
      )}
    >
      <Crossfade swapKey={tone}>
        {renderIcon(glyph, { size: centered ? 24 : 20, color: ink })}
      </Crossfade>
    </View>
  ) : null;

  const cancelButton = (
    <Button
      {...cancelProps}
      variant="ghost"
      size="md"
      disabled={shown.busy}
      className={cn(centered && 'w-full', cancelProps?.className)}
      onPress={(event) => {
        cancelProps?.onPress?.(event);
        cancel();
      }}
    >
      {cancelLabel}
    </Button>
  );
  const confirmButton = (
    <Button
      {...confirmProps}
      variant={tone === 'danger' ? 'danger' : 'primary'}
      size="md"
      loading={shown.busy}
      disabled={shown.confirmDisabled}
      className={cn(centered && 'w-full', confirmProps?.className)}
      onPress={(event) => {
        confirmProps?.onPress?.(event);
        if (!busy) dialog.answer(() => onConfirm?.(event));
      }}
    >
      {confirmLabel}
    </Button>
  );

  return (
    <DialogSurface
      open={open}
      onRequestClose={cancel}
      dismissible={false}
      sheet={sheet}
      width={centered ? 320 : 400}
      role="alertdialog"
      label={readText(title)}
    >
      <SheetOnPhonesContext value={sheetOnPhones ?? sheet}>
        <AlertDialogContext value={dialog}>
          <View {...props} className={cn(className)}>
            {centered ? (
              <>
                {markView ? <View className="items-center pb-4">{markView}</View> : null}
                <Crossfade swapKey={textKey(title)}>
                  <Heading level="h4" className="text-center">
                    {title}
                  </Heading>
                </Crossfade>
              </>
            ) : (
              <View className="flex-row items-center">
                {markView}
                <Crossfade swapKey={textKey(title)} className="min-w-0 flex-1">
                  <Heading level="h4">{title}</Heading>
                </Crossfade>
              </View>
            )}
            <Collapse open={present(description)} className={centered ? 'pt-1.5' : 'pt-4'}>
              <Crossfade swapKey={textKey(description)}>
                <Text size="md" tone="muted" className={cn(centered && 'text-center')}>
                  {description}
                </Text>
              </Crossfade>
            </Collapse>
            <Collapse open={present(children)}>
              <AutoHeight>
                <View className="gap-4 pt-4">{children}</View>
              </AutoHeight>
            </Collapse>
            <View className={cn('gap-2 pt-4', !centered && 'flex-row flex-wrap justify-end')}>
              {centered ? confirmButton : cancelButton}
              {centered ? cancelButton : confirmButton}
            </View>
          </View>
        </AlertDialogContext>
      </SheetOnPhonesContext>
    </DialogSurface>
  );
}
