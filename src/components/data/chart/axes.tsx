import { View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import { AnimatedView } from '../../../lib/animated';
import { fade, stateTransition } from '../../../lib/motion';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import { along, uniqueKeys, type Axis } from './scale';
import type { ChartReference } from './types';
import { useGlide } from './use-glide';

const motion = fade('base', 'fast');
/** The room of the axis below a plot. */
export const AXIS_HEIGHT = 24;

export function TickText({ children, hidden }: { children: string; hidden?: boolean }) {
  return (
    // Two views: a layout animation would overwrite an opacity on its own view.
    <AnimatedView key={children} entering={motion.entering} exiting={motion.exiting}>
      <AnimatedView style={[{ opacity: hidden ? 0 : 1 }, stateTransition(['opacity'])]}>
        <Text size="2xs" tone="muted" numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {children}
        </Text>
      </AnimatedView>
    </AnimatedView>
  );
}

/** A grid line across the plot with its value at the start. */
function Row({ at, gutter, label }: { at: number; gutter: number; label: string }) {
  const top = useGlide(at);
  const start = useGlide(gutter);
  const place = useAnimatedStyle(() => ({ top: top.value }));
  const line = useAnimatedStyle(() => ({ left: start.value }));
  return (
    <AnimatedView
      entering={motion.entering}
      exiting={motion.exiting}
      className="absolute inset-x-0 h-0"
      style={place}
    >
      <View className="absolute -top-2 left-0">
        <TickText>{label}</TickText>
      </View>
      <Animated.View style={[{ position: 'absolute', right: 0, top: 0 }, line]}>
        <View className="h-px bg-divider" />
      </Animated.View>
    </AnimatedView>
  );
}

/** A grid line down the plot with its value below. */
function Column({ at, height, label }: { at: number; height: number; label: string }) {
  const left = useGlide(at);
  const place = useAnimatedStyle(() => ({ left: left.value }));
  return (
    <AnimatedView
      entering={motion.entering}
      exiting={motion.exiting}
      className="absolute inset-y-0 w-0"
      style={place}
    >
      <View
        className="absolute left-0 top-0 w-px bg-divider"
        style={{ height: Math.max(0, height - AXIS_HEIGHT) }}
      />
      <View className="absolute bottom-0 -left-8 w-16 items-center">
        <TickText>{label}</TickText>
      </View>
    </AnimatedView>
  );
}

/**
 * Grid lines and their values, in a box of `width` by `height`. The lines go
 * across it and the values stand at the start, or, `vertical`, the lines stand
 * and the values are below.
 */
export function ValueAxis({
  scale,
  format,
  gutter,
  width,
  height,
  vertical = false,
}: {
  scale: Axis | null;
  format: (value: number) => string;
  /** Where the lines start, from the start. */
  gutter: number;
  width: number;
  height: number;
  vertical?: boolean;
}) {
  return (
    <>
      {(scale?.ticks ?? []).map((tick, index) => {
        const at = along(tick, scale!);
        return vertical ? (
          <Column key={index} at={at * width} height={height} label={format(tick)} />
        ) : (
          <Row key={index} at={(1 - at) * height} gutter={gutter} label={format(tick)} />
        );
      })}
    </>
  );
}

export interface PlacedLabel {
  key: string;
  label: string;
  /** 0 to 1 along the axis. */
  at: number;
}

const LABEL_WIDTH = 64;

function Bottom({ at, label, hidden }: { at: number; label: string; hidden: boolean }) {
  const left = useGlide(at - LABEL_WIDTH / 2);
  const place = useAnimatedStyle(() => ({ left: left.value }));
  return (
    <AnimatedView
      entering={motion.entering}
      exiting={motion.exiting}
      className="absolute bottom-0 items-center"
      style={[{ width: LABEL_WIDTH }, place]}
    >
      <TickText hidden={hidden}>{label}</TickText>
    </AnimatedView>
  );
}

/**
 * Names along the bottom, each centred on its place. Where they would run into
 * each other only every second or third one shows.
 */
export function BottomLabels({ labels, width }: { labels: PlacedLabel[]; width: number }) {
  const longest = Math.max(0, ...labels.map((each) => each.label.length));
  const spacing =
    labels.length > 1 ? (width * (labels.at(-1)!.at - labels[0]!.at)) / (labels.length - 1) : width;
  const step = width > 0 && spacing > 0 ? Math.ceil((longest * 6 + 8) / spacing) : 1;
  return (
    <>
      {labels.map((each, index) => (
        <Bottom
          key={each.key}
          at={each.at * width}
          label={each.label}
          hidden={index % step !== 0}
        />
      ))}
    </>
  );
}

function Reference({ at, width, label }: { at: number; width: number; label: string }) {
  const color = useColor('line-input');
  const top = useGlide(at);
  const place = useAnimatedStyle(() => ({ top: top.value }));
  return (
    <AnimatedView
      entering={motion.entering}
      exiting={motion.exiting}
      testID="chart-reference"
      className="absolute inset-x-0 h-0"
      style={place}
    >
      <View className="absolute left-0 top-0">
        <Svg width={width} height={1}>
          <Line x1={0} y1={0.5} x2={width} y2={0.5} stroke={color} strokeDasharray="4 4" />
        </Svg>
      </View>
      <View className="absolute bottom-0.5 right-0">
        <TickText>{label}</TickText>
      </View>
    </AnimatedView>
  );
}

/** Dashed lines across the plot, each with its name at the end. */
export function References({
  references,
  scale,
  width,
  height,
}: {
  references: readonly ChartReference[];
  scale: Axis;
  width: number;
  height: number;
}) {
  const keys = uniqueKeys(references.map((each) => each.key ?? each.label));
  return (
    <>
      {references.map((each, index) => (
        <Reference
          key={keys[index]}
          at={(1 - along(each.value, scale)) * height}
          width={width}
          label={each.label}
        />
      ))}
    </>
  );
}
