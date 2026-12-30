import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { Accordion, AccordionItem, type AccordionVariant } from './accordion';

const variants: AccordionVariant[] = ['tiles', 'plain'];
const questions = [
  [
    'billing',
    'How is it billed?',
    'Monthly or yearly, per member. You can change the plan at any time and the difference is counted to the day.',
  ],
  ['cancel', 'Can I cancel?', 'Yes, from the settings. Your data stays for 30 days.'],
  ['export', 'Can I export my data?', 'As CSV or JSON, whenever you like.'],
] as const;

const items = questions.map(([value, title, answer]) => (
  <AccordionItem key={value} value={value} title={title}>
    {answer}
  </AccordionItem>
));

const meta = {
  title: 'Data/Accordion',
  component: Accordion,
  args: { variant: 'tiles', multiple: false, disabled: false },
  argTypes: { variant: { control: 'inline-radio', options: variants } },
  render: (args) => (
    <Accordion key={String(args.multiple)} {...args}>
      {items}
    </Accordion>
  ),
} satisfies Meta<typeof Accordion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <View className="gap-6">
      {variants.map((variant) => (
        <Accordion key={variant} variant={variant} defaultValue={['billing']}>
          {items}
        </Accordion>
      ))}
    </View>
  ),
};

export const Disabled: Story = {
  render: () => (
    <Accordion>
      <AccordionItem key="a" title="Open me">
        An answer.
      </AccordionItem>
      <AccordionItem key="b" title="Not me" disabled>
        Never shown.
      </AccordionItem>
    </Accordion>
  ),
};

function Changing() {
  const [count, setCount] = useState(2);
  return (
    <View className="gap-4">
      <Accordion variant="plain">{items.slice(0, count)}</Accordion>
      <View className="flex-row gap-2">
        <Button variant="secondary" onPress={() => setCount(Math.min(3, count + 1))}>
          Add
        </Button>
        <Button variant="secondary" onPress={() => setCount(Math.max(1, count - 1))}>
          Remove
        </Button>
      </View>
    </View>
  );
}

export const AddAndRemove: Story = { render: () => <Changing /> };
