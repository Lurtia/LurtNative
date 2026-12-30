// What would be published: every export points at a file, and no test or story.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const [{ files }] = JSON.parse(
  execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: root }),
);
const packed = new Set(files.map((file) => file.path));
const targets = Object.values(manifest.exports).flatMap((entry) =>
  typeof entry === 'string' ? [entry] : Object.values(entry),
);

const documents = ['package.json', 'README.md', 'LICENSE', 'CHANGELOG.md'];
// Built code, its sources and the theme: nothing else belongs in the package.
const expected =
  /^(lib|src)\/.+\.(js|ts|tsx|css|map)$|^jest\/.+\.cjs$|^(package\.json|README\.md|LICENSE|CHANGELOG\.md)$/;

// An icon from the root of the package brings every icon into the app's bundle.
const rootIcons = [...packed]
  .filter((path) => /^lib\/.+\.js$/.test(path))
  .filter((path) =>
    /^(import|export)\s[^;]*from 'lucide-react-native';/m.test(
      readFileSync(join(root, path), 'utf8'),
    ),
  );

// The types as `moduleResolution: nodenext` reads them, the strictest way: a name
// of each entry point has to be there. The package resolves itself by its name.
function nodenextErrors() {
  const directory = join(root, 'node_modules/.cache/check-package');
  const file = join(directory, 'nodenext.mts');
  mkdirSync(directory, { recursive: true });
  writeFileSync(
    file,
    `import { Button, Select, useToastManager, type ButtonProps } from '${manifest.name}';
import { Markdown } from '${manifest.name}/markdown';
import { RichTextEditor } from '${manifest.name}/rich-text-editor';
import { expoFilePicker } from '${manifest.name}/expo-pickers';
export const all = [Button, Select, useToastManager, Markdown, RichTextEditor, expoFilePicker];
export type Props = ButtonProps;
`,
  );
  try {
    execFileSync(
      join(root, 'node_modules/.bin/tsc'),
      [
        ...['--noEmit', '--strict', '--skipLibCheck', '--ignoreConfig'],
        ...['--module', 'nodenext', '--moduleResolution', 'nodenext'],
        file,
      ],
      { cwd: root, encoding: 'utf8' },
    );
    return [];
  } catch (error) {
    return [`types are broken with moduleResolution nodenext:\n${error.stdout}`];
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

const problems = [
  ...nodenextErrors(),
  ...rootIcons.map((path) => `imports all of lucide-react-native: ${path}`),
  ...targets
    .map((target) => posix.normalize(target))
    .filter((target) => !packed.has(target))
    .map((target) => `exported but not packed: ${target}`),
  ...[...packed]
    .filter((path) => /\.(test|stories)\.|^src\/test\//.test(path) || !expected.test(path))
    .map((path) => `should not be packed: ${path}`),
  ...documents.filter((path) => !packed.has(path)).map((path) => `not packed: ${path}`),
];
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`Package is fine: ${packed.size} files.`);
