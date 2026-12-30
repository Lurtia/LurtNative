import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lib = join(root, 'lib');
rmSync(lib, { recursive: true, force: true });
execFileSync(join(root, 'node_modules/.bin/tsc'), ['-p', 'tsconfig.build.json'], {
  cwd: root,
  stdio: 'inherit',
});

// The package is an ES module, so with `moduleResolution: nodenext` a declaration
// that imports `./button` finds nothing: it has to name the file. The code stays
// as it is, for Metro, which looks for platform files only without an extension.
for (const file of readdirSync(lib, { recursive: true })) {
  if (!file.endsWith('.d.ts')) continue;
  const path = join(lib, file);
  const declarations = readFileSync(path, 'utf8').replace(
    /(\bfrom\s+|\bimport\(\s*|^import\s+)(['"])(\.\.?(?:\/[^'"]*)?)\2/gm,
    (_, keyword, quote, specifier) => {
      const target = resolve(dirname(path), specifier);
      const suffix = existsSync(`${target}.d.ts`) ? '.js' : '/index.js';
      if (!existsSync(`${target}${suffix}`.replace(/\.js$/, '.d.ts'))) {
        throw new Error(`${file} imports ${specifier}, which has no declarations`);
      }
      return `${keyword}${quote}${specifier}${suffix}${quote}`;
    },
  );
  writeFileSync(path, declarations);
}
