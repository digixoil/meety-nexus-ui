// Builds dist/: JavaScript and declarations with tsc (one module per source file, so that
// applications keep only what they use), and the style sheet with the Tailwind CLI.
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, statSync } from 'node:fs';

// Through Node, not npx: that is a .cmd file on Windows, which needs a shell.
const run = (tool, args) =>
  execFileSync(process.execPath, [`node_modules/${tool}`, ...args], { stdio: 'inherit' });
// The version that applications can show must be the one of the package.
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
if (!readFileSync('src/version.ts', 'utf8').includes(`'${version}'`)) {
  throw new Error(`src/version.ts does not say ${version}, the version of package.json`);
}
rmSync('dist', { recursive: true, force: true });
rmSync('node_modules/.tmp/tsconfig.lib.tsbuildinfo', { force: true });
run('typescript/bin/tsc', ['-p', 'tsconfig.lib.json']);
run('@tailwindcss/cli/dist/index.mjs', [
  '-i',
  'src/styles.css',
  '-o',
  'dist/styles.css',
  '--minify',
]);

const compiled = readFileSync('dist/styles.css', 'utf8');
// Tailwind's fallback for older browsers sets its own `--tw-*` variables on every element, only
// those, and only where `@property` is missing. Everything else must stay inside the components.
const fallback =
  /@layer properties\{@supports[^{]*\{\*,:?:before,:?:after,:?:backdrop\{([^}]*)\}\}\}/;
const declarations = compiled.match(fallback)?.[1] ?? '';
if (declarations.split(';').some((line) => line.trim() && !line.trim().startsWith('--tw-'))) {
  throw new Error('the fallback of dist/styles.css sets more than Tailwind variables');
}
// Tokens are set on the root and on theme scopes, and only they.
const root = /:root,(?::host|\[data-mn-theme\])\{([^}]*)\}/g;
for (const [, declarations] of compiled.matchAll(root)) {
  if (declarations.split(';').some((line) => line.trim() && !line.trim().startsWith('--mn-'))) {
    throw new Error('a root rule of dist/styles.css sets more than --mn- tokens');
  }
}
const css = compiled.replace(fallback, '').replace(root, '');
// Guards: no reset of the page, no rule for a plain element, nothing from outside.
for (const [what, pattern] of [
  [
    'a global selector',
    /(^|[{}\s,;])(:root|html|body|\*|::?before|::?after|button|input|select|ul|ol|li|label|a|h[1-6]|p)\s*[,{]/m,
  ],
  ['an outside URL', /url\((?!["']?data:)/],
  ['an import', /@import/],
]) {
  if (pattern.test(css)) {
    throw new Error(`dist/styles.css contains ${what}`);
  }
}
console.log(`dist/styles.css: ${statSync('dist/styles.css').size} bytes`);
