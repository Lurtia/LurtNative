import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useWindowDimensions, View, type ViewProps } from 'react-native';

import { BottomPanel } from '../../../lib/bottom-panel';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { Crossfade, textKey } from '../../feedback/shared/crossfade';
import { Button } from '../../forms/button/button';
import { Text } from '../../typography/text';
import { Floating } from '../popover/floating';
import { afterClose } from '../shared/after-close';
import { MenuRow, type MenuRowProps } from '../shared/menu-row';
import { createDisclosure, Toggle, useDisclosure, type TriggerProps } from '../shared/toggle';

const { Context: ActionSheetContext, useParts: useActionSheet } = createDisclosure('ActionSheet');

/** How an action closes the sheet it is in. */
const CloseContext = createContext<(then?: () => void) => void>((then) => then?.());

export interface ActionSheetProps {
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

/**
 * A few things to do with what was pressed, and a way to do none of them: from
 * the bottom edge on a phone, by its trigger on a tablet.
 */
export function ActionSheet({
  open,
  defaultOpen = false,
  onOpenChange,
  children,
}: ActionSheetProps) {
  const state = useDisclosure(open, defaultOpen, onOpenChange);
  return <ActionSheetContext value={state}>{children}</ActionSheetContext>;
}

/** Opens the action sheet. Pass the button as `render`. */
export function ActionSheetTrigger(props: TriggerProps) {
  return <Toggle {...props} state={useActionSheet('ActionSheetTrigger')} to />;
}

export interface ActionSheetContentProps extends Omit<ViewProps, 'children'> {
  /** Merged with the classes of what holds the actions. */
  className?: string;
  /** What the actions are about. */
  title?: ReactNode;
  /** A line under it. */
  description?: ReactNode;
  /**
   * The button that does nothing but close, on a phone. A wide screen closes on a
   * press outside, as a popover does. @default 'Cancel'
   */
  cancelLabel?: string;
  /** `ActionSheetItem`s. */
  children?: ReactNode;
}

/** The actions, under what they are about. */
export function ActionSheetContent({
  className,
  title,
  description,
  cancelLabel = 'Cancel',
  children,
  'aria-label': ariaLabel,
  ...props
}: ActionSheetContentProps) {
  const sheet = useActionSheet('ActionSheetContent');
  const { width } = useWindowDimensions();
  const phone = width < 640;
  const { setOpen } = sheet;
  const close = useMemo(
    () => (then?: () => void) => {
      setOpen(false);
      afterClose(!phone, then);
    },
    [setOpen, phone],
  );
  const label = ariaLabel ?? readText(title);

  const body = (
    <ActionSheetContext value={sheet}>
      <CloseContext value={close}>
        <View {...props} role="menu" aria-label={label} className={cn('gap-1', className)}>
          <Collapse open={present(title) || present(description)} gap={4}>
            <View className="gap-0.5 border-b border-divider px-3.5 pt-1 pb-3">
              <Collapse open={present(title)}>
                <Crossfade swapKey={textKey(title)}>
                  <Text
                    size="md"
                    weight="semibold"
                    accessibilityRole="header"
                    className="text-center"
                  >
                    {title}
                  </Text>
                </Crossfade>
              </Collapse>
              <Collapse open={present(description)} gap={2}>
                <Crossfade swapKey={textKey(description)}>
                  <Text size="sm" tone="muted" className="text-center">
                    {description}
                  </Text>
                </Crossfade>
              </Collapse>
            </View>
          </Collapse>
          {children}
        </View>
      </CloseContext>
    </ActionSheetContext>
  );

  if (phone) {
    return (
      <BottomPanel
        open={sheet.open}
        onOpenChange={setOpen}
        floating
        handle={false}
        contentClassName="px-2"
      >
        {body}
        <View className="pt-2">
          <Button variant="secondary" size="lg" className="w-full" onPress={() => setOpen(false)}>
            {cancelLabel}
          </Button>
        </View>
      </BottomPanel>
    );
  }

  return (
    <Floating
      open={sheet.open}
      onClose={() => setOpen(false)}
      anchor={sheet.anchorRef}
      placement="bottom"
      align="center"
      width={280}
      contentClassName="p-surface"
    >
      {body}
    </Floating>
  );
}

export type ActionSheetItemProps = Pick<
  MenuRowProps,
  | 'variant'
  | 'icon'
  | 'unavailable'
  | 'disabled'
  | 'aria-label'
  | 'testID'
  | 'className'
  | 'style'
  | 'children'
> & {
  /**
   * Runs as the action is chosen. On a wide screen, once the sheet has closed, so
   * that it can open a dialog.
   */
  onPress?: () => void;
  /** Whether choosing it closes the sheet. @default true */
  closeOnClick?: boolean;
};

/** One action. */
export function ActionSheetItem({ onPress, closeOnClick = true, ...props }: ActionSheetItemProps) {
  const close = useContext(CloseContext);
  return (
    <MenuRow
      {...props}
      centered
      onPress={() => {
        if (closeOnClick) close(onPress);
        else onPress?.();
      }}
    />
  );
}
