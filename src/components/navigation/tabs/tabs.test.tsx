import { fireEvent, render, screen } from '@testing-library/react-native';

import { Text } from '../../typography/text';
import { Tab, Tabs, TabsList, TabsPanel, type TabsProps } from './tabs';

function Example(props: Omit<TabsProps, 'children'>) {
  return (
    <Tabs {...props}>
      <TabsList aria-label="Project">
        <Tab value="overview">Overview</Tab>
        <Tab value="activity">Activity</Tab>
        <Tab value="billing" disabled>
          Billing
        </Tab>
      </TabsList>
      <TabsPanel value="overview">
        <Text>The overview</Text>
      </TabsPanel>
      <TabsPanel value="activity">
        <Text>The activity</Text>
      </TabsPanel>
    </Tabs>
  );
}

test('selects the first tab and shows its panel', async () => {
  await render(<Example />);

  expect(screen.getByRole('button', { name: 'Overview' })).toBeSelected();
  expect(screen.getByRole('button', { name: 'Activity' })).not.toBeSelected();
  expect(screen.getByText('The overview')).toBeOnTheScreen();
  expect(screen.queryByText('The activity')).not.toBeOnTheScreen();
});

test('changes the panel on a press', async () => {
  const onValueChange = jest.fn();
  await render(<Example onValueChange={onValueChange} />);

  await fireEvent.press(screen.getByRole('button', { name: 'Activity' }));

  expect(onValueChange).toHaveBeenCalledWith('activity');
  expect(screen.getByRole('button', { name: 'Activity' })).toBeSelected();
  expect(screen.getByText('The activity')).toBeOnTheScreen();
  expect(screen.queryByText('The overview')).not.toBeOnTheScreen();
});

test('follows its caller', async () => {
  const view = await render(<Example value="activity" />);
  await fireEvent.press(screen.getByRole('button', { name: 'Overview' }));
  expect(screen.getByText('The activity')).toBeOnTheScreen();

  await view.rerender(<Example value="overview" />);
  expect(screen.getByText('The overview')).toBeOnTheScreen();
});

test('does not select a disabled tab', async () => {
  const onValueChange = jest.fn();
  await render(<Example onValueChange={onValueChange} />);

  expect(screen.getByRole('button', { name: 'Billing' })).toBeDisabled();
  await fireEvent.press(screen.getByRole('button', { name: 'Billing' }));

  expect(onValueChange).not.toHaveBeenCalled();
});

test('keeps a panel mounted out of reach when asked to', async () => {
  await render(
    <Tabs>
      <TabsList>
        <Tab value="a">A</Tab>
        <Tab value="b">B</Tab>
      </TabsList>
      <TabsPanel value="a">
        <Text>First</Text>
      </TabsPanel>
      <TabsPanel value="b" keepMounted>
        <Text>Second</Text>
      </TabsPanel>
    </Tabs>,
  );

  expect(screen.queryByText('Second')).not.toBeOnTheScreen();
  expect(screen.getByText('Second', { includeHiddenElements: true })).toBeOnTheScreen();
});

test('refuses a part outside its parent', async () => {
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  await expect(render(<Tab value="a">A</Tab>)).rejects.toThrow('Tab must be inside Tabs');
  error.mockRestore();
});

test('selects the first of tabs that arrive after the first render', async () => {
  function Loaded({ items }: { items: string[] }) {
    return (
      <Tabs>
        <TabsList aria-label="Projects">
          {items.map((item) => (
            <Tab key={item} value={item}>
              {item}
            </Tab>
          ))}
        </TabsList>
        {items.map((item) => (
          <TabsPanel key={item} value={item}>
            <Text>About {item}</Text>
          </TabsPanel>
        ))}
      </Tabs>
    );
  }
  const view = await render(<Loaded items={[]} />);

  await view.rerender(<Loaded items={['Atlas', 'Borealis']} />);
  expect(screen.getByRole('button', { name: 'Atlas' })).toBeSelected();
  expect(screen.getByText('About Atlas')).toBeOnTheScreen();

  // One added in front later does not take the selection over.
  await view.rerender(<Loaded items={['Aurora', 'Atlas', 'Borealis']} />);
  expect(screen.getByRole('button', { name: 'Atlas' })).toBeSelected();
});
