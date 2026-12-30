import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { decodeEntities } from './entities';
import { Markdown } from './markdown';
import { parse, setTask } from './parse';
import { safeUrl } from './safe-url';

test('keeps only safe addresses', () => {
  expect(safeUrl('https://lurt.dev')).toBe('https://lurt.dev');
  expect(safeUrl('/docs?a=b:c')).toBe('/docs?a=b:c');
  expect(safeUrl('javascript:alert(1)')).toBe('');
  expect(safeUrl('file:///etc/passwd')).toBe('');
});

test('reads character references', () => {
  expect(decodeEntities('a &amp; b &#8364; &#x41; &unknown; & c')).toBe('a & b € A &unknown; & c');
});

test('reads text that nests without end', async () => {
  const depth = (tokens: readonly object[]): number =>
    1 + Math.max(0, ...tokens.map((token) => ('tokens' in token ? depth(token.tokens as []) : 0)));
  expect(depth(parse(`${'>'.repeat(500)} deep`))).toBeLessThan(20);

  await render(<Markdown>{`${'>'.repeat(9000)} deeper`}</Markdown>);
  expect(screen.getByText(/deeper$/)).toBeOnTheScreen();
});

test('reads character references in the address of an image', async () => {
  await render(
    <Markdown allowImage={() => false}>{'![Cat](https://x.dev/i?a=1&amp;b=2)'}</Markdown>,
  );
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await fireEvent.press(screen.getByRole('link', { name: 'Cat' }));
  expect(open).toHaveBeenCalledWith('https://x.dev/i?a=1&b=2');
});

test('ticks the box that was pressed, wherever it is', () => {
  const text = '```\n- [ ] not one\n```\n\n- [ ] first\n  - [x] nested\n\n> 1. [ ] quoted\n';
  expect(setTask(text, 0, true)).toBe(text.replace('- [ ] first', '- [x] first'));
  expect(setTask(text, 1, false)).toBe(text.replace('[x] nested', '[ ] nested'));
  expect(setTask(text, 2, true)).toBe(text.replace('[ ] quoted', '[x] quoted'));
  expect(setTask(text, 3, true)).toBeNull();
});

test('draws headings, text, lists, tables and code', async () => {
  await render(
    <Markdown>
      {[
        '# Title & more',
        'Some **bold** and `code`,\nwrapped.',
        '3. third',
        '| Name | Count |\n|---|---:|\n| one | 2 |',
        '```ts\nconst a = 1;\n```',
        '<b>raw</b>',
      ].join('\n\n')}
    </Markdown>,
  );

  expect(screen.getByRole('header', { name: 'Title & more' })).toBeOnTheScreen();
  expect(screen.getByText('Some bold and code, wrapped.')).toBeOnTheScreen();
  expect(screen.getByText('3.')).toBeOnTheScreen();
  expect(screen.getByText('Count')).toBeOnTheScreen();
  expect(screen.getByLabelText('Code: const a = 1;')).toBeOnTheScreen();
  expect(screen.getByText('<b>raw</b>')).toBeOnTheScreen();
});

test('opens a safe link and leaves an unsafe one as text', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  const onLinkPress = jest.fn();
  const view = await render(<Markdown>[site](https://lurt.dev) [bad](javascript:x)</Markdown>);

  await fireEvent.press(screen.getByRole('link', { name: 'site' }));
  expect(open).toHaveBeenCalledWith('https://lurt.dev');
  expect(screen.queryByRole('link', { name: 'bad' })).not.toBeOnTheScreen();

  await view.rerender(<Markdown onLinkPress={onLinkPress}>[docs](/docs)</Markdown>);
  await fireEvent.press(screen.getByRole('link', { name: 'docs' }));
  expect(onLinkPress).toHaveBeenCalledWith('/docs');
});

test('draws a mention as it is asked to', async () => {
  const renderMention = jest.fn(() => 'Ada L.');
  const view = await render(<Markdown>Ask [@Ada](mention:ada)</Markdown>);
  expect(screen.getByText('Ask @Ada')).toBeOnTheScreen();

  await view.rerender(<Markdown renderMention={renderMention}>Ask [@Ada](mention:ada)</Markdown>);
  expect(renderMention).toHaveBeenCalledWith({ id: 'ada', label: '@Ada' });
  expect(screen.getByText('Ask Ada L.')).toBeOnTheScreen();
});

test('ticks a task only when somebody listens', async () => {
  const view = await render(<Markdown>{'- [ ] write\n- [x] read'}</Markdown>);
  expect(screen.getByRole('checkbox', { name: 'write' })).toBeDisabled();
  expect(screen.getByRole('checkbox', { name: 'read', checked: true })).toBeOnTheScreen();

  const onTaskToggle = jest.fn();
  await view.rerender(<Markdown onTaskToggle={onTaskToggle}>{'- [ ] write\n- [x] read'}</Markdown>);
  await fireEvent.press(screen.getByRole('checkbox', { name: 'write' }));
  expect(onTaskToggle).toHaveBeenCalledWith('- [x] write\n- [x] read');
});

test('shows an image that is not allowed as a link', async () => {
  await render(
    <Markdown allowImage={(src) => src.startsWith('https://ok.')}>
      {'![kept](https://ok.example/a.png)\n\n![tracker](https://other.example/b.png)'}
    </Markdown>,
  );

  expect(screen.getByRole('image', { name: 'kept' })).toBeOnTheScreen();
  expect(screen.getByRole('link', { name: 'tracker' })).toBeOnTheScreen();
});

test('tries the next image after one failed in the same place', async () => {
  const view = await render(<Markdown>{'![Cat](https://x.dev/broken.png)'}</Markdown>);
  await fireEvent(screen.getByRole('image', { name: 'Cat' }), 'error', {});
  expect(screen.getByRole('link', { name: 'Cat' })).toBeOnTheScreen();

  await view.rerender(<Markdown>{'![Cat](https://x.dev/cat.png)'}</Markdown>);

  expect(screen.getByRole('image', { name: 'Cat' })).toBeOnTheScreen();
});
