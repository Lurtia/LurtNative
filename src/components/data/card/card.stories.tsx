import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { Card, CardActions, CardDescription, CardTitle, type CardVariant } from './card';

const variants: CardVariant[] = ['elevated', 'soft', 'outlined', 'flat'];

const meta = {
  title: 'Data/Card',
  component: Card,
  args: { variant: 'elevated', interactive: false, disabled: false },
  argTypes: { variant: { control: 'inline-radio', options: variants } },
  render: (args) => (
    <Card {...args}>
      <CardTitle>Project plan</CardTitle>
      <CardDescription>Updated two hours ago</CardDescription>
    </Card>
  ),
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <View className="gap-4">
      {variants.map((variant) => (
        <Card key={variant} variant={variant}>
          <CardTitle>{variant}</CardTitle>
          <CardDescription>A surface for related content.</CardDescription>
          <CardActions>
            <Button size="sm">Open</Button>
            <Button size="sm" variant="ghost">
              Dismiss
            </Button>
          </CardActions>
        </Card>
      ))}
    </View>
  ),
};

export const Interactive: Story = {
  render: () => (
    <View className="gap-4">
      {variants.map((variant) => (
        <Card key={variant} variant={variant} interactive onPress={() => {}}>
          <CardTitle>{variant}</CardTitle>
          <CardDescription>The whole card is one button.</CardDescription>
        </Card>
      ))}
      <Card interactive disabled>
        <CardTitle>Disabled</CardTitle>
        <CardDescription>It does not answer.</CardDescription>
      </Card>
    </View>
  ),
};

export const Nested: Story = {
  render: () => (
    <Card className="p-surface">
      <Card variant="flat">
        <CardTitle>Nested</CardTitle>
        <CardDescription>The corners stay concentric.</CardDescription>
      </Card>
    </Card>
  ),
};
