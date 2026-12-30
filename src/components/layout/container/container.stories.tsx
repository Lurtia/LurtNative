import type { Meta, StoryObj } from '@storybook/react-native';

import { Card } from '../../data/card';
import { Text } from '../../typography/text';
import { Container } from './container';

const meta = {
  title: 'Layout/Container',
  component: Container,
  args: { size: 'xs' },
  argTypes: { size: { control: 'select', options: ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] } },
  render: (args) => (
    <Container {...args}>
      <Card>
        <Text size="md">A readable column, centred on a wide screen.</Text>
      </Card>
    </Container>
  ),
} satisfies Meta<typeof Container>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
