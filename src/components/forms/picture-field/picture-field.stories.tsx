import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import type { FilePicker } from '../file-upload/picker';
import { PictureField } from './picture-field';

/** Gives a made-up picture, so the stories need no permissions. */
const picker: FilePicker = {
  library: async () => [
    {
      uri: `https://picsum.photos/seed/${Date.now()}/200`,
      name: 'photo.jpg',
      mimeType: 'image/jpeg',
    },
  ],
};

const meta = {
  title: 'Forms/PictureField',
  component: PictureField,
  args: {
    label: 'Profile photo',
    helper: 'PNG or JPG up to 5 MB',
    shape: 'circle',
    size: 'lg',
    disabled: false,
    picker,
  },
  argTypes: {
    shape: { control: 'inline-radio', options: ['circle', 'square'] },
    size: { control: 'inline-radio', options: ['md', 'lg'] },
  },
} satisfies Meta<typeof PictureField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <View className="gap-5">
      <PictureField picker={picker} label="Profile photo" initials="AK" />
      <PictureField picker={picker} label="Logo" shape="square" size="md" />
      <PictureField picker={picker} label="With an error" error="A photo is required" />
      <PictureField picker={picker} label="Disabled" disabled />
    </View>
  ),
};
