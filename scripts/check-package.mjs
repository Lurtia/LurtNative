// What would be published: every export points at a file, and no test or story.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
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

const problems = [
  ...targets
    .map((target) => posix.normalize(target))
    .filter((target) => !packed.has(target))
    .map((target) => `exported but not packed: ${target}`),
  ...[...packed]
    .filter((path) => /\.(test|stories)\.|^src\/test\//.test(path))
    .map((path) => `should not be packed: ${path}`),
];
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`Package is fine: ${packed.size} files.`);
