import { type ComponentRef, type Ref } from 'react';
import type { ViewProps, View } from 'react-native';

/** One set of values: a colour, a name in the legend and a value for the screen reader. */
export interface ChartSeries {
  /** Finds the series' values in the data. */
  key: string;
  /** Shown in the legend and the tooltip, and read out. */
  label: string;
  /**
   * A colour React Native understands, such as `#7c3aed`. Without one the first
   * three series take `chart-1` to `chart-3` and any further one is grey:
   * colours are never repeated. A series keeps its colour when others come and go.
   */
  color?: string;
}

/** One category of a bar or line chart. */
export interface ChartDatum {
  /** Names the category on the axis: "Oct". */
  label: string;
  /** A longer name for the tooltip and the screen reader: "October". @default label */
  title?: string;
  /** Follows the category when the data changes. @default label */
  key?: string;
  /** By series key. `null` or missing is no value, not zero. */
  values: Readonly<Record<string, number | null | undefined>>;
}

/** A dashed horizontal line across a chart, such as a target or a median. */
export interface ChartReference {
  /** Follows the line when the references change. @default label */
  key?: string;
  value: number;
  label: string;
}

export interface ChartBaseProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** The height of the plot, the x axis included. @default 240 */
  height?: number;
  /** Writes a value in the tooltip. Defaults to English digits: "12,480". */
  formatValue?: (value: number) => string;
  /** Writes a value on the value axis. @default formatValue */
  formatTick?: (value: number) => string;
  /** Shown in place of the plot when there is nothing to draw. @default 'No data' */
  emptyMessage?: string;
  /** Names the list of series. @default 'Legend' */
  legendLabel?: string;
  /**
   * The point whose tooltip shows, or `null` for none, when you control it. A
   * finger and the screen reader ask to change it.
   */
  activeIndex?: number | null;
  /** The point shown at first, when `activeIndex` is not given. @default null */
  defaultActiveIndex?: number | null;
  /** A finger or the screen reader asks for another point, or for none. */
  onActiveIndexChange?: (index: number | null) => void;
  /** Names the chart. @default 'Chart' */
  'aria-label'?: string;
  ref?: Ref<ComponentRef<typeof View>>;
}
