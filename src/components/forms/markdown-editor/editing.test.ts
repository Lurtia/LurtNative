import {
  applyEdit,
  continueList,
  formatBlock,
  indentLines,
  insertLink,
  insertParagraph,
  linkOnPaste,
  mapOffset,
  replaceQuery,
  toggleWrap,
  type Edit,
} from './editing';

/** A text with its selection: `|` for a caret, two for a selection. */
const read = (marked: string) => {
  const start = marked.indexOf('|');
  const end = marked.lastIndexOf('|');
  return {
    text: marked.replaceAll('|', ''),
    selection: { start, end: end > start ? end - 1 : start },
  };
};
const show = (text: string, { start, end }: { start: number; end: number }) =>
  start === end
    ? `${text.slice(0, start)}|${text.slice(start)}`
    : `${text.slice(0, start)}|${text.slice(start, end)}|${text.slice(end)}`;

/** The result of an edit on a marked text, marked the same way. */
function run(
  marked: string,
  edit: (text: string, selection: { start: number; end: number }) => Edit | null,
) {
  const { text, selection } = read(marked);
  const made = edit(text, selection);
  return made && show(applyEdit(text, made), made.selection);
}

describe('toggleWrap', () => {
  const bold = (marked: string) => run(marked, (t, s) => toggleWrap(t, s, '**'));

  it('wraps, and unwraps again', () => {
    expect(bold('a |word| b')).toBe('a **|word|** b');
    expect(bold('a **|word|** b')).toBe('a |word| b');
    expect(bold('a |**word**| b')).toBe('a |word| b');
  });

  it('leaves the spaces at the ends outside', () => {
    expect(bold('a| word |b')).toBe('a **|word|** b');
  });

  it('puts the caret between the two', () => {
    expect(bold('a |')).toBe('a **|**');
  });
});

describe('continueList', () => {
  it.each([
    ['- one|', '- one\n- |'],
    ['  2. two|', '  2. two\n  3. |'],
    ['- [x] done|', '- [x] done\n- [ ] |'],
    ['> said|', '> said\n> |'],
    ['- one\n- |', '- one\n\n|'],
  ])('continues %s', (from, to) => {
    expect(run(from, continueList)).toBe(to);
  });

  it('leaves Enter alone elsewhere', () => {
    expect(run('plain|', continueList)).toBeNull();
    expect(run('|- one', continueList)).toBeNull();
  });
});

describe('indentLines', () => {
  it('nests a line under the item above, and takes it back', () => {
    expect(run('1. one\n2. two|', (t, s) => indentLines(t, s, 1))).toBe('1. one\n   2. two|');
    expect(run('1. one\n   2. two|', (t, s) => indentLines(t, s, -1))).toBe('1. one\n2. two|');
  });

  it('does nothing when there is nothing to take', () => {
    expect(run('a|', (t, s) => indentLines(t, s, -1))).toBeNull();
  });
});

describe('links', () => {
  it('makes a link of an address pasted over words', () => {
    expect(run('see |the docs|', (t, s) => linkOnPaste(t, s, 'https://a.dev/(x)'))).toBe(
      'see [the docs](https://a.dev/\\(x\\))|',
    );
  });

  it('leaves an ordinary paste alone', () => {
    expect(run('|words|', (t, s) => linkOnPaste(t, s, 'more words'))).toBeNull();
    expect(run('a|', (t, s) => linkOnPaste(t, s, 'https://a.dev'))).toBeNull();
    expect(run('|https://b.dev|', (t, s) => linkOnPaste(t, s, 'https://a.dev'))).toBeNull();
  });

  it('asks for the address by selecting a stand-in', () => {
    expect(run('|a [b]|', insertLink)).toBe('[a \\[b\\]](|url|)');
  });
});

describe('formatBlock', () => {
  it('makes and unmakes a list of the selected lines', () => {
    const bullet = (marked: string) => run(marked, (t, s) => formatBlock(t, s, 'bullet'));
    expect(bullet('|one\ntwo|')).toBe('|- one\n- two|');
    expect(bullet('|- one\n- two|')).toBe('|one\ntwo|');
  });

  it('turns a list item into a heading', () => {
    expect(run('- one|', (t, s) => formatBlock(t, s, 'heading2'))).toBe('## one|');
  });

  it('keeps a heading inside its quote', () => {
    expect(run('> one|', (t, s) => formatBlock(t, s, 'heading1'))).toBe('> # one|');
  });

  it('wraps lines in a fence longer than any inside', () => {
    expect(run('|```\nx\n```|', (t, s) => formatBlock(t, s, 'codeBlock'))).toContain(
      '````\n|```\nx\n```|\n````',
    );
  });

  it('puts a table on lines of its own', () => {
    expect(run('above|', (t, s) => formatBlock(t, s, 'table'))).toBe(
      'above\n\n| |Column| | Column |\n| --- | --- |\n|  |  |',
    );
  });
});

describe('replaceQuery', () => {
  it('takes the query out as it makes the block', () => {
    const made = replaceQuery('a /head', 2, 7, (text, at) => formatBlock(text, at, 'heading1'));
    expect(applyEdit('a /head', made)).toBe('# a ');
  });
});

describe('insertParagraph', () => {
  it('stands apart from what is around it', () => {
    expect(run('one|two', (t, s) => insertParagraph(t, s.start, 'FILE'))).toBe(
      'one\n\nFILE\n\n|two',
    );
    expect(run('|', (t, s) => insertParagraph(t, s.start, 'FILE'))).toBe('FILE\n|');
  });
});

describe('mapOffset', () => {
  it('moves a caret with its text', () => {
    expect(mapOffset('hello world', 'hello brave world', 11)).toBe(17);
    expect(mapOffset('hello world', 'hello brave world', 3)).toBe(3);
    expect(mapOffset('abc', '', 2)).toBe(0);
  });
});
