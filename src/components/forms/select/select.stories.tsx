import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Badge } from '../../data/badge';
import { Select } from './select';

const fruit = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'durian', label: 'Durian', disabled: true },
];

const cities = [
  {
    label: 'Poland',
    options: ['Gdańsk', 'Kraków', 'Łódź', 'Poznań', 'Warszawa', 'Wrocław'].map((city) => ({
      value: city,
      label: city,
    })),
  },
  {
    label: 'Germany',
    options: ['Berlin', 'Hamburg', 'Köln', 'München'].map((city) => ({ value: city, label: city })),
  },
];

const statuses = [
  { value: 'open', label: 'Open', leading: <Badge dot tone="info" /> },
  { value: 'done', label: 'Done', leading: <Badge dot tone="success" /> },
  { value: 'late', label: 'Late', leading: <Badge dot tone="danger" /> },
];

const meta = {
  title: 'Forms/Select',
  component: Select,
  args: {
    label: 'Fruit',
    options: fruit,
    size: 'md',
    disabled: false,
    searchable: false,
    sheetOnPhones: false,
  },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <View className="gap-4">
      <Select size="md" label="Fruit" options={fruit} defaultValue="banana" />
      <Select size="md" label="City" options={cities} searchable />
      <Select size="md" label="Fruit basket" options={fruit} multiple helper="Pick any number" />
      <Select size="md" label="Status" options={statuses} defaultValue="open" />
      <Select size="md" label="With an error" options={fruit} error="Pick a fruit" />
      <Select size="md" label="Loading" options={fruit} loading />
      <Select size="md" label="Disabled" options={fruit} disabled defaultValue="apple" />
    </View>
  ),
};

/** The options come up from the bottom edge on a phone; wider, they stay under the field. */
export const SheetOnPhones: Story = {
  render: () => (
    <View className="gap-4">
      <Select size="md" label="Fruit" options={fruit} sheetOnPhones />
      <Select size="md" label="City" options={cities} searchable sheetOnPhones />
    </View>
  ),
};
