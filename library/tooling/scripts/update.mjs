import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve, dirname} from 'node:path';
import {renderCollection} from './catalog.mjs';
import {localizeReadmes,localizationDiagnostics} from './localize.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
if (process.argv.slice(2).some(a => a !== '--check')) throw Error('Usage: node scripts/update.mjs [--check]');
const data = JSON.parse(await readFile(resolve(root, 'library/tooling/data/snapshot.json'), 'utf8'));
// Validate and render everything before the first write.
const catalog = JSON.parse(await readFile(resolve(root, 'library/tooling/data/catalog.json'), 'utf8'));
const baseFiles = renderCollection(data, catalog);
const files = new Map([...baseFiles, ...localizeReadmes(baseFiles)]), changed = [];
if(localizationDiagnostics.length)console.warn(`${localizationDiagnostics.length} dynamic strategy translations need review; existing English summaries retained.`);
for (const [path, content] of files) {
  const target = resolve(root, path);
  let before;
  try { before = await readFile(target, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  if (before === content) continue;
  changed.push(path);
  if (!process.argv.includes('--check')) {
    await mkdir(dirname(target), {recursive: true});
    await writeFile(target, content);
  }
}
if (process.argv.includes('--check') && changed.length) {
  console.error('Generated files differ:', changed.join(', ')); process.exitCode = 1;
} else console.log(`${catalog.accounts.length} directory accounts; ${data.accounts.length} source-reviewed cases; ${files.size} Markdown files; ${changed.length} changed.`);
