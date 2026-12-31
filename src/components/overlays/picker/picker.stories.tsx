import type { Meta, StoryObj } from '@storybook/react-native';

import { Button } from '../../forms/button';
import { Picker } from './picker';

const options = [
  { value: 'bug', label: 'Bug' },
  { value: 'feature', label: 'Feature', keywords: ['idea'] },
  { value: 'docs', label: 'Documentation' },
  { value: 'design', label: 'Design', unavailable: 'Ask the design team' },
];

function Example({
  multiple,
  sheetOnPhones,
  searchable = true,
}: {
  multiple: boolean;
  sheetOnPhones: boolean;
  searchable?: boolean;
}) {
  return (
    <Picker
      key={String(multiple)}
      label="Labels"
      options={options}
      multiple={multiple}
      sheetOnPhones={sheetOnPhones}
      searchable={searchable}
      onCreate={() => {}}
      trigger={
        <Button size="md" variant="secondary">
          Labels
        </Button>
      }
    />
  );
}

const meta = {
  title: 'Overlays/Picker',
  component: Example,
  args: { multiple: true, sheetOnPhones: true, searchable: true },
} satisfies Meta<typeof Example>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Single: Story = { args: { multiple: false, sheetOnPhones: false } };
export const WithoutSearch: Story = { args: { searchable: false } };
