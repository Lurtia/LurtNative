import type { Meta, StoryObj } from '@storybook/react-native';
import { ChevronLeft, ChevronRight, Ellipsis } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../button/button';
import { IconButton } from '../button/icon-button';
import { ButtonGroup } from './button-group';

const meta = {
  title: 'Forms/ButtonGroup',
  component: ButtonGroup,
  args: { variant: 'primary', size: 'sm', orientation: 'horizontal', disabled: false },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'soft'] },
    size: { control: 'inline-radio', options: ['2xs', 'xs', 'sm', 'md', 'lg'] },
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
  },
  render: (args) => (
    <ButtonGroup {...args}>
      <Button>Day</Button>
      <Button>Week</Button>
      <Button>Month</Button>
    </ButtonGroup>
  ),
} satisfies Meta<typeof ButtonGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Growing() {
  const [more, setMore] = useState(false);
  return (
    <ButtonGroup variant="soft" size="md">
      <Button onPress={() => setMore(!more)}>{more ? 'Fewer' : 'More'}</Button>
      <Button>Copy</Button>
      {more ? <Button>Share</Button> : null}
    </ButtonGroup>
  );
}

export const Examples: Story = {
  render: () => (
    <View className="gap-4">
      <ButtonGroup variant="secondary">
        <IconButton aria-label="Previous">
          <ChevronLeft />
        </IconButton>
        <Button>Today</Button>
        <IconButton aria-label="Next">
          <ChevronRight />
        </IconButton>
      </ButtonGroup>
      <ButtonGroup>
        <Button>Save</Button>
        <IconButton aria-label="More ways to save">
          <Ellipsis />
        </IconButton>
      </ButtonGroup>
      <Growing />
      <ButtonGroup variant="secondary" orientation="vertical">
        <Button>Rename</Button>
        <Button>Move</Button>
        <Button>Delete</Button>
      </ButtonGroup>
      <ButtonGroup disabled>
        <Button>Day</Button>
        <Button>Week</Button>
      </ButtonGroup>
    </View>
  ),
};
