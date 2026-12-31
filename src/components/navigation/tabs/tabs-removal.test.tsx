import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Text } from '../../typography/text';
import { Tab, Tabs, TabsList, TabsPanel, type TabsProps } from './tabs';

function Example({ count, ...props }: Omit<TabsProps, 'children'> & { count: number }) {
  const files = Array.from({ length: count }, (_, index) => `File ${index + 1}`);
  return (
    <Tabs {...props}>
      <TabsList aria-label="Files">
        {files.map((file) => (
          <Tab key={file} value={file}>
            {file}
          </Tab>
        ))}
      </TabsList>
      {files.map((file) => (
        <TabsPanel key={file} value={file}>
          <Text>{`Inside ${file}`}</Text>
        </TabsPanel>
      ))}
    </Tabs>
  );
}

const tab = (name: string) => screen.getByRole('button', { name });

/** The selection moves a frame after the removal. */
const nextFrame = () =>
  act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

test('selects the tab before, with its panel, when the selected one is removed', async () => {
  const onValueChange = jest.fn();
  const view = await render(<Example count={3} onValueChange={onValueChange} />);
  await fireEvent.press(tab('File 3'));

  await view.rerender(<Example count={2} onValueChange={onValueChange} />);
  await nextFrame();

  expect(onValueChange).toHaveBeenLastCalledWith('File 2');
  expect(tab('File 2')).toBeSelected();
  expect(screen.getByText('Inside File 2')).toBeOnTheScreen();
});

test('tells the caller who holds the value', async () => {
  const onValueChange = jest.fn();
  const view = await render(<Example count={3} value="File 3" onValueChange={onValueChange} />);

  await view.rerender(<Example count={2} value="File 3" onValueChange={onValueChange} />);
  await nextFrame();
  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(onValueChange).toHaveBeenCalledWith('File 2');

  await view.rerender(<Example count={2} value="File 2" onValueChange={onValueChange} />);
  await nextFrame();
  expect(tab('File 2')).toBeSelected();
});
