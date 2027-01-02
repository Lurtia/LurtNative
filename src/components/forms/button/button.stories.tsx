import type { Meta, StoryObj } from '@storybook/react-native';
import { ArrowRight, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from './button';
import type { ButtonSize, ButtonVariant } from './button-styles';

const variants: ButtonVariant[] = [
  'primary',
  'secondary',
  'outline',
  'ghost',
  'ghost-neutral',
  'ghost-danger',
  'soft',
  'danger',
];
const sizes: ButtonSize[] = ['2xs', 'xs', 'sm', 'md', 'lg'];

const meta = {
  title: 'Forms/Button',
  component: Button,
  args: { children: 'Button', variant: 'primary', size: 'sm', loading: false, disabled: false },
  argTypes: {
    variant: { control: 'select', options: variants },
    size: { control: 'select', options: sizes },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <View className="gap-3">
      {variants.map((variant) => (
        <View key={variant} className="flex-row flex-wrap items-center gap-2">
          <Button variant={variant} size="md">
            {variant}
          </Button>
          <Button variant={variant} size="md" disabled>
            Disabled
          </Button>
          <Button variant={variant} size="md" loading>
            Loading
          </Button>
        </View>
      ))}
    </View>
  ),
};

export const Sizes: Story = {
  render: () => (
    <View className="flex-row flex-wrap items-center gap-2">
      {sizes.map((size) => (
        <Button key={size} size={size}>
          Size {size}
        </Button>
      ))}
    </View>
  ),
};

function Saving() {
  const [loading, setLoading] = useState(false);
  return (
    <Button
      size="md"
      loading={loading}
      onPress={() => {
        setLoading(true);
        setTimeout(() => setLoading(false), 2000);
      }}
    >
      Save changes
    </Button>
  );
}

function Loadings() {
  const [loading, setLoading] = useState(false);
  return (
    <View className="gap-3">
      <Button size="md" variant="secondary" onPress={() => setLoading((value) => !value)}>
        {loading ? 'Stop loading' : 'Start loading'}
      </Button>
      {variants.map((variant) => (
        <View key={variant} className="flex-row flex-wrap items-center gap-2">
          <Button variant={variant} size="md" loading={loading}>
            Save changes
          </Button>
          <Button variant={variant} size="md" leadingIcon={<Plus />} loading={loading}>
            New
          </Button>
        </View>
      ))}
      <View className="flex-row flex-wrap items-center gap-2">
        {sizes.map((size) => (
          <Button key={size} size={size} loading={loading}>
            Save {size}
          </Button>
        ))}
      </View>
    </View>
  );
}

/** Every variant and size opening room for the spinner, and closing it again. */
export const Loading: Story = { render: () => <Loadings /> };

export const Examples: Story = {
  render: () => (
    <View className="flex-row flex-wrap items-center gap-2">
      <Saving />
      <Button size="md" variant="secondary">
        Cancel
      </Button>
      <Button size="md" leadingIcon={<Plus />}>
        New project
      </Button>
      <Button size="md" variant="outline" trailingIcon={<ArrowRight />}>
        Continue
      </Button>
      <Button size="md" variant="danger">
        Delete
      </Button>
    </View>
  ),
};
