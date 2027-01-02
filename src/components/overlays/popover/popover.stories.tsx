import type { Meta, StoryObj } from '@storybook/react-native';

import { Button } from '../../forms/button';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger, type OverlaySide } from './popover';

function Example({ placement, arrow }: { placement: OverlaySide; arrow: boolean }) {
  return (
    <Popover>
      <PopoverTrigger render={<Button size="md" variant="secondary" />}>Storage</PopoverTrigger>
      <PopoverContent
        side={placement}
        arrow={arrow}
        title="Storage"
        description="41 GB of 64 GB used."
      >
        <PopoverClose render={<Button size="sm" />}>Got it</PopoverClose>
      </PopoverContent>
    </Popover>
  );
}

const meta = {
  title: 'Overlays/Popover',
  component: Example,
  args: { placement: 'bottom' as OverlaySide, arrow: true },
  argTypes: { placement: { control: 'inline-radio', options: ['top', 'bottom', 'left', 'right'] } },
} satisfies Meta<typeof Example>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
