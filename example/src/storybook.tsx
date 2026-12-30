import { IconButton } from '@lurtia/lurt-native';
import { X } from 'lucide-react-native';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import StorybookUI from '../.rnstorybook';

/** Storybook over the whole screen, with a way back to the showcase. */
export function Storybook({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1">
      <StorybookUI />
      <View className="absolute end-3" style={{ top: insets.top + 4 }}>
        <IconButton variant="secondary" aria-label="Close Storybook" onPress={onClose}>
          <X />
        </IconButton>
      </View>
    </View>
  );
}
