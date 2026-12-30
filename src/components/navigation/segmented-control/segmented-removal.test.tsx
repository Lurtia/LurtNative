import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Segment, SegmentedControl, type SegmentedControlProps } from './segmented-control';

type Props = Omit<SegmentedControlProps, 'children'> & { names?: string[]; off?: string[] };

function Example({ names = ['Day', 'Week', 'Year'], off = [], ...props }: Props) {
  return (
    <SegmentedControl aria-label="Range" {...props}>
      {names.map((name) => (
        <Segment key={name} value={name} disabled={off.includes(name)}>
          {name}
        </Segment>
      ))}
    </SegmentedControl>
  );
}

const radio = (name: string) => screen.getByRole('radio', { name });

/** Where the fill is, which a screen reader does not see. */
const indicator = () => screen.getByTestId('segmented-indicator', { includeHiddenElements: true });

/** Says where each segment ended up, in a row of 100px ones. */
async function layOut(...names: string[]) {
  for (const [index, name] of names.entries()) {
    await fireEvent(radio(name).parent!, 'layout', {
      nativeEvent: { layout: { x: index * 100, y: 0, width: 100, height: 32 } },
    });
  }
}

/** The selection moves a frame after the removal. */
const nextFrame = () =>
  act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

test('selects the one before when the selected segment is removed', async () => {
  const onValueChange = jest.fn();
  const view = await render(<Example defaultValue="Day" onValueChange={onValueChange} />);
  await layOut('Day', 'Week', 'Year');
  await fireEvent.press(radio('Year'));
  expect(indicator()).toHaveStyle({ transform: [{ translateX: 200 }, { translateY: 0 }] });

  await view.rerender(
    <Example names={['Day', 'Week']} defaultValue="Day" onValueChange={onValueChange} />,
  );
  await nextFrame();

  expect(onValueChange).toHaveBeenLastCalledWith('Week');
  expect(radio('Week')).toBeChecked();
  expect(indicator()).toHaveStyle({
    opacity: 1,
    transform: [{ translateX: 100 }, { translateY: 0 }],
  });
});

test('selects the one after when the first segment is removed', async () => {
  const onValueChange = jest.fn();
  const view = await render(<Example defaultValue="Day" onValueChange={onValueChange} />);

  await view.rerender(
    <Example names={['Week', 'Year']} defaultValue="Day" onValueChange={onValueChange} />,
  );
  await nextFrame();

  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(onValueChange).toHaveBeenCalledWith('Week');
  expect(radio('Week')).toBeChecked();
});

test('goes by where the segments are, not by when they came', async () => {
  const view = await render(<Example names={['Day', 'Year']} defaultValue="Year" />);
  await view.rerender(<Example names={['Day', 'Week', 'Year']} defaultValue="Year" />);
  await nextFrame();
  await layOut('Day', 'Week', 'Year');

  await view.rerender(<Example names={['Day', 'Week']} defaultValue="Year" />);
  await nextFrame();

  expect(radio('Week')).toBeChecked();
});

test('passes a disabled segment by', async () => {
  const view = await render(<Example off={['Week']} defaultValue="Year" />);

  await view.rerender(<Example names={['Day', 'Week']} off={['Week']} defaultValue="Year" />);
  await nextFrame();

  expect(radio('Day')).toBeChecked();
});

test('tells the caller who holds the value', async () => {
  const onValueChange = jest.fn();
  const view = await render(<Example value="Year" onValueChange={onValueChange} />);

  await view.rerender(
    <Example names={['Day', 'Week']} value="Year" onValueChange={onValueChange} />,
  );
  await nextFrame();
  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(onValueChange).toHaveBeenCalledWith('Week');

  await view.rerender(
    <Example names={['Day', 'Week']} value="Week" onValueChange={onValueChange} />,
  );
  await nextFrame();
  expect(radio('Week')).toBeChecked();
});

test('hides the indicator when the caller keeps a value that is gone', async () => {
  const view = await render(<Example value="Year" />);
  await layOut('Day', 'Week', 'Year');

  await view.rerender(<Example names={['Day', 'Week']} value="Year" />);
  await nextFrame();

  expect(radio('Day')).not.toBeChecked();
  expect(radio('Week')).not.toBeChecked();
  expect(indicator()).toHaveStyle({ opacity: 0 });
});

test('says nothing when another segment is removed, or for a value it never had', async () => {
  const onValueChange = jest.fn();
  const view = await render(<Example value="Day" onValueChange={onValueChange} />);
  await view.rerender(<Example names={['Day']} value="Day" onValueChange={onValueChange} />);
  await nextFrame();
  await view.rerender(<Example value="Month" onValueChange={onValueChange} />);
  await nextFrame();
  await view.rerender(<Example names={['Day']} value="Month" onValueChange={onValueChange} />);
  await nextFrame();

  expect(onValueChange).not.toHaveBeenCalled();
});

test('follows a segment that is added and selected at once', async () => {
  const onValueChange = jest.fn();
  const view = await render(
    <Example names={['Day', 'Week']} value="Day" onValueChange={onValueChange} />,
  );
  await layOut('Day', 'Week');

  await view.rerender(<Example value="Year" onValueChange={onValueChange} />);
  await nextFrame();
  // It stays in sight on the way there.
  expect(indicator()).toHaveStyle({ opacity: 1 });
  await layOut('Day', 'Week', 'Year');

  expect(indicator()).toHaveStyle({ transform: [{ translateX: 200 }, { translateY: 0 }] });
  expect(onValueChange).not.toHaveBeenCalled();
});
