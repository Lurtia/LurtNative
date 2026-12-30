import type { Meta, StoryObj } from '@storybook/react-native';

import { Card } from '../../data/card';
import { Text } from '../../typography/text';
import { Grid } from './grid';

const meta = {
  title: 'Layout/Grid',
  component: Grid,
  args: { columns: 2, gap: 8 },
  argTypes: {
    columns: { control: 'select', options: [1, 2, 3, 4, 6, 12] },
    gap: { control: 'inline-radio', options: [8, 16, 24] },
  },
  render: (args) => (
    <Grid {...args}>
      {['One', 'Two', 'Three', 'Four', 'Five'].map((name) => (
        <Card key={name}>
          <Text size="md">{name}</Text>
        </Card>
      ))}
    </Grid>
  ),
} satisfies Meta<typeof Grid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Responsive: Story = { args: { columns: { base: 1, sm: 2, lg: 4 } } };
