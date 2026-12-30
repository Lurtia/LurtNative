import type { Meta, StoryObj } from '@storybook/react-native';

import { Button } from '../../forms/button';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
  type OverlayPlacement,
} from './popover';

function Example({ placement, arrow }: { placement: OverlayPlacement; arrow: boolean }) {
  return (
    <Popover>
      <PopoverTrigger render={<Button size="md" variant="secondary" />}>Storage</PopoverTrigger>
      <PopoverContent
        placement={placement}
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
  args: { placement: 'bottom' as OverlayPlacement, arrow: true },
  argTypes: { placement: { control: 'inline-radio', options: ['top', 'bottom', 'left', 'right'] } },
} satisfies Meta<typeof Example>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
