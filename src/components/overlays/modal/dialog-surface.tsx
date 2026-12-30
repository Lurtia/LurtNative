// What Modal and AlertDialog share: the dimmed page, the panel in the middle
// with its motion, and the sheet it turns into on a phone. Not exported.
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedView } from '../../../lib/animated';
import { BottomPanel } from '../../../lib/bottom-panel';
import { cn } from '../../../lib/cn';
import { moveTransition } from '../../../lib/motion';
import { useKeyboardHeight } from '../../../lib/use-keyboard-height';
import { Backdrop } from '../shared/backdrop';
import { OverlayModal, useOpenProgress } from '../shared/overlay-modal';

/** Between the dialog and the edges of the screen. */
const margin = 16;

export interface DialogSurfaceProps {
  open: boolean;
  /** Android's back button and a screen reader's escape gesture. */
  onRequestClose: () => void;
  /** Whether a press outside, and a swipe of the sheet, close it. */
  dismissible: boolean;
  /** A sheet from the bottom edge instead of a dialog in the middle. */
  sheet: boolean;
  /** How wide it is, where the screen has room. */
  width: number;
  role: 'dialog' | 'alertdialog';
  /** The name of the dialog. */
  label: string | undefined;
  className?: string;
  children: ReactNode;
}

function Dialog({
  open,
  onRequestClose,
  dismissible,
  width,
  role,
  label,
  className,
  children,
}: DialogSurfaceProps) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const keyboard = useKeyboardHeight();
  const reduced = useReducedMotion();
  const progress = useOpenProgress(open);

  const motion = useAnimatedStyle(() => {
    const away = reduced ? 0 : 1 - progress.value;
    return {
      opacity: progress.value,
      transform: [{ translateY: away * 8 }, { scale: 1 - away * 0.04 }],
    };
  });

  return (
    <>
      <Backdrop progress={progress} onPress={dismissible ? onRequestClose : undefined} />
      <AnimatedView
        pointerEvents="box-none"
        className="items-center justify-center"
        style={[
          StyleSheet.absoluteFill,
          {
            paddingTop: insets.top + margin,
            paddingBottom: Math.max(insets.bottom, keyboard) + margin,
            paddingLeft: insets.left + margin,
            paddingRight: insets.right + margin,
          },
          moveTransition(['paddingBottom'], 'base', reduced),
        ]}
      >
        <Animated.View
          testID="dialog"
          role={role}
          aria-label={label}
          style={[
            {
              width: Math.min(width, window.width - insets.left - insets.right - margin * 2),
              maxHeight: '100%',
            },
            motion,
          ]}
        >
          {/* The shadow is on a box of its own, which the scroll does not clip. */}
          <View className={cn('shrink rounded-xl bg-surface-raised shadow-elevation-6', className)}>
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              className="grow-0 rounded-xl"
              contentContainerClassName="p-6"
            >
              {children}
            </ScrollView>
          </View>
        </Animated.View>
      </AnimatedView>
    </>
  );
}

/** The panel, its backdrop included. */
export function DialogSurface(props: DialogSurfaceProps) {
  const { open, onRequestClose, dismissible, sheet, role, label, className, children } = props;

  if (sheet) {
    return (
      <BottomPanel
        open={open}
        onOpenChange={onRequestClose}
        dismissible={dismissible}
        handle={dismissible}
        contentClassName="px-5"
      >
        <View
          testID="dialog"
          role={role}
          aria-label={label}
          className={cn(!dismissible && 'pt-1', className)}
        >
          {children}
        </View>
      </BottomPanel>
    );
  }

  return (
    <OverlayModal open={open} onRequestClose={onRequestClose}>
      <Dialog {...props} />
    </OverlayModal>
  );
}
