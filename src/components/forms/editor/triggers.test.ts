import { triggerAt } from './triggers';

const both = { mention: true, command: true };
/** `|` is the caret. */
const at = (text: string, kinds = both) =>
  triggerAt(text.replace('|', ''), text.indexOf('|'), kinds);

describe('triggerAt', () => {
  it.each([
    ['@|', 'mention', ''],
    ['hi @ad|', 'mention', 'ad'],
    ['(@Ada Lo|)', 'mention', 'Ada Lo'],
    ['@żó|', 'mention', 'żó'],
    ['/|', 'command', ''],
    ['text /head 1|', 'command', 'head 1'],
    ['one\n/co|', 'command', 'co'],
    ['@ada /tab|', 'command', 'tab'],
  ])('opens for %s', (text, kind, query) => {
    expect(at(text)).toMatchObject({ kind, query });
  });

  it.each([
    'ada@acme.dev|',
    'and/or|',
    'https://a.dev|',
    '@ noon|',
    '@ada  x|',
    '@ada\n|',
    '/ x|',
    '`@ada|',
    '```\n@ada|',
    '~~~\n/|',
    'plain|',
    '@[x|',
  ])('stays closed for %s', (text) => {
    expect(at(text)).toBeNull();
  });

  it('knows where the character is', () => {
    expect(at('hi @ad|')).toMatchObject({ start: 3 });
  });

  it('does not open inside the name of a mention that is there', () => {
    expect(at('[@Ad|a](mention:ada)')).toBeNull();
  });

  it('opens only the lists that are asked for', () => {
    expect(at('@a|', { mention: false, command: true })).toBeNull();
    expect(at('/a|', { mention: true, command: false })).toBeNull();
  });
});

describe('a list of your own', () => {
  const own = {
    mention: true,
    command: true,
    custom: [
      { character: '#', allowSpaces: true },
      { character: ':', minQuery: 2 },
    ],
  };
  const find = (text: string) => at(text, own);

  it.each([
    ['#|', '#', ''],
    ['see #12|', '#', '12'],
    ['#fix login|', '#', 'fix login'],
    [':sm|', ':', 'sm'],
    ['@ada :+1|', ':', '+1'],
  ])('opens for %s', (text, character, query) => {
    expect(find(text)).toMatchObject({ kind: 'custom', character, query });
  });

  it.each([
    '# Title|',
    '##|',
    'a#1|',
    ':s|',
    ': soon|',
    ':so on|',
    'note:ab|',
    '`#1|',
    '[x](#part|)',
    '[#1|2](/issues/12)',
  ])('stays closed for %s', (text) => expect(find(text)).toBeNull());

  it('leaves @ and / to mentions and commands while they are on', () => {
    const taken = { mention: true, command: false, custom: [{ character: '@' }] };
    expect(at('@a|', taken)?.kind).toBe('mention');
    expect(at('@a|', { ...taken, mention: false })?.kind).toBe('custom');
  });
});
