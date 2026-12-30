import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { Avatar } from './avatar';
import { AvatarGroup } from './avatar-group';
import type { AvatarColor, AvatarSize } from './avatar-variants';

const sizes: AvatarSize[] = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];
const colors: AvatarColor[] = ['blue', 'violet', 'pink', 'green', 'amber', 'cyan'];
const photo = 'https://picsum.photos/id/64/144/144';

const meta = {
  title: 'Data/Avatar',
  component: Avatar,
  args: { size: 'lg', initials: 'AK', color: 'blue', status: false },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    color: { control: 'select', options: colors },
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => (
    <View className="flex-row flex-wrap items-center gap-3">
      {sizes.map((size) => (
        <Avatar key={size} size={size} initials="AK" color="violet" status />
      ))}
    </View>
  ),
};

export const Colors: Story = {
  render: () => (
    <View className="flex-row flex-wrap items-center gap-3">
      <Avatar size="lg" />
      <Avatar size="lg" initials="MN" />
      {colors.map((color) => (
        <Avatar key={color} size="lg" color={color} initials="AK" />
      ))}
    </View>
  ),
};

export const Picture: Story = {
  render: () => (
    <View className="flex-row items-center gap-3">
      <Avatar size="xl" src={photo} initials="AK" alt="Anna Kowalska" status />
      <Avatar size="xl" src="https://lurt.invalid/none.jpg" initials="MN" alt="Marek Nowak" />
    </View>
  ),
};

function Changing() {
  const [people, setPeople] = useState(['AK', 'MN', 'JS']);
  const all = ['AK', 'MN', 'JS', 'PW', 'EL'];
  return (
    <View className="gap-4">
      <AvatarGroup size="lg" aria-label="Members">
        {people.map((person) => (
          <Avatar key={person} initials={person} color={colors[all.indexOf(person)]} />
        ))}
        <Avatar key="more" initials="+5" alt="5 more" />
      </AvatarGroup>
      <View className="flex-row gap-2">
        <Button
          variant="secondary"
          onPress={() => {
            const next = all.find((person) => !people.includes(person));
            if (next) setPeople([...people, next]);
          }}
        >
          Add
        </Button>
        <Button variant="secondary" onPress={() => setPeople(people.slice(1))}>
          Remove
        </Button>
      </View>
    </View>
  );
}

export const Group: Story = { render: () => <Changing /> };
