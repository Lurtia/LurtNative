import FileText from 'lucide-react-native/icons/file-text';
import X from 'lucide-react-native/icons/x';
import { View } from 'react-native';

import { AnimatedView } from '../../../lib/animated';
import { layout, usePresenceMotion } from '../../../lib/motion';
import { useColor } from '../../../theme/use-theme';
import { IconButton } from '../../forms/button/icon-button';
import { Text } from '../../typography/text';

const pillLayout = layout('quick');

/** A file waiting to be sent. */
export function AttachmentPill({
  name,
  removeLabel,
  disabled,
  appear,
  onRemove,
}: {
  name: string;
  removeLabel: string;
  disabled: boolean;
  /** Fades in: it was added, not there from the start. */
  appear: boolean;
  onRemove: () => void;
}) {
  const accent = useColor('accent');
  const motion = usePresenceMotion({ scale: 0.9, enter: 'quick', exit: 'fast' });
  return (
    <AnimatedView
      entering={appear ? motion.entering : undefined}
      exiting={motion.exiting}
      layout={pillLayout}
      className="h-11 max-w-full flex-row items-center gap-2 rounded-control bg-row ps-3.5 pe-1.5"
    >
      <View aria-hidden>
        <FileText size={18} color={accent} />
      </View>
      <Text size="sm" weight="medium" numberOfLines={1} className="min-w-0 shrink">
        {name}
      </Text>
      <IconButton
        aria-label={`${removeLabel} ${name}`}
        variant="ghost-neutral"
        disabled={disabled}
        onPress={onRemove}
      >
        <X />
      </IconButton>
    </AnimatedView>
  );
}
