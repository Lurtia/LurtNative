import { htmlToMarkdown, markdownToHtml, type Images } from './convert';

const wrap = (body: string) => `<html>\n${body}\n</html>`;

const roundTrip = (markdown: string) => {
  const images: Images = new Map();
  return htmlToMarkdown(markdownToHtml(markdown, images), images);
};

describe('markdownToHtml', () => {
  it('writes the blocks of the view', () => {
    expect(markdownToHtml('## Title\n\n- [x] done\n- [ ] open\n\n> said')).toBe(
      wrap(
        '<h2>Title</h2>\n<ul data-type="checkbox">\n<li checked>done</li>\n<li>open</li>\n</ul>\n<blockquote>\n<p>said</p>\n</blockquote>',
      ),
    );
  });

  it('writes marks, links and mentions', () => {
    expect(markdownToHtml('**b _i_** [site](https://x.dev) [@Ada](mention:ada)')).toBe(
      wrap(
        '<p><b>b </b><b><i>i</i></b> <a href="https://x.dev">site</a> <mention text="@Ada" indicator="@" id="ada">@Ada</mention></p>',
      ),
    );
  });

  it('escapes text and drops an unsafe address', () => {
    expect(markdownToHtml('a < b & [x](javascript:alert(1))')).toBe(
      wrap('<p>a &lt; b &amp; x</p>'),
    );
  });

  it('writes an empty document', () => {
    expect(markdownToHtml('')).toBe(wrap('<p></p>'));
  });
});

describe('htmlToMarkdown', () => {
  it('reads an empty document', () => {
    expect(htmlToMarkdown(wrap('<p></p>'))).toBe('');
    expect(htmlToMarkdown(wrap('<br>'))).toBe('');
  });

  it('reads numeric references, as the view writes them', () => {
    expect(htmlToMarkdown(wrap('<p>za&#380;&#243;&#322;&#263; &#128512;</p>'))).toBe('zażółć 😀');
  });

  it('keeps spaces outside marks', () => {
    expect(htmlToMarkdown(wrap('<p>a<b> bold </b>word</p>'))).toBe('a **bold** word');
  });

  it('closes marks in order', () => {
    expect(htmlToMarkdown(wrap('<p><b>bold </b><b><i>both</i></b><i> slanted</i></p>'))).toBe(
      '**bold *both*** *slanted*',
    );
  });

  it('keeps typed text from being read as Markdown', () => {
    expect(htmlToMarkdown(wrap('<p># not a title, 2*3 and snake_case</p>'))).toBe(
      '\\# not a title, 2\\*3 and snake_case',
    );
    expect(htmlToMarkdown(wrap('<p>1. not a list</p>'))).toBe('1\\. not a list');
  });

  it('keeps an address that touches a word a link', () => {
    const link = '<a href="https://x.dev">https://x.dev</a>';
    const written = '[https://x.dev](https://x.dev)';
    expect(htmlToMarkdown(wrap(`<p>see${link}</p>`))).toBe(`see${written}`);
    expect(htmlToMarkdown(wrap(`<p>${link}now</p>`))).toBe(`${written}now`);
    expect(htmlToMarkdown(wrap(`<p>(${link}), ok</p>`))).toBe('(https://x.dev), ok');
  });

  it('makes no image of a link after an exclamation mark', () => {
    expect(htmlToMarkdown(wrap('<p>Hey!<a href="https://x.dev">site</a></p>'))).toBe(
      'Hey\\![site](https://x.dev)',
    );
    expect(roundTrip('Hey\\![@Ada](mention:ada)')).toBe('Hey\\![@Ada](mention:ada)');
  });

  it('writes an address the view linked on its own as it is', () => {
    expect(htmlToMarkdown(wrap('<p><a href="https://x.dev/a_b">https://x.dev/a_b</a></p>'))).toBe(
      'https://x.dev/a_b',
    );
  });
});

describe('round trip', () => {
  it.each([
    'A paragraph.\n\nAnother one.',
    '# One\n\n### Three',
    '**bold** *italic* ~~gone~~ `code`',
    '- one\n- two',
    '1. one\n2. two',
    '- [x] done\n- [ ] open',
    '> a quote\n>\n> of two lines',
    '```\nconst a = 1;\n\nconst b = "<b>";\n```',
    'A [link](https://example.com) and [@Ada Lovelace](mention:ada).',
    '![A cat](https://example.com/cat.png)',
    'Before\n\n---\n\nAfter',
  ])('gives back %j', (markdown) => {
    expect(roundTrip(markdown)).toBe(markdown);
  });

  it('keeps a table as a block of code', () => {
    expect(roundTrip('| a |\n| - |\n| 1 |')).toBe('```\n| a |\n| - |\n| 1 |\n```');
  });

  it('flattens nested lists', () => {
    expect(roundTrip('- one\n  - two')).toBe('- one\n- two');
  });

  it('takes a block out of a list, after its item, and keeps its lines', () => {
    expect(roundTrip('- item\n\n  ```\n  line1\n  line2\n  ```\n- next')).toBe(
      '- item\n\n```\nline1\nline2\n```\n\n- next',
    );
    expect(roundTrip('- ```\n  only\n  ```')).toBe('```\nonly\n```');
    expect(roundTrip('> - item\n>\n>   ```\n>   line1\n>   line2\n>   ```')).toContain('line1`');
  });
});
