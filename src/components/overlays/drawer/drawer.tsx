import X from 'lucide-react-native/icons/x';
import type { ReactNode } from 'react';
import { ScrollView, View, type ViewProps } from 'react-native';

import { Collapse } from '../../../lib/collapse';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { Crossfade, textKey } from '../../feedback/shared/crossfade';
import { IconButton } from '../../forms/button/icon-button';
import { Heading, Text } from '../../typography/text';
import { OverlayModal } from '../shared/overlay-modal';
import {
  createDisclosure,
  Toggle,
  useDisclosure,
  type Disclosure,
  type TriggerProps,
} from '../shared/toggle';
import { Sheet, SheetContent } from '../sheet/sheet';
import { DrawerPanel } from './drawer-panel';

/** The Figma "Side" property: the edge, physical, so it does not flip in RTL. */
export type DrawerSide = 'top' | 'bottom' | 'left' | 'right';
/** The Figma "Style" property. */
export type DrawerVariant = 'edge' | 'floating';

interface DrawerState extends Disclosure {
  side: DrawerSide;
  variant: DrawerVariant;
  disablePointerDismissal: boolean;
}

const { Context: DrawerContext, useParts: useDrawer } = createDisclosure<DrawerState>('Drawer');

export interface DrawerProps {
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * The edge it slides in from, and can be swiped back to.
   * @default 'right'
   */
  side?: DrawerSide;
  /**
   * The Figma "Style" property: flush with the edge, or 12px away from it.
   * @default 'edge'
   */
  variant?: DrawerVariant;
  /**
   * A press outside and a swipe leave it open.
   * @default false
   */
  disablePointerDismissal?: boolean;
  children: ReactNode;
}

/** A panel that slides in from an edge, over the screen. */
export function Drawer({
  open,
  defaultOpen = false,
  onOpenChange,
  side = 'right',
  variant = 'edge',
  disablePointerDismissal = false,
  children,
}: DrawerProps) {
  const state = useDisclosure(open, defaultOpen, onOpenChange);
  return (
    <DrawerContext value={{ ...state, side, variant, disablePointerDismissal }}>
      {children}
    </DrawerContext>
  );
}

/** Opens the drawer. Pass the button as `render`. */
export function DrawerTrigger(props: TriggerProps) {
  return <Toggle {...props} state={useDrawer('DrawerTrigger')} to />;
}

/** Closes the drawer. Pass the button as `render`. */
export function DrawerClose(props: TriggerProps) {
  return <Toggle {...props} state={useDrawer('DrawerClose')} to={false} />;
}

export interface DrawerContentProps extends Omit<ViewProps, 'children'> {
  /** Merged with the drawer's classes; a conflicting class wins over the built-in one. */
  className?: string;
  /** The heading, and the name of the drawer. */
  title: ReactNode;
  /** The text under the title. */
  description?: ReactNode;
  /** The buttons, aligned to the end. */
  actions?: ReactNode;
  /** Name of the close button in the corner. @default 'Close' */
  closeLabel?: string;
  /**
   * The close button in the corner. Without it, give the drawer another way out
   * that a screen reader can reach, such as a button in the footer. @default true
   */
  closeButton?: boolean;
  /** The grip of a top or bottom drawer. @default true */
  handle?: boolean;
  children?: ReactNode;
}

/** The panel, its backdrop included. What does not fit scrolls between title and footer. */
export function DrawerContent({
  className,
  title,
  description,
  actions,
  closeLabel = 'Close',
  closeButton = true,
  handle = true,
  children,
  ...props
}: DrawerContentProps) {
  const drawer = useDrawer('DrawerContent');
  const close = () => drawer.setOpen(false);
  // A sheet is drawn elsewhere in the tree, out of the reach of the context.
  const within = (node: ReactNode) =>
    present(node) ? <DrawerContext value={drawer}>{node}</DrawerContext> : null;

  if (drawer.side === 'bottom') {
    return (
      <Sheet
        open={drawer.open}
        onOpenChange={drawer.setOpen}
        variant={drawer.variant}
        disablePointerDismissal={drawer.disablePointerDismissal}
      >
        <SheetContent
          {...props}
          className={className}
          title={title}
          description={within(description) ?? undefined}
          actions={within(actions) ?? undefined}
          closeLabel={closeLabel}
          closeButton={closeButton}
          handle={handle}
        >
          {within(children)}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <OverlayModal open={drawer.open} onRequestClose={close} exit="slow">
      <DrawerPanel
        open={drawer.open}
        onClose={close}
        side={drawer.side}
        floating={drawer.variant === 'floating'}
        dismissible={!drawer.disablePointerDismissal}
        handle={handle}
        label={readText(title)}
        className={className}
        panelProps={props}
        header={
          <View className="flex-row items-center gap-2">
            <Crossfade swapKey={textKey(title)} className="min-w-0 flex-1">
              <Heading level="h4">{title}</Heading>
            </Crossfade>
            {closeButton ? (
              <IconButton variant="ghost" aria-label={closeLabel} onPress={close}>
                <X />
              </IconButton>
            ) : null}
          </View>
        }
        footer={
          // The gap above it is inside, so it comes and goes with it.
          <Collapse
            open={present(actions)}
            boxClassName="-mt-3"
            className="flex-row flex-wrap justify-end gap-2 pt-3"
          >
            {actions}
          </Collapse>
        }
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          className="-m-1 shrink grow-0"
          style={drawer.side === 'top' ? undefined : { flexGrow: 1 }}
          contentContainerClassName="p-1"
        >
          <Collapse open={present(description)} className={present(children) ? 'pb-3' : ''}>
            <Crossfade swapKey={textKey(description)}>
              <Text size="md" tone="muted">
                {description}
              </Text>
            </Crossfade>
          </Collapse>
          {present(children) ? <View className="gap-1">{children}</View> : null}
        </ScrollView>
      </DrawerPanel>
    </OverlayModal>
  );
}
