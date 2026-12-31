/**
 * @jest-environment node
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compile } from 'tailwindcss';

const read = (file: string) => readFileSync(join(__dirname, '../styles', file), 'utf8');
const theme = read('theme.css');
const accent = read('accent.css');

/** The variables of one theme of a stylesheet. */
function variables(css: string, name: 'light' | 'dark') {
  const body = css.split(`@variant ${name} {`)[1]!.split('\n    }')[0]!;
  return new Map(
    [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, key, value]) => [key!, value!]),
  );
}

describe.each(['light', 'dark'] as const)('the %s theme', (name) => {
  const base = variables(theme, name);
  const mixed = variables(accent, name);

  test('takes the colour of accent text from its tokens', () => {
    expect(base.get('--text-color-accent')).toBe('var(--color-accent-text)');
    expect(base.get('--text-color-accent-hover')).toBe('var(--color-accent-text-hover)');
    expect(base.get('--text-color-accent-pressed')).toBe('var(--color-accent-text-pressed)');
  });

  test('mixes every shade of the accent from --color-accent', () => {
    expect([...mixed.keys()].sort()).toEqual(
      [
        'accent-hover',
        'accent-pressed',
        'accent-soft',
        'accent-soft-hover',
        'accent-soft-pressed',
        'accent-text',
        'accent-text-hover',
        'accent-text-pressed',
        'chart-1',
        'focus-ring',
        'row-selected',
        'row-selected-hover',
        'shadow-focus-accent',
      ].map((token) => `--color-${token}`),
    );
    for (const [key, value] of mixed) {
      expect(base.has(key)).toBe(true);
      expect(value).toContain('var(--color-accent)');
    }
  });
});

describe('the weight utilities', () => {
  async function css(...classes: string[]) {
    // Uniwind declares the two variants the theme is written in.
    const variants = ['light', 'dark'].map(
      (name) => `@custom-variant ${name} (&:where(.${name}));`,
    );
    const { build } = await compile([...variants, theme, '@tailwind utilities;'].join('\n'));
    return build(classes);
  }

  test.each([
    ['font-normal', 'var(--font-sans)'],
    ['font-medium', 'var(--font-sans-medium)'],
    ['font-semibold', 'var(--font-sans-semibold)'],
    ['font-bold', 'var(--font-sans-bold, var(--font-sans-semibold))'],
  ])('%s picks the face of its weight', async (name, face) => {
    expect(await css(name)).toContain(`font-family: ${face};`);
  });

  test('leave a code font alone', async () => {
    const out = await css('font-semibold', 'font-mono');
    // The later rule wins.
    expect(out.indexOf('.font-mono')).toBeGreaterThan(out.indexOf('.font-semibold'));
  });
});

test('the accent stylesheet is exported', () => {
  const manifest = require('../../package.json');
  expect(manifest.exports['./accent.css']).toBe('./src/styles/accent.css');
});
