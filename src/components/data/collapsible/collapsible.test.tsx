import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../../forms/button';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from './collapsible';

const press = async (name: string) => {
  await fireEvent.press(screen.getByRole('button', { name }));
  await act(async () => {});
};

test.each(['inline', 'tile', 'card'] as const)(
  'opens and closes from its %s header',
  async (variant) => {
    const onOpenChange = jest.fn();
    await render(
      <Collapsible variant={variant} title="Details" onOpenChange={onOpenChange}>
        Hidden text
      </Collapsible>,
    );
    expect(screen.queryByText('Hidden text')).not.toBeOnTheScreen();

    await press('Details');
    expect(screen.getByRole('button', { name: 'Details' })).toBeExpanded();
    expect(screen.getByText('Hidden text')).toBeOnTheScreen();

    await press('Details');
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByText('Hidden text')).not.toBeOnTheScreen();
  },
);

test('works with its own trigger, also a rendered one', async () => {
  await render(
    <Collapsible>
      <CollapsibleTrigger>More</CollapsibleTrigger>
      <CollapsibleTrigger render={<Button />}>Other</CollapsibleTrigger>
      <CollapsiblePanel>Body</CollapsiblePanel>
    </Collapsible>,
  );

  await press('More');
  expect(screen.getByText('Body')).toBeOnTheScreen();
  await press('Other');
  expect(screen.queryByText('Body')).not.toBeOnTheScreen();
});

test('keeps closed content that is asked to stay', async () => {
  await render(
    <Collapsible title="Details" keepMounted>
      Kept
    </Collapsible>,
  );

  expect(screen.queryByText('Kept')).not.toBeOnTheScreen();
  expect(screen.getByText('Kept', { includeHiddenElements: true })).toBeOnTheScreen();
});

test('does not open while disabled', async () => {
  await render(
    <Collapsible title="Details" disabled>
      Body
    </Collapsible>,
  );

  await press('Details');

  expect(screen.getByRole('button', { name: 'Details' })).toBeDisabled();
  expect(screen.queryByText('Body')).not.toBeOnTheScreen();
});
