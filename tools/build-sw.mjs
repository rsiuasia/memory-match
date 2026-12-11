// Refreshes the list of cached files in sw.js. With --bump it also raises the cache
// version (mm-v1 -> mm-v2), which makes installed iPads download the new release.
// Run:  node tools/build-sw.mjs --bump
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const INCLUDE = ['index.html', 'style.css', 'game.js', 'manifest.json', 'packs', 'art', 'fonts', 'icons'];
const SKIP = /(\.md|\.txt|icon\.svg)$/;
const files = ['./'];
function walk(p) {
  const full = join(ROOT, p);
  if (statSync(full).isDirectory()) readdirSync(full).sort().forEach((f) => walk(join(p, f)));
  else if (!SKIP.test(p)) files.push('./' + relative(ROOT, full).split('\\').join('/'));
}
INCLUDE.forEach(walk);

let sw = readFileSync(join(ROOT, 'sw.js'), 'utf8');
sw = sw.replace(/(\/\* ASSETS:START[^\n]*\n)[\s\S]*?(\s*\/\* ASSETS:END)/, (_, a, b) => a + files.map((f) => `  '${f}',`).join('\n') + b);
if (process.argv.includes('--bump')) {
  sw = sw.replace(/CACHE_VERSION = 'mm-v(\d+)'/, (_, n) => `CACHE_VERSION = 'mm-v${+n + 1}'`);
}
writeFileSync(join(ROOT, 'sw.js'), sw);
console.log(sw.match(/CACHE_VERSION = '([^']+)'/)[1], '-', files.length, 'files');
