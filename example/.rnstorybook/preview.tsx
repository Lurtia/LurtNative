import type { Preview } from '@storybook/react-native';
import { View } from 'react-native';

const preview: Preview = {
  decorators: [
    (Story) => (
      // The theme is the one picked in the showcase.
      <View className="flex-1 bg-bg p-4">
        <Story />
      </View>
    ),
  ],
};

export default preview;
