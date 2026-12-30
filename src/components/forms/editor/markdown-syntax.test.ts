import { fileMarkdown, mentionMarkdown } from './markdown-syntax';

test('writes a mention and a file as Markdown that reads back', () => {
  expect(mentionMarkdown({ id: 'ada', label: 'Ada [dev]' })).toBe('[@Ada \\[dev\\]](mention:ada)');
  expect(
    fileMarkdown({ url: 'https://x.dev/a b(1).png' }, { name: 'a.png', uri: 'file:///a.png' }),
  ).toBe('![a.png](https://x.dev/a%20b%281%29.png)');
  expect(
    fileMarkdown(
      { url: 'https://x.dev/r', name: 'Report' },
      { name: 'r.pdf', uri: 'file:///r.pdf', mimeType: 'application/pdf' },
    ),
  ).toBe('[Report](https://x.dev/r)');
});
