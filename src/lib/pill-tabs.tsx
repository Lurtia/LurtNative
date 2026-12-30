import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from './animated';
import { moveTransition } from './motion';
import { Text } from '../components/typography/text';

export interface PillTab {
  value: string;
  label: ReactNode;
}

/**
 * Small pills that switch a `CodeBlock` or a `MarkdownEditor` between its
 * views. The picked one is marked by a pill that slides to it. A stand-in until
 * `Tabs` is in the library.
 */
export function PillTabs({
  tabs,
  value,
  onValueChange,
  label,
}: {
  tabs: readonly PillTab[];
  value: string | undefined;
  onValueChange: (value: string) => void;
  label: string;
}) {
  const [places, setPlaces] = useState<Record<string, { x: number; width: number }>>({});
  const place = value === undefined ? undefined : places[value];
  const reduced = useReducedMotion();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      // It takes the rest of the row it stands in.
      className="min-w-0 flex-1"
      contentContainerClassName="items-center"
    >
      <View
        accessibilityRole="tablist"
        aria-label={label}
        className="flex-row gap-0.5 rounded-control bg-row p-0.5"
      >
        {place ? (
          <AnimatedView
            pointerEvents="none"
            className="absolute top-0.5 bottom-0.5 rounded-control bg-surface-raised shadow-elevation-1"
            style={[
              { left: place.x, width: place.width },
              moveTransition(['left', 'width'], 'base', reduced),
            ]}
          />
        ) : null}
        {tabs.map((tab) => {
          const selected = tab.value === value;
          return (
            <Pressable
              key={tab.value}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              aria-selected={selected}
              hitSlop={{ top: 8, bottom: 8 }}
              onPress={() => onValueChange(tab.value)}
              onLayout={(event) => {
                const { x, width } = event.nativeEvent.layout;
                setPlaces((all) =>
                  all[tab.value]?.x === x && all[tab.value]?.width === width
                    ? all
                    : { ...all, [tab.value]: { x, width } },
                );
              }}
              className="h-7 justify-center px-3 web:cursor-pointer"
            >
              {typeof tab.label === 'string' ? (
                <Text size="xs" weight="medium" tone={selected ? 'default' : 'muted'}>
                  {tab.label}
                </Text>
              ) : (
                tab.label
              )}
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}
