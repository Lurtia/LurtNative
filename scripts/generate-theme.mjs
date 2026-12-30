// Turns the tokens of the web library (github.com/Lurtia/Lurt) into the Uniwind
// theme and the same values for JavaScript, so both libraries look alike.
//
//   pnpm tokens <path to a Lurt checkout>    (default: ../Lurt)
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const web = resolve(process.argv[2] ?? process.env.LURT_WEB ?? join(root, '..', 'Lurt'));
const read = (file) => readFileSync(join(web, 'src', 'styles', file), 'utf8');
const tokensCss = read('tokens.css');
const themeCss = read('theme-tokens.css');
const commit = execFileSync('git', ['-C', web, 'rev-parse', '--short', 'HEAD']).toString().trim();

/** The declarations of the first block that starts with `opening`. */
function block(css, opening) {
  const start = css.indexOf(opening);
  if (start < 0) throw new Error(`No block ${opening}`);
  const body = css.slice(start + opening.length, css.indexOf('\n}', start));
  return new Map(
    [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]),
  );
}

const lightTokens = block(tokensCss, ":root,\n.light,\n[data-theme='light'] {");
const darkTokens = block(tokensCss, ".dark,\n[data-theme='dark'] {");
const motionTokens = block(tokensCss, ':root {');
const inline = block(themeCss, '@theme inline {');
const fixed = block(themeCss, '@theme {');

/** A token is a colour, or a chain of variables that ends in its default one. */
function defaultColor(value, name) {
  const hex = value.match(/#[0-9a-fA-F]{3,8}(?![\s\S]*#)/);
  if (!hex) throw new Error(`No default colour for ${name}: ${value}`);
  return hex[0].toLowerCase();
}

// Every colour Tailwind knows, by its utility name.
const colorNames = [...inline.keys()]
  .filter((key) => key.startsWith('--color-'))
  .map((key) => key.slice('--color-'.length));
// Read by the focus shadows, which have no colour utility of their own.
const shadowColors = [...lightTokens.keys()]
  .filter((key) => /^--lurt-shadow-(inset|focus)-/.test(key))
  .map((key) => key.slice('--lurt-'.length));

const palette = (tokens) =>
  Object.fromEntries(
    [...colorNames, ...shadowColors].map((name) => [
      name,
      defaultColor(tokens.get(`--lurt-${name}`), name),
    ]),
  );
const light = palette(lightTokens);
const dark = palette(darkTokens);

// `text-accent` and its states have a colour of their own, readable as text.
const textColorOverrides = [...inline]
  .filter(([key]) => key.startsWith('--text-color-'))
  .map(([key, value]) => [
    key.slice('--text-color-'.length),
    value.match(/var\(--lurt-([\w-]+)\)/)[1],
  ]);

const ms = (value) => Number.parseInt(value, 10);
const durations = {};
const easings = {};
for (const [key, value] of motionTokens) {
  if (key.startsWith('--lurt-duration-')) durations[key.slice(16)] = ms(value);
  if (key.startsWith('--lurt-ease-')) {
    easings[key.slice(12)] = value
      .match(/cubic-bezier\(([^)]+)\)/)[1]
      .split(',')
      .map(Number);
  }
}

// The corners at their default: 24px, nested surfaces 8px apart.
const radius = {
  xs: 6,
  sm: 4,
  md: 8,
  lg: 16,
  xl: 24,
  '2xl': 32,
  snug: 20,
  control: 9999,
  'control-sm': 16,
  'control-md': 20,
  'control-lg': 24,
};
const radiusNames = [...inline.keys()]
  .filter((key) => key.startsWith('--radius-'))
  .map((key) => key.slice('--radius-'.length));
for (const name of radiusNames) {
  if (!(name in radius)) throw new Error(`Unknown radius ${name}: give it a value here`);
}

const rem = (value) => Math.round(Number.parseFloat(value) * 16 * 1000) / 1000;
const textNames = [...fixed.keys()]
  .filter((key) => /^--text-[\w-]+$/.test(key) && !key.includes('--', 2))
  .map((key) => key.slice('--text-'.length));
const textStyles = Object.fromEntries(
  textNames.map((name) => {
    const size = rem(fixed.get(`--text-${name}`));
    const spacing = Number.parseFloat(fixed.get(`--text-${name}--letter-spacing`));
    return [
      name,
      {
        fontSize: size,
        lineHeight: rem(fixed.get(`--text-${name}--line-height`)),
        fontWeight: fixed.get(`--text-${name}--font-weight`),
        letterSpacing: Math.round(size * spacing * 1000) / 1000,
      },
    ];
  }),
);

// One family per weight: Android does not pick the face of a loaded font by weight.
const fonts = {
  400: 'sans',
  500: 'sans-medium',
  600: 'sans-semibold',
};
const family = (name, weight) => (name.startsWith('code-') ? 'mono' : fonts[weight]);

const shadows = [...inline]
  .filter(([key]) => key.startsWith('--shadow-'))
  .map(([key, value]) => [
    key,
    value
      // The surface gap and the colour of a ring are theme colours.
      .replaceAll('var(--lurt-surface)', 'var(--color-surface)')
      .replaceAll('var(--lurt-success)', 'var(--color-success)')
      .replaceAll('var(--lurt-warning)', 'var(--color-warning)')
      .replaceAll('var(--lurt-line-input)', 'var(--color-line-input)')
      .replaceAll(/var\(--lurt-(shadow-[\w-]+)\)/g, 'var(--color-$1)'),
  ]);

