import type { Meta, StoryObj } from '@storybook/react-native';

import { Pagination } from './pagination';

const meta = {
  title: 'Navigation/Pagination',
  component: Pagination,
  args: { count: 20, siblingCount: 1, disabled: false },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Short: Story = { args: { count: 4 } };

export const ManyPages: Story = { args: { count: 1200, defaultPage: 600 } };
