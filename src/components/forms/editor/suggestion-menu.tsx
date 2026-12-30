import X from 'lucide-react-native/icons/x';
import {
  isValidElement,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { ScrollView, View } from 'react-native';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { fade, layout, stateTransition } from '../../../lib/motion';
import { RevealContext } from '../../../lib/reveal';
import { Spinner } from '../../../lib/spinner';
import { useAnnouncement } from '../../../lib/use-announcement';
import { useColor } from '../../../theme/use-theme';
import { Avatar } from '../../data/avatar';
import { Text } from '../../typography/text';
import { IconButton } from '../button/icon-button';

export interface Suggestion {
  key: string;
  label: string;
  description?: string | undefined;
  hint?: string | undefined;
  icon?: ReactNode;
}

export interface SuggestionMenuProps {
  open: boolean;
  items: readonly Suggestion[];
  /** Shown over the rows. */
  label: string;
  loading: boolean;
  loadingLabel: string;
  closeLabel: string;
  /** Said as the list opens and narrows. */
  announcement: string;
  onPick: (key: string) => void;
  onClose: () => void;
}

const motion = fade('quick', 'fast');
const rowLayout = layout('quick');

function Row({ item, onPick }: { item: Suggestion; onPick: (key: string) => void }) {
  const [pressed, setPressed] = useState(false);
  const color = useColor('text-muted');
  const name = [item.label, item.description, item.hint].filter(Boolean).join(', ');
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={() => onPick(item.key)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      entering={motion.entering}
      layout={rowLayout}
      className={cn(
        'min-h-11 flex-row items-center gap-3 rounded-lg px-3 py-1.5 web:cursor-pointer web:outline-none',
        pressed ? 'bg-surface-hover' : 'bg-surface',
      )}
      style={stateTransition(['backgroundColor'], pressed)}
    >
      {item.icon === undefined ? null : (
        <View
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          className="min-w-6 items-center justify-center"
        >
          {typeof item.icon === 'string' ? (
            <Text size="lg">{item.icon}</Text>
          ) : isValidElement(item.icon) && item.icon.type === Avatar ? (
            // It has a size and a colour of its own, which are not those of an icon.
            item.icon
          ) : (
            renderIcon(item.icon, { size: 16, color })
          )}
        </View>
      )}
      <View className="min-w-0 flex-1">
        <Text size="md" numberOfLines={1}>
          {item.label}
        </Text>
        {item.description ? (
          <Text size="xs" tone="muted" numberOfLines={1}>
            {item.description}
          </Text>
        ) : null}
      </View>
      {item.hint ? (
        <Text size="xs" tone="muted">
          {item.hint}
        </Text>
      ) : null}
    </AnimatedPressable>
  );
}

/**
 * The list `@`, `/` and a character of the caller's open. It is docked under the
 * text rather than floating by the caret: a native input does not say where its
 * caret is.
 */
export function SuggestionMenu({
  open,
  items,
  label,
  loading,
  loadingLabel,
  closeLabel,
  announcement,
  onPick,
  onClose,
}: SuggestionMenuProps) {
  const color = useColor('text-muted');
  useAnnouncement(open, announcement);
  const list = useRef<ComponentRef<typeof View>>(null);
  const tall = useRef(0);
  const reveal = useContext(RevealContext);
  // Opened again, all of it is new.
  useEffect(() => {
    if (!open) tall.current = 0;
  }, [open]);

  return (
    <AutoHeight>
      {open ? (
        <AnimatedView
          entering={motion.entering}
          exiting={motion.exiting}
          className="border-t border-divider px-1 pb-1"
          ref={list}
          onLayout={(event) => {
            const { height } = event.nativeEvent.layout;
            reveal?.(list.current, height - tall.current);
            tall.current = height;
          }}
        >
          <View className="flex-row items-center justify-between ps-3">
            <Text
              size="2xs"
              tone="muted"
              accessibilityRole="header"
              className="text-overline-sm uppercase"
            >
              {label}
            </Text>
            <IconButton variant="ghost-neutral" aria-label={closeLabel} onPress={onClose}>
              <X />
            </IconButton>
          </View>
          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="always"
            // Five rows and a glimpse of the next.
            style={{ maxHeight: 242, flexGrow: 0 }}
          >
            {loading && items.length === 0 ? (
              <View className="min-h-11 flex-row items-center gap-3 px-3">
                <Spinner size={16} color={color} />
                <Text size="md" tone="muted">
                  {loadingLabel}
                </Text>
              </View>
            ) : (
              items.map((item) => <Row key={item.key} item={item} onPick={onPick} />)
            )}
          </ScrollView>
        </AnimatedView>
      ) : null}
    </AutoHeight>
  );
}
