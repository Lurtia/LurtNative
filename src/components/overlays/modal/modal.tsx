import Trash2 from 'lucide-react-native/icons/trash';
import X from 'lucide-react-native/icons/x';
import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { renderIcon } from '../../../lib/icon';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useColor } from '../../../theme/use-theme';
import { Crossfade, textKey } from '../../feedback/shared/crossfade';
import { IconButton } from '../../forms/button/icon-button';
import { Heading, Text } from '../../typography/text';
import {
  createDisclosure,
  Toggle,
  useDisclosure,
  type Disclosure,
  type TriggerProps,
} from '../shared/toggle';
import { SheetOnPhonesContext, useSheetOnPhones } from '../sheet/sheet-on-phones';
import { DialogSurface } from './dialog-surface';

/** The Figma "Type" property. */
export type ModalVariant = 'info' | 'confirm' | 'danger' | 'form';

interface ModalState extends Disclosure {
  type: ModalVariant;
  disablePointerDismissal: boolean;
}

const { Context: ModalContext, useParts: useModal } = createDisclosure<ModalState>('Modal');

export interface ModalProps {
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * The Figma "Type" property. `danger` is an alert dialog: it shows a mark and
   * a press outside does not close it. Give the first field of a `form` the
   * `autoFocus` prop.
   * @default 'info'
   */
  variant?: ModalVariant;
  /**
   * A press outside, and a swipe of the sheet, leave it open.
   * @default true for `danger`, else false
   */
  disablePointerDismissal?: boolean;
  children: ReactNode;
}

/** A dialog on top of the screen. */
export function Modal({
  open,
  defaultOpen = false,
  onOpenChange,
  variant = 'info',
  disablePointerDismissal,
  children,
}: ModalProps) {
  const state = useDisclosure(open, defaultOpen, onOpenChange);
  return (
    <ModalContext
      value={{
        ...state,
        type: variant,
        disablePointerDismissal: disablePointerDismissal ?? variant === 'danger',
      }}
    >
      {children}
    </ModalContext>
  );
}

/** Opens the modal. Pass the button as `render`. */
export function ModalTrigger(props: TriggerProps) {
  return <Toggle {...props} state={useModal('ModalTrigger')} to />;
}

/** Closes the modal. Pass the button as `render`. */
export function ModalClose(props: TriggerProps) {
  return <Toggle {...props} state={useModal('ModalClose')} to={false} />;
}

export interface ModalContentProps extends Omit<ViewProps, 'children'> {
  /** Merged with the dialog's classes; a conflicting class wins over the built-in one. */
  className?: string;
  /** The heading, and the name of the dialog. A change of plain text cross-fades. */
  title: ReactNode;
  /** The text under the title. */
  description?: ReactNode;
  /** The glyph in the round mark of a `danger` modal; `null` leaves it out. @default <Trash2 /> */
  icon?: ReactNode;
  /**
   * The body, under the description. What is added to it or removed from it
   * while the dialog is open fades and makes room, as do the actions.
   */
  children?: ReactNode;
  /** The buttons, aligned to the end. */
  actions?: ReactNode;
  /** Name of the close button in the corner. @default 'Close' */
  closeLabel?: string;
  /**
   * On a screen narrower than 640px, a sheet from the bottom edge, as wide as
   * the screen.
   * @default false, or what a `SheetOnPhonesProvider` around it says
   */
  sheetOnPhones?: boolean;
}

/** The content of the dialog, its backdrop included. */
export function ModalContent({
  className,
  title,
  description,
  icon = <Trash2 />,
  children,
  actions,
  closeLabel = 'Close',
  sheetOnPhones,
  ...props
}: ModalContentProps) {
  const modal = useModal('ModalContent');
  const sheet = useSheetOnPhones(sheetOnPhones, modal.open);
  const danger = useColor('danger');
  const close = () => modal.setOpen(false);

  return (
    <DialogSurface
      open={modal.open}
      onRequestClose={close}
      dismissible={!modal.disablePointerDismissal}
      sheet={sheet}
      width={420}
      role={modal.type === 'danger' ? 'alertdialog' : 'dialog'}
      label={readText(title)}
    >
      {/* A sheet is drawn elsewhere in the tree, out of the reach of the context. */}
      <SheetOnPhonesContext value={sheetOnPhones ?? sheet}>
        <ModalContext value={modal}>
          <View {...props} className={cn(className)}>
            <View className="flex-row items-center">
              {modal.type === 'danger' && present(icon) ? (
                <View
                  aria-hidden
                  importantForAccessibility="no-hide-descendants"
                  accessibilityElementsHidden
                  className="me-3 size-10 items-center justify-center rounded-full bg-danger-soft"
                >
                  {renderIcon(icon, { size: 20, color: danger })}
                </View>
              ) : null}
              <Crossfade swapKey={textKey(title)} className="me-3 min-w-0 flex-1">
                <Heading level="h4">{title}</Heading>
              </Crossfade>
              <IconButton
                variant="ghost-neutral"
                aria-label={closeLabel}
                className="-me-1.5"
                onPress={close}
              >
                <X size={18} />
              </IconButton>
            </View>
            {/* The 16px above each part is inside it, so it opens and closes with it. */}
            <Collapse open={present(description)} className="pt-4">
              <Crossfade swapKey={textKey(description)}>
                <Text size="md" tone="muted">
                  {description}
                </Text>
              </Crossfade>
            </Collapse>
            <Collapse open={present(children)}>
              <AutoHeight>
                <View className="gap-4 pt-4">{children}</View>
              </AutoHeight>
            </Collapse>
            <Collapse open={present(actions)} bleed={6}>
              <View className="flex-row flex-wrap justify-end gap-2 pt-4">{actions}</View>
            </Collapse>
          </View>
        </ModalContext>
      </SheetOnPhonesContext>
    </DialogSurface>
  );
}
