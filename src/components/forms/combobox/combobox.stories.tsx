import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Combobox } from './combobox';

const woods = [
  { value: 'oak', label: 'Oak' },
  { value: 'ash', label: 'Ash' },
  { value: 'beech', label: 'Beech' },
  { value: 'walnut', label: 'Walnut' },
  { value: 'elm', label: 'Elm', disabled: true },
];

const meta = {
  title: 'Forms/Combobox',
  component: Combobox,
  args: {
    label: 'Wood',
    placeholder: 'Search woods',
    options: woods,
    size: 'sm',
    sheetOnPhones: false,
    disabled: false,
  },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
} satisfies Meta<typeof Combobox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Creating() {
  const [options, setOptions] = useState(woods);
  return (
    <Combobox
      label="Can add new ones"
      options={options}
      onCreate={(text) => setOptions([...options, { value: text, label: text }])}
    />
  );
}

export const Examples: Story = {
  render: () => (
    <View className="gap-4">
      <Combobox label="Woods" options={woods} defaultValue={['oak']} />
      <Combobox label="One wood" multiple={false} options={woods} />
      <Creating />
      <Combobox label="From a sheet" options={woods} sheetOnPhones />
      <Combobox label="Disabled" options={woods} disabled defaultValue={['ash']} />
    </View>
  ),
};
