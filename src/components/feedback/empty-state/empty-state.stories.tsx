import type { Meta, StoryObj } from '@storybook/react-native';

import { Button } from '../../forms/button';
import { EmptyState, type EmptyStateDensity, type EmptyStateVariant } from './empty-state';

const meta = {
  title: 'Feedback/EmptyState',
  component: EmptyState,
  args: {
    variant: 'no-data' as EmptyStateVariant,
    density: 'default' as EmptyStateDensity,
    title: 'No documents yet',
    description: 'Create the first one and it shows up here.',
    action: <Button size="md">New document</Button>,
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['no-data', 'no-results', 'error'] },
    density: { control: 'inline-radio', options: ['default', 'compact'] },
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Compact: Story = { args: { density: 'compact' } };
export const Failed: Story = {
  args: { variant: 'error', title: 'Could not load', description: 'Check your connection.' },
};
