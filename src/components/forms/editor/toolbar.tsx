import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { cn } from '../../../lib/cn';
import { IconButton } from '../button/icon-button';

export interface ToolbarItem {
  key: string;
  label: string;
  icon: ReactNode;
  /** Makes it a toggle that shows whether the text at the caret has the format. */
  pressed?: boolean | undefined;
  disabled?: boolean | undefined;
}

/**
 * The toolbar of both editors: one line of buttons, which scrolls sideways where
 * the screen is too narrow for all of them.
 */
export function EditorToolbar({
  label,
  groups,
  disabled = false,
  onPress,
  className,
}: {
  label: string;
  /** Buttons that belong together; a line stands between the groups. */
  groups: readonly (readonly ToolbarItem[])[];
  disabled?: boolean;
  /** Called with the key of the pressed button. */
  onPress: (key: string) => void;
  className?: string;
}) {
  const shown = groups.filter((group) => group.length > 0);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // A button must not take the keyboard away from the text.
      keyboardShouldPersistTaps="always"
      style={{ flexGrow: 0 }}
    >
      <View
        role="toolbar"
        aria-label={label}
        className={cn('flex-row items-center gap-0.5', className)}
      >
        {shown.map((group, index) => (
          <View key={group[0]!.key} className="flex-row items-center gap-0.5">
            {index > 0 ? <View className="mx-1 h-4 w-px bg-line" /> : null}
            {group.map((item) => (
              <IconButton
                key={item.key}
                variant={item.pressed ? 'soft' : 'ghost-neutral'}
                aria-label={item.label}
                accessibilityState={
                  item.pressed === undefined ? undefined : { selected: item.pressed }
                }
                disabled={disabled || (item.disabled ?? false)}
                // Its neighbours take the room a larger target would.
                hitSlop={{ top: 6, bottom: 6 }}
                size="md"
                onPress={() => onPress(item.key)}
              >
                {item.icon}
              </IconButton>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
