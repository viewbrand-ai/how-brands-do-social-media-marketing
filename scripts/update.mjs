import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve, dirname} from 'node:path';
import {renderAll} from './render.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
if (process.argv.slice(2).some(a => a !== '--check')) throw Error('Usage: node scripts/update.mjs [--check]');
const data = JSON.parse(await readFile(resolve(root, 'data/snapshot.json'), 'utf8'));
// Validate and render everything before the first write.
const files = renderAll(data), changed = [];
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
} else console.log(`${data.accounts.length} accounts; ${files.size} Markdown files; ${changed.length} changed.`);
