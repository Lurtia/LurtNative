import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { stateTransition } from '../../../lib/motion';

/**
 * A fill that fades in behind what it belongs to. A background that turned from
 * `transparent` would pass through a darker grey on the way.
 */
export function Wash({
  shown,
  className,
  pressed = false,
  instant = false,
}: {
  shown: boolean;
  className: string;
  pressed?: boolean;
  instant?: boolean;
}) {
  return (
    <AnimatedView
      aria-hidden
      pointerEvents="none"
      className={cn('absolute inset-0', className)}
      style={[{ opacity: shown ? 1 : 0 }, !instant && stateTransition(['opacity'], pressed)]}
    />
  );
}
