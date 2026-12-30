import type { Meta, StoryObj } from '@storybook/react-native';
import { Check } from 'lucide-react-native';
import { View } from 'react-native';

import { Badge } from './badge';
import type { BadgeTone, BadgeVariant } from './badge-variants';

const variants: BadgeVariant[] = ['soft', 'solid', 'outline'];
const tones: BadgeTone[] = ['neutral', 'accent', 'success', 'warning', 'danger', 'info'];

const meta = {
  title: 'Data/Badge',
  component: Badge,
  args: { children: 'Badge', variant: 'soft', tone: 'neutral', dot: false },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    tone: { control: 'select', options: tones },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <View className="gap-3">
      {variants.map((variant) => (
        <View key={variant} className="flex-row flex-wrap gap-2">
          {tones.map((tone) => (
            <Badge key={tone} variant={variant} tone={tone}>
              {tone}
            </Badge>
          ))}
        </View>
      ))}
    </View>
  ),
};

export const Examples: Story = {
  render: () => (
    <View className="flex-row flex-wrap gap-2">
      <Badge tone="success" dot>
        Online
      </Badge>
      <Badge dotColor="#7c3aed">Design</Badge>
      <Badge tone="success">
        <Check />
        Paid
      </Badge>
      <Badge variant="outline">A long label that is cut where the space around it ends</Badge>
    </View>
  ),
};
