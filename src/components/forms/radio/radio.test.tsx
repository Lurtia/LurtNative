import { fireEvent, render, screen } from '@testing-library/react-native';

import { Radio } from './radio';
import { RadioGroup } from './radio-group';

const radio = (name: string) => screen.getByRole('radio', { name });

test('picks one radio of its group', async () => {
  const onValueChange = jest.fn();
  await render(
    <RadioGroup aria-label="Plan" defaultValue="free" onValueChange={onValueChange}>
      <Radio value="free" label="Free" />
      <Radio value="pro" label="Pro" description="For teams" />
    </RadioGroup>,
  );
  expect(radio('Free')).toBeChecked();

  await fireEvent.press(radio('Pro'));
  await fireEvent.press(radio('Pro'));

  expect(radio('Pro')).toBeChecked();
  expect(radio('Free')).not.toBeChecked();
  expect(onValueChange.mock.calls).toEqual([['pro']]);
  expect(radio('Pro').props.accessibilityHint).toBe('For teams');
});

test('does not pick while disabled', async () => {
  const onValueChange = jest.fn();
  await render(
    <RadioGroup aria-label="Plan" disabled onValueChange={onValueChange}>
      <Radio value="pro" label="Pro" />
    </RadioGroup>,
  );

  await fireEvent.press(radio('Pro'));

  expect(radio('Pro')).toBeDisabled();
  expect(onValueChange).not.toHaveBeenCalled();
});
