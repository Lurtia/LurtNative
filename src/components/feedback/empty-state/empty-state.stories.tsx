import type { Meta, StoryObj } from '@storybook/react-native';

import { Button } from '../../forms/button';
import { EmptyState, type EmptyStateSize, type EmptyStateType } from './empty-state';

const meta = {
  title: 'Feedback/EmptyState',
  component: EmptyState,
  args: {
    type: 'no-data' as EmptyStateType,
    size: 'default' as EmptyStateSize,
    title: 'No documents yet',
    description: 'Create the first one and it shows up here.',
    action: <Button size="md">New document</Button>,
  },
  argTypes: {
    type: { control: 'inline-radio', options: ['no-data', 'no-results', 'error'] },
    size: { control: 'inline-radio', options: ['default', 'compact'] },
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Compact: Story = { args: { size: 'compact' } };
export const Failed: Story = {
  args: { type: 'error', title: 'Could not load', description: 'Check your connection.' },
};
