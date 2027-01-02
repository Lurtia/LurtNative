import type { ComponentRef, ReactNode, RefObject } from 'react';
import { View, type ViewProps } from 'react-native';

import { BottomPanel } from '../../../lib/bottom-panel';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { Crossfade, textKey } from '../../feedback/shared/crossfade';
import { Text } from '../../typography/text';
import { createDisclosure, Toggle, useDisclosure, type TriggerProps } from '../shared/toggle';
import { SheetOnPhonesContext, useSheetOnPhones } from '../sheet/sheet-on-phones';
import { Floating } from './floating';
import type { Align, Placement } from './place';

/** The side of its trigger a floating element opens on. */
export type OverlayPlacement = Placement;
/** Where along its side of the trigger a popup stands. */
export type OverlayAlign = Align;

const { Context: PopoverContext, useParts: usePopover } = createDisclosure('Popover');

export interface PopoverProps {
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

/** Holds the open state of a panel that floats by its trigger. */
export function Popover({ open, defaultOpen = false, onOpenChange, children }: PopoverProps) {
  const state = useDisclosure(open, defaultOpen, onOpenChange);
  return <PopoverContext value={state}>{children}</PopoverContext>;
}

/** Opens and closes the popover. Pass the button as `render`. */
export function PopoverTrigger(props: TriggerProps) {
  return <Toggle {...props} state={usePopover('PopoverTrigger')} to="toggle" />;
}

/** Closes the popover. Pass the button as `render`. */
export function PopoverClose(props: TriggerProps) {
  return <Toggle {...props} state={usePopover('PopoverClose')} to={false} />;
}

export interface PopoverContentProps extends Omit<ViewProps, 'children'> {
  /**
   * Merged last onto the panel. What is in it stacks in a column: for another
   * layout, such as a row or a grid, put a view of your own inside.
   */
  className?: string;
  /** The heading of the panel, which also names it. A change of it cross-fades. */
  title?: ReactNode;
  /** The text under the title. */
  description?: ReactNode;
  /**
   * The side of the trigger the panel opens on, the other one if it does not fit
   * there. While it is open, content that changes does not move it to another
   * side.
   * @default 'top'
   */
  placement?: OverlayPlacement;
  /** `start` and `end` follow the writing direction. @default 'center' */
  align?: Align;
  /**
   * With the arrow, the compact 220px hint of the Figma component. Without it,
   * the roomier 280px panel for controls.
   * @default true
   */
  arrow?: boolean;
  /**
   * Distance from the trigger to the panel; the arrow takes 7 of it.
   * @default 14, or 8 without the arrow
   */
  sideOffset?: number;
  /** Moves the panel along the side of the trigger. @default 0 */
  alignOffset?: number;
  /**
   * What the panel stands by, where that is not the trigger.
   * @default the trigger
   */
  anchor?: RefObject<ComponentRef<typeof View> | null>;
  /**
   * On a screen narrower than 640px, a sheet from the bottom edge over a dimmed
   * page, instead of a panel by the trigger.
   * @default false, or what a `SheetOnPhonesProvider` around it says
   */
  sheetOnPhones?: boolean;
  children?: ReactNode;
}

/** The floating panel. What does not fit the screen scrolls inside it. */
export function PopoverContent({
  className,
  title,
  description,
  placement = 'top',
  align = 'center',
  arrow = true,
  sideOffset = arrow ? 14 : 8,
  alignOffset,
  anchor,
  sheetOnPhones,
  children,
  'aria-label': ariaLabel,
  ...props
}: PopoverContentProps) {
  const popover = usePopover('PopoverContent');
  const sheet = useSheetOnPhones(sheetOnPhones, popover.open);
  const close = () => popover.setOpen(false);
  const label = ariaLabel ?? readText(title);

  const body = (
    <SheetOnPhonesContext value={sheetOnPhones ?? sheet}>
      <PopoverContext value={popover}>
        <View
          {...props}
          className={cn(
            arrow ? 'gap-1 p-4' : 'gap-3 p-5',
            sheet && 'gap-2 px-5 pb-0 pt-1',
            className,
          )}
        >
          {present(title) ? (
            <Crossfade swapKey={textKey(title)}>
              <Text
                size={arrow && !sheet ? 'md' : 'lg'}
                weight="semibold"
                accessibilityRole="header"
              >
                {title}
              </Text>
            </Crossfade>
          ) : null}
          <Collapse open={present(description)} gap={arrow ? 4 : 12}>
            <Crossfade swapKey={textKey(description)}>
              <Text size={sheet ? 'md' : 'sm'} tone="muted">
                {description}
              </Text>
            </Crossfade>
          </Collapse>
          {children}
        </View>
      </PopoverContext>
    </SheetOnPhonesContext>
  );

  if (sheet) {
    return (
      <BottomPanel open={popover.open} onOpenChange={popover.setOpen}>
        <View role="dialog" aria-label={label}>
          {body}
        </View>
      </BottomPanel>
    );
  }

  return (
    <Floating
      open={popover.open}
      onClose={close}
      anchor={anchor ?? popover.anchorRef}
      placement={placement}
      align={align}
      sideOffset={sideOffset}
      alignOffset={alignOffset}
      arrow={arrow}
      width={arrow ? 220 : 280}
      role="dialog"
      label={label}
    >
      {body}
    </Floating>
  );
}
