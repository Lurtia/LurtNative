import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { ClipboardProvider } from '../../../lib/clipboard';
import { CodeBlock } from './code-block';
import { highlight, HIGHLIGHT_MAX_LENGTH } from './highlight';

const kinds = (code: string, language: string) =>
  highlight(code, language)!
    .filter((token) => token.kind)
    .map((token) => [token.kind, token.text]);

const tabs = [
  { value: 'npm', label: 'npm', code: 'npm i @lurtia/lurt-native' },
  { value: 'pnpm', label: 'pnpm', code: 'pnpm add @lurtia/lurt-native' },
];

const copy = () =>
  act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Copy code' }));
  });

test('colours code without losing any of it', () => {
  const code = 'const a = "b"; // c\nif (a) { return 12.5 }';
  expect(
    highlight(code, 'ts')!
      .map((token) => token.text)
      .join(''),
  ).toBe(code);
  expect(kinds('const a = "b"; // c\nreturn 12', 'ts')).toEqual([
    ['keyword', 'const'],
    ['string', '"b"'],
    ['comment', '// c'],
    ['keyword', 'return'],
    ['number', '12'],
  ]);
  expect(kinds('-old\n+new', 'diff').map(([kind]) => kind)).toEqual(['removed', 'added']);
  expect(highlight('a', 'brainfuck')).toBeNull();
  expect(highlight('a'.repeat(HIGHLIGHT_MAX_LENGTH + 1), 'ts')).toBeNull();
});

test('shows the code under its title, with numbered lines', async () => {
  await render(<CodeBlock title="app.ts" language="ts" code={'const a = 1;\nexport {};\n'} />);

  expect(screen.getByText('app.ts')).toBeOnTheScreen();
  expect(screen.getByLabelText('Code: const a = 1;\nexport {};')).toBeOnTheScreen();
  expect(screen.getByText('1\n2', { includeHiddenElements: true })).toBeTruthy();
  // Nothing to write with, so no button.
  expect(screen.queryByRole('button')).not.toBeOnTheScreen();
});

test('copies with the clipboard of the provider and says so', async () => {
  jest.useFakeTimers();
  const writeText = jest.fn();
  const onCopy = jest.fn();
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  await render(
    <ClipboardProvider writeText={writeText}>
      <CodeBlock code="pnpm test" variant="command" onCopy={onCopy} />
    </ClipboardProvider>,
  );

  await copy();

  expect(writeText).toHaveBeenCalledWith('pnpm test');
  expect(onCopy).toHaveBeenCalledWith('pnpm test');
  expect(screen.getByText('Copied')).toBeOnTheScreen();
  expect(announce).toHaveBeenLastCalledWith('Copied');

  await act(() => jest.advanceTimersByTime(2000));
  expect(screen.queryByText('Copied')).not.toBeOnTheScreen();
  jest.useRealTimers();
});

test('says when the clipboard refuses', async () => {
  const onCopy = jest.fn();
  await render(
    <CodeBlock code="x" writeText={() => Promise.reject(new Error('no'))} onCopy={onCopy} />,
  );

  await copy();

  expect(screen.getByText('Could not copy')).toBeOnTheScreen();
  expect(onCopy).not.toHaveBeenCalled();
});

test('shows and copies the picked tab', async () => {
  const writeText = jest.fn();
  const onValueChange = jest.fn();
  await render(<CodeBlock tabs={tabs} writeText={writeText} onValueChange={onValueChange} />);
  expect(screen.getByRole('button', { name: 'npm', selected: true })).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'pnpm' }));
  await copy();

  expect(onValueChange).toHaveBeenCalledWith('pnpm');
  expect(screen.getByRole('button', { name: 'pnpm', selected: true })).toBeOnTheScreen();
  expect(writeText).toHaveBeenCalledWith('pnpm add @lurtia/lurt-native');
});

test('has no copy button when it is not copyable', async () => {
  await render(<CodeBlock code="x" copyable={false} writeText={() => {}} />);
  expect(screen.queryByRole('button')).not.toBeOnTheScreen();
});
