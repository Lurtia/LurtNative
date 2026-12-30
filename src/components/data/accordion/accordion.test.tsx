import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Accordion, AccordionItem, type AccordionProps } from './accordion';

function Example(props: AccordionProps & { keys?: string[] }) {
  const { keys = ['one', 'two'], ...rest } = props;
  return (
    <Accordion {...rest}>
      {keys.map((key) => (
        <AccordionItem key={key} value={key} title={key}>
          Answer {key}
        </AccordionItem>
      ))}
    </Accordion>
  );
}

const press = async (name: string) => {
  await fireEvent.press(screen.getByRole('button', { name }));
  await act(async () => {});
};

test('opens one item at a time', async () => {
  const onValueChange = jest.fn();
  await render(<Example onValueChange={onValueChange} />);
  expect(screen.queryByText('Answer one')).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'one' })).not.toBeExpanded();

  await press('one');
  expect(screen.getByText('Answer one')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'one' })).toBeExpanded();

  await press('two');
  expect(onValueChange).toHaveBeenLastCalledWith(['two']);
  expect(screen.queryByText('Answer one')).not.toBeOnTheScreen();
  expect(screen.getByText('Answer two')).toBeOnTheScreen();
});

test('keeps several open with multiple', async () => {
  await render(<Example multiple defaultValue={['one']} />);

  await press('two');

  expect(screen.getByText('Answer one')).toBeOnTheScreen();
  expect(screen.getByText('Answer two')).toBeOnTheScreen();
});

test('follows its caller', async () => {
  const view = await render(<Example value={[]} />);
  await press('one');
  expect(screen.queryByText('Answer one')).not.toBeOnTheScreen();

  await view.rerender(<Example value={['one']} />);
  expect(screen.getByText('Answer one')).toBeOnTheScreen();
});

test('does not open while disabled', async () => {
  await render(<Example disabled />);

  await press('one');

  expect(screen.getByRole('button', { name: 'one' })).toBeDisabled();
  expect(screen.queryByText('Answer one')).not.toBeOnTheScreen();
});

test('takes away an item that is removed, and adds a new one', async () => {
  const view = await render(<Example />);

  await view.rerender(<Example keys={['two', 'three']} />);
  await act(async () => {});

  expect(screen.queryByRole('button', { name: 'one' })).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'three' })).toBeOnTheScreen();
});