// The web library mixes the states and soft fills of its primary colour in the
// browser. The same mixes here are a stylesheet of their own: it replaces the
// hand-picked values, so an app imports it only when it sets its own accent.
const fromAccent = (tokens) =>
  [...tokens]
    .filter(
      ([name, value]) =>
        name.startsWith('--lurt-from-') && value.includes('var(--lurt-source-primary)'),
    )
    .map(([name, value]) => {
      const token = name.slice('--lurt-from-'.length);
      if (!colorNames.includes(token) && !shadowColors.includes(token)) {
        throw new Error(`Unknown colour ${token} mixed from the primary one`);
      }
      const mix = value
        .replaceAll('var(--lurt-source-primary)', 'var(--color-accent)')
        .replaceAll('var(--lurt-surface)', 'var(--color-surface)');
      if (mix.includes('--lurt-')) throw new Error(`Cannot translate ${name}: ${value}`);
      return `      --color-${token}: ${mix};`;
    })
    .join('\n');

// Weight utilities of Tailwind that pick the face, as one family holds one weight.
// Two declarations, so that `font-mono` still wins over them.
const weights = [
  ['normal', 400, 'var(--font-sans)'],
  ['medium', 500, 'var(--font-sans-medium)'],
  ['semibold', 600, 'var(--font-sans-semibold)'],
  ['bold', 700, 'var(--font-sans-bold, var(--font-sans-semibold))'],
];

const banner = `Generated by scripts/generate-theme.mjs from Lurt ${commit}. Do not edit.`;

const themeVariant = (name, colors) => `    @variant ${name} {
${Object.entries(colors)
  .map(([key, value]) => `      --color-${key}: ${value};`)
  .join('\n')}
${textColorOverrides.map(([key, source]) => `      --text-color-${key}: var(--color-${source});`).join('\n')}
    }`;

const css = `/* ${banner} */

/* The classes the components use. */
@source '..';

@layer theme {
  :root {
${themeVariant('light', light)}

${themeVariant('dark', dark)}
  }
}

@theme {
  /* Load these faces under these names, or point the variables at your own. */
  --font-sans: 'Inter-Regular';
  --font-sans-medium: 'Inter-Medium';
  --font-sans-semibold: 'Inter-SemiBold';
  --font-mono: 'JetBrainsMono-Regular';

  --spacing: 4px;
  --spacing-surface: 8px;

${Object.entries(radius)
  .map(([name, value]) => `  --radius-${name}: ${value}px;`)
  .join('\n')}

${shadows.map(([key, value]) => `  ${key}: ${value};`).join('\n')}

${Object.entries(durations)
  .map(([name, value]) => `  --transition-duration-${name}: ${value}ms;`)
  .join('\n')}
${Object.entries(easings)
  .map(([name, value]) => `  --ease-${name}: cubic-bezier(${value.join(', ')});`)
  .join('\n')}

${[...fixed]
  .filter(([key]) => /^--(color-swatch|container|breakpoint)-/.test(key))
  .map(([key, value]) => {
    const px = value.endsWith('rem') ? `${rem(value)}px` : value.toLowerCase();
    return `  ${key}: ${px};`;
  })
  .join('\n')}
}

/* \`font-semibold\` and the like pick the face of the weight. The heaviest face
   loaded is SemiBold: \`font-bold\` takes \`--font-sans-bold\` once an app sets it. */
${weights
  .map(
    ([name, weight, face]) => `@utility font-${name} {
  font-family: ${face};
  font-weight: ${weight};
}`,
  )
  .join('\n\n')}

/* The text styles. A utility, not \`--text-*\`, to set the family of the weight. */
${Object.entries(textStyles)
  .map(
    ([name, style]) => `@utility text-${name} {
  font-family: var(--font-${family(name, style.fontWeight)});
  font-size: ${style.fontSize}px;
  line-height: ${style.lineHeight}px;
  letter-spacing: ${style.letterSpacing}px;
}`,
  )
  .join('\n\n')}
`;

const ts = `// ${banner}

/** The colours of the theme, for what a class cannot colour: icons and animations. */
export const colors = {
  light: ${JSON.stringify(light)},
  dark: ${JSON.stringify(dark)},
} as const;

export type ColorToken = keyof (typeof colors)['light'];
export type ThemeName = keyof typeof colors;

/** Milliseconds. */
export const durations = ${JSON.stringify(durations)} as const;

/** The control points of each curve. */
export const easings = ${JSON.stringify(easings)} as const;

export const radius = ${JSON.stringify(radius)} as const;

export const textStyles = ${JSON.stringify(textStyles)} as const;

/** Class names tailwind-merge has to know to merge them. */
export const themeKeys = {
  text: ${JSON.stringify(textNames)},
  radius: ${JSON.stringify(Object.keys(radius))},
  shadow: ${JSON.stringify(shadows.map(([key]) => key.slice('--shadow-'.length)))},
  spacing: ['surface'],
  duration: ${JSON.stringify(Object.keys(durations))},
  ease: ${JSON.stringify(Object.keys(easings))},
  container: ${JSON.stringify([...fixed.keys()].filter((k) => k.startsWith('--container-')).map((k) => k.slice('--container-'.length)))},
};
`;

const accentCss = `/* ${banner} */

/* The states, soft fills, selected rows, focus rings and first chart colour,
   mixed from \`--color-accent\`. Import it after theme.css and set that one. */
@layer theme {
  :root {
    @variant light {
${fromAccent(lightTokens)}
    }

    @variant dark {
${fromAccent(darkTokens)}
    }
  }
}
`;

writeFileSync(join(root, 'src/styles/theme.css'), css);
writeFileSync(join(root, 'src/styles/accent.css'), accentCss);
writeFileSync(join(root, 'src/theme/tokens.ts'), ts);
execFileSync(join(root, 'node_modules/.bin/prettier'), ['--write', 'src/theme/tokens.ts'], {
  cwd: root,
  stdio: 'inherit',
});
console.log(`Theme written from ${web} at ${commit}.`);
