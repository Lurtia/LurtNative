import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { durations } from '../../../theme/tokens';

/**
 * It clips as `hidden` does, but does not limit what its content may measure:
 * under `hidden`, text in a closed box would measure nothing and stay closed.
 */
export const clip = { overflow: 'scroll' } as const;

/** What the soft shadow of a card needs around it to fade out unclipped: it falls downwards. */
export const shadowRoom = { around: 24, below: 44 } as const;

export interface CollapseProps {
  /** Whether the content is there. It opens and closes its own room. @default true */
  shown?: boolean;
  /** Opens from nothing when first mounted, instead of just being there. @default false */
  appear?: boolean;
  /** The gap of the column around it, which closes with it. @default 0 */
  gap?: number;
  /**
   * Room around the content that is not clipped, for a shadow. It takes no
   * space in the layout. @default 0
   */
  bleed?: number;
  /** The same below the content, where a shadow falls further. @default bleed */
  bleedBottom?: number;
  /** Goes on the box that opens and closes. */
  className?: string;
  /** Goes on the box that holds the content and is measured. */
  contentClassName?: string;
  /** Runs once it has closed and its content is gone. */
  onClosed?: () => void;
  children?: ReactNode;
}

/**
 * Content that comes and goes without a jump: it fades while its room opens or
 * closes, and follows the content when that grows or shrinks. Under reduced
 * motion the room changes at once and only the fade is left.
 */
export function Collapse({
  shown = true,
  appear = false,
  gap = 0,
  bleed = 0,
  bleedBottom = bleed,
  className,
  contentClassName,
  onClosed,
  children,
}: CollapseProps) {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(shown);
  if (shown && !mounted) setMounted(true);
  // What is there from the start takes its height from its content.
  const [still, setStill] = useState(shown && !appear);
  if (!shown && still) setStill(false);
  const [height, setHeight] = useState<number>();
  // It has to be drawn closed once before it can open.
  const [ready, setReady] = useState(still);
  // What it showed last, so that it does not empty while it closes.
  const [kept, setKept] = useState(children);
  if (shown && kept !== children) setKept(children);

  useEffect(() => {
    if (!mounted || ready) return;
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, [mounted, ready]);

  const closed = useEffectEvent(() => {
    setMounted(false);
    setHeight(undefined);
    setReady(false);
    onClosed?.();
  });
  useEffect(() => {
    if (shown || !mounted) return;
    const timer = setTimeout(closed, durations.base);
    return () => clearTimeout(timer);
  }, [shown, mounted]);

  if (!mounted) return null;
  const open = shown && ready && (still || height !== undefined);

  return (
    <AnimatedView
      pointerEvents={shown ? 'box-none' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      className={className}
      style={[
        clip,
        bleed ? { marginHorizontal: -bleed } : undefined,
        still && height === undefined
          ? bleed
            ? { marginTop: -bleed, marginBottom: -bleedBottom }
            : undefined
          : {
              height: open ? (height ?? 'auto') : 0,
              marginTop: open ? -bleed : -gap,
              marginBottom: open ? -bleedBottom : 0,
              opacity: open ? 1 : 0,
            },
        // The fade holds under reduced motion.
        {
          transitionProperty: ['height', 'marginTop', 'marginBottom', 'opacity'],
          transitionDuration: reduced ? [0, 0, 0, durations.quick] : durations.base,
        } as object,
      ]}
    >
      {/* It does not shrink to the height set on its parent, so it measures itself. */}
      <View
        pointerEvents="box-none"
        className="shrink-0"
        style={bleed ? { padding: bleed, paddingBottom: bleedBottom } : undefined}
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
      >
        <View pointerEvents="box-none" className={contentClassName}>
          {shown ? children : kept}
        </View>
      </View>
    </AnimatedView>
  );
}
