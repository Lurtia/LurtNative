import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { TextField } from '../../forms/text-field';
import { Text } from '../../typography/text';
import { KeyboardAvoidingContainer } from './keyboard-avoiding-container';
import { SafeArea } from './safe-area';

const meta = {
  title: 'Layout/SafeArea',
  component: SafeArea,
  render: () => (
    <View className="h-96">
      <SafeArea className="bg-surface-inset">
        <Text size="md">Clear of the notch and the home indicator.</Text>
      </SafeArea>
    </View>
  ),
} satisfies Meta<typeof SafeArea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AboveTheKeyboard: Story = {
  render: () => (
    <View className="h-96">
      <KeyboardAvoidingContainer footer={<Button>Send</Button>}>
        <TextField label="Message" />
      </KeyboardAvoidingContainer>
    </View>
  ),
};
