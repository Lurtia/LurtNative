import X from 'lucide-react-native/icons/x';
import { createContext, useContext, type ReactElement, type ReactNode } from 'react';
import { Pressable, View, type PressableProps, type ViewProps } from 'react-native';

import { BottomPanel } from '../../../lib/bottom-panel';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { renderWith } from '../../../lib/render';
import { useControllableState } from '../../../lib/use-controllable-state';
import { Crossfade, textKey } from '../../feedback/shared/crossfade';
import { IconButton } from '../../forms/button/icon-button';
import { Heading, Text } from '../../typography/text';
import { SheetOnPhonesContext } from './sheet-on-phones';

/** The Figma "Style" property. */
export type SheetVariant = 'edge' | 'floating';

interface SheetState {
  open: boolean;
  setOpen: (open: boolean) => void;
  variant: SheetVariant;
  disablePointerDismissal: boolean;
}

const SheetContext = createContext<SheetState | null>(null);

function useSheet(part: string) {
  const sheet = useContext(SheetContext);
  if (!sheet) throw new Error(`${part} must be inside a Sheet`);
  return sheet;
}

export interface SheetProps {
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Flush with the bottom edge, or 12px away from the edges.
   * @default 'edge'
   */
  variant?: SheetVariant;
  /**
   * A press outside and a swipe leave it open.
   * @default false
   */
  disablePointerDismissal?: boolean;
  children: ReactNode;
}

/**
 * A panel that slides up from the bottom edge, over the screen: the web
 * library's `Drawer` with `side="bottom"`, under the same prop names.
 */
export function Sheet({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  variant = 'edge',
  disablePointerDismissal = false,
  children,
}: SheetProps) {
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  return (
    <SheetContext value={{ open, setOpen, variant, disablePointerDismissal }}>
      {children}
    </SheetContext>
  );
}

export interface SheetTriggerProps extends PressableProps {
  /** The button that opens or closes: `render={<Button />}`. */
  render?: ReactElement;
  children?: ReactNode;
}

function Toggle({ to, render, children, onPress, ...props }: SheetTriggerProps & { to: boolean }) {
  const sheet = useSheet(to ? 'SheetTrigger' : 'SheetClose');
  const own = {
    ...props,
    ...(to && { 'aria-expanded': sheet.open }),
    onPress: (event: Parameters<NonNullable<PressableProps['onPress']>>[0]) => {
      onPress?.(event);
      sheet.setOpen(to);
    },
    ...(children !== undefined && { children }),
  };
  return render ? (
    renderWith(render, own)
  ) : (
    <Pressable accessibilityRole="button" {...own}>
      {children}
    </Pressable>
  );
}

/** Opens the sheet. */
export function SheetTrigger(props: SheetTriggerProps) {
  return <Toggle {...props} to />;
}

/** Closes the sheet. */
export function SheetClose(props: SheetTriggerProps) {
  return <Toggle {...props} to={false} />;
}

export interface SheetContentProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** The heading, and the name of the sheet. */
  title: ReactNode;
  /** The text under the title. */
  description?: ReactNode;
  /** The buttons, aligned to the end. */
  actions?: ReactNode;
  /** Name of the close button in the corner. @default 'Close' */
  closeLabel?: string;
  /**
   * The close button in the corner. Without it, give the sheet another way out
   * that a screen reader can reach, such as a button in the footer. @default true
   */
  closeButton?: boolean;
  /** The grip at the top. @default true */
  handle?: boolean;
  children?: ReactNode;
}

/** The panel, its backdrop included. What does not fit scrolls. */
export function SheetContent({
  className,
  title,
  description,
  actions,
  closeLabel = 'Close',
  closeButton = true,
  handle = true,
  children,
  ...props
}: SheetContentProps) {
  const sheet = useSheet('SheetContent');
  const sheetOnPhones = useContext(SheetOnPhonesContext);

  return (
    <BottomPanel
      open={sheet.open}
      onOpenChange={sheet.setOpen}
      floating={sheet.variant === 'floating'}
      dismissible={!sheet.disablePointerDismissal}
      handle={handle}
    >
      {/* The panel is drawn elsewhere in the tree, out of the reach of the context. */}
      <SheetOnPhonesContext value={sheetOnPhones}>
        <SheetContext value={sheet}>
          <View
            role="dialog"
            aria-label={readText(title)}
            {...props}
            className={cn('gap-3 px-5', className)}
          >
            <View className="flex-row items-center gap-2">
              <Crossfade swapKey={textKey(title)} className="min-w-0 flex-1">
                <Heading level="h4">{title}</Heading>
              </Crossfade>
              {closeButton ? (
                <IconButton
                  variant="ghost"
                  aria-label={closeLabel}
                  onPress={() => sheet.setOpen(false)}
                >
                  <X />
                </IconButton>
              ) : null}
            </View>
            {/* Each takes its gap with it as it goes. */}
            <View className="gap-3">
              <Collapse open={present(description)} gap={12}>
                <Crossfade swapKey={textKey(description)}>
                  <Text size="md" tone="muted">
                    {description}
                  </Text>
                </Crossfade>
              </Collapse>
              <Collapse open={present(children)} gap={12}>
                <View className="gap-1">{children}</View>
              </Collapse>
              <Collapse open={present(actions)} gap={12}>
                <View className="flex-row flex-wrap justify-end gap-2 pt-3">{actions}</View>
              </Collapse>
            </View>
          </View>
        </SheetContext>
      </SheetOnPhonesContext>
    </BottomPanel>
  );
}
