import {
  Children,
  cloneElement,
  isValidElement,
  useState,
  type ReactElement,
  type ReactNode,
  type ComponentRef,
  type Ref,
} from 'react';
import {
  useWindowDimensions,
  View,
  type PressableProps,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, layout, moveTransition } from '../../../lib/motion';
import { renderWith } from '../../../lib/render';

/** The Figma "Columns" of a grid. */
export type GridColumns = 1 | 2 | 3 | 4 | 6 | 12;
/** The Figma "Gap" of a grid, in points. */
export type GridGap = 8 | 16 | 24;
/** `base` is every width; the others start at the theme's breakpoint. */
export type GridBreakpoint = 'base' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

const breakpoints: Record<GridBreakpoint, number> = {
  base: 0,
  xs: 360,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
};

export interface GridProps extends ViewProps {
  className?: string;
  /**
   * A number of equal columns, or one for each width of the window it changes
   * at: `{ base: 1, sm: 2, lg: 4 }`. A width left out keeps the number below it.
   * @default 1
   */
  columns?: GridColumns | Partial<Record<GridBreakpoint, GridColumns>>;
  /** The space between columns and between rows. @default 8 */
  gap?: GridGap;
  /** Another element to draw the grid as. */
  render?: ReactElement;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** How many columns there are in a window of this width. */
export function columnsAt(columns: NonNullable<GridProps['columns']>, width: number) {
  if (typeof columns === 'number') return columns;
  let count: GridColumns = 1;
  for (const name of Object.keys(breakpoints) as GridBreakpoint[]) {
    if (width >= breakpoints[name]) count = columns[name] ?? count;
  }
  return count;
}

/** The items of a row are as tall as the tallest, as in a grid on the web. */
function stretch(child: ReactNode) {
  if (!isValidElement<{ style?: StyleProp<ViewStyle> | PressableProps['style'] }>(child)) {
    return child;
  }
  const { style } = child.props;
  const grow = { flexGrow: 1 };
  return cloneElement(child, {
    // A Pressable may take a function of its state.
    style: typeof style === 'function' ? (state) => [grow, style(state)] : [grow, style],
  });
}

/**
 * Places items in equal columns. Items that come and go fade, and the others
 * move over, also when the number of columns changes.
 */
export function Grid({
  columns = 1,
  gap = 8,
  className,
  style,
  render,
  children,
  ...props
}: GridProps) {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [height, setHeight] = useState<number>();
  const count = columnsAt(columns, width);

  const own = {
    ...props,
    className: cn('w-full min-w-0', className),
    // The height eases, so that what is below does not jump. Nothing is clipped:
    // the shadows of the items reach past the edges.
    style: [
      height !== undefined && [{ height }, moveTransition(['height'], 'base', reduced)],
      style,
    ],
    children: (
      <View className="shrink-0" onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
        {/* Half a gap around every cell, taken back at the edges. */}
        <View className="flex-row flex-wrap" style={{ margin: -gap / 2 }}>
          <LayoutAnimationConfig skipEntering>
            {Children.toArray(children)
              .filter(isValidElement)
              .map((child) => (
                <AnimatedView
                  key={child.key}
                  {...fade()}
                  layout={layout()}
                  // Rounded down, so that the last column never drops to a new row.
                  style={{ width: `${Math.floor(100000 / count) / 1000}%`, padding: gap / 2 }}
                >
                  {stretch(child)}
                </AnimatedView>
              ))}
          </LayoutAnimationConfig>
        </View>
      </View>
    ),
  };
  return render ? renderWith(render, own) : <AnimatedView {...own} />;
}
