import {readFile, access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve, dirname, sep} from 'node:path';
import {renderAll, reportUrl, validate} from './render.mjs';
import {publicRead} from './http.mjs';
import {renderCollection} from './catalog.mjs';
import {localizeReadmes} from './localize.mjs';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const data = validate(JSON.parse(await readFile(resolve(root, 'library/tooling/data/snapshot.json'), 'utf8')));
let local = 0;
const catalog = JSON.parse(await readFile(resolve(root, 'library/tooling/data/catalog.json'), 'utf8'));
const baseFiles=renderCollection(data,catalog);
for (const [path, content] of new Map([...baseFiles,...localizeReadmes(baseFiles)])) {
  for (const match of content.matchAll(/\]\(([^)]+)\)/g)) {
    const href = match[1];
    if (href.startsWith('https://')) continue;
    const target = resolve(root, dirname(path), href);
    if (!target.startsWith(root.endsWith(sep) ? root : root + sep)) throw Error('Link escapes repository');
    await access(target); local++;
  }
}
const results = [];
// Small concurrency so checks do not contend with ongoing collection.
let next = 0;
async function worker() {
  while (next < data.accounts.length) {
    const a = data.accounts[next++];
    for (const lang of ['en', 'zh-CN']) {
      const api = `https://viewsocial.net/v2/public/reports/${a.platform}/${a.platformAccountId}/summary?locale=${lang}`;
      const response = await publicRead(api);
      if (!response.ok) throw Error(`${a.key} ${lang}: summary HTTP ${response.status}`);
      const summary = await response.json();
      if (summary.identity?.platform !== a.platform || summary.identity?.accountId !== a.platformAccountId) throw Error(`${a.key}: report identity mismatch`);
      const route = await publicRead(reportUrl(a, lang), 'HEAD');
      if (!route.ok) throw Error(`${a.key} ${lang}: report route HTTP ${route.status}`);
      results.push({account: a.key, language: lang, url: reportUrl(a, lang), status: route.status});
    }
  }
}
await Promise.all([worker(), worker(), worker()]);
if (process.argv.includes('--receipt')) {
  const {mkdir} = await import('node:fs/promises');
  await mkdir(resolve(root, 'evidence'), {recursive: true});
  await writeReceipt();
}
async function writeReceipt() {
  const {writeFile} = await import('node:fs/promises');
  await writeFile(resolve(root, 'evidence/link-check.json'), JSON.stringify({checkedAt: new Date().toISOString(), localLinks: local, reports: results}, null, 2) + '\n');
}
console.log(`${local} local links resolve; ${results.length} bilingual report routes and summary identities verified. Original source URLs validated structurally, not browser-verified.`);
