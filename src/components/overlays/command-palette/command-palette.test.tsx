import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../../forms/button';
import { CommandPalette, type CommandPaletteProps } from './command-palette';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const run = jest.fn();
const commands = [
  { value: 'new', label: 'New document', onSelect: run },
  {
    label: 'Settings',
    commands: [
      { value: 'theme', label: 'Change theme', step: 'themes', keywords: ['dark'] },
      { value: 'sync', label: 'Sync now', unavailable: 'Needs a connection', onSelect: run },
    ],
  },
];
const steps = [
  { value: 'themes', label: 'Theme', commands: [{ value: 'light', label: 'Light theme' }] },
];

function Example(props: Partial<CommandPaletteProps>) {
  return (
    <CommandPalette
      commands={commands}
      steps={steps}
      trigger={<Button>Search</Button>}
      {...props}
    />
  );
}

const open = () => fireEvent.press(screen.getByRole('button', { name: 'Search' }));
const field = () => screen.getByLabelText(/Type a command or search…$/);
const type = (text: string) => fireEvent.changeText(field(), text);

beforeEach(() => run.mockClear());

test('searches labels and keywords and marks the match', async () => {
  await render(<Example />);
  await open();
  expect(screen.getByRole('header', { name: 'Settings' })).toBeOnTheScreen();

  await type('dark');
  expect(screen.getByRole('button', { name: 'Change theme' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'New document' })).not.toBeOnTheScreen();

  await type('zzz');
  expect(screen.getByText('No results for “zzz”')).toBeOnTheScreen();
  expect(screen.getByText('Try a shorter word.')).toBeOnTheScreen();
});

test('closes and then runs the command', async () => {
  const onSelect = jest.fn();
  const onOpenChange = jest.fn();
  await render(<Example onSelect={onSelect} onOpenChange={onOpenChange} />);
  await open();

  await fireEvent.press(screen.getByRole('button', { name: 'New document' }));
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  await act(async () => jest.runAllTimers());

  expect(run).toHaveBeenCalledTimes(1);
  expect(onSelect).toHaveBeenCalledWith(commands[0]);
});

test('does not run what is unavailable', async () => {
  await render(<Example />);
  await open();

  const sync = screen.getByRole('button', { name: 'Sync now' });
  expect(sync).toBeDisabled();
  await fireEvent.press(sync);
  await act(async () => jest.runAllTimers());

  expect(run).not.toHaveBeenCalled();
});

test('goes into a step and back out of it', async () => {
  const onPathChange = jest.fn();
  await render(<Example onPathChange={onPathChange} />);
  await open();

  await fireEvent.press(screen.getByRole('button', { name: 'Change theme' }));
  expect(onPathChange).toHaveBeenLastCalledWith(['themes']);
  expect(screen.getByRole('button', { name: 'Light theme' })).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Theme, back' }));
  expect(onPathChange).toHaveBeenLastCalledWith([]);
  expect(screen.getByRole('button', { name: 'New document' })).toBeOnTheScreen();
});
