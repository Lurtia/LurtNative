import { matchCommands, matchMentions } from './match';

const people = [
  { id: '1', label: 'Grace Hopper', description: 'admiral@navy.mil' },
  { id: '2', label: 'Ada Lovelace' },
  { id: '3', label: 'Katherine Ada' },
  { id: '4', label: 'Łukasz Żak' },
  { id: '5', label: 'Canada Dry' },
];

const ids = (query: string) => matchMentions(people, query).map((person) => person.id);

describe('matchMentions', () => {
  it('lists the start of a name, then of a word, then the middle, then the rest', () => {
    expect(ids('ad')).toEqual(['2', '3', '5', '1']);
  });

  it('keeps everybody for no query', () => {
    expect(ids('')).toHaveLength(5);
  });

  it('does not mind accents and case', () => {
    expect(ids('lukasz zak')).toEqual(['4']);
  });
});

describe('matchCommands', () => {
  const commands = [
    { label: 'Heading 1', keywords: 'h1 title' },
    { label: 'Bulleted list', keywords: 'unordered' },
  ];

  it('matches every word to the start of a word of the label or the keywords', () => {
    expect(matchCommands(commands, 'head 1')).toEqual([commands[0]]);
    expect(matchCommands(commands, 'unord')).toEqual([commands[1]]);
    expect(matchCommands(commands, 'list bul')).toEqual([commands[1]]);
    expect(matchCommands(commands, 'eading')).toEqual([]);
  });
});
