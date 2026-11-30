// Explicit, read-only network refresh. Never generates AI or sends credentials.
import {readFile, writeFile} from 'node:fs/promises';
import {validate} from './render.mjs';
import {publicRead} from './http.mjs';
const file = new URL('../data/snapshot.json', import.meta.url);
const data = validate(JSON.parse(await readFile(file, 'utf8')));
let rows = [], offset = 0, total;
do {
  const response = await publicRead(`https://viewsocial.net/v2/public/accounts?limit=100&offset=${offset}`);
  if (!response.ok) throw Error(`Public directory HTTP ${response.status}`);
  const page = await response.json();
  if (!Array.isArray(page.items) || !Number.isInteger(page.total_count) || !Number.isInteger(page.offset) || page.offset !== offset) throw Error('Invalid directory response');
  total ??= page.total_count;
  if (total !== page.total_count) throw Error('Directory changed while paging; retry refresh');
  if (!page.items.length && offset < total) throw Error('Incomplete directory; snapshot unchanged');
  rows.push(...page.items); offset += page.items.length;
  if (offset > 100000) throw Error('Unexpected directory size');
} while (offset < total);
const index = new Map(rows.map(a => [`${a.platform}:${a.platform_account_id}`, a]));
if (index.size !== total) throw Error('Duplicate or incomplete directory; snapshot unchanged');
let changed = 0;
for (const a of data.accounts) {
  const current = index.get(`${a.platform}:${a.platformAccountId}`);
  if (!current) throw Error(`${a.key}: no longer public; review before removing`);
  if (current.username !== a.username) throw Error(`${a.key}: username changed; review profile and source links`);
  const facts = {postCount: current.post_count ?? null, followersCount: current.followers_count ?? null};
  if (JSON.stringify(facts) !== JSON.stringify(a.savedFacts)) { a.savedFacts = facts; changed++; }
}
validate(data);
if (changed) {
  data.factsCheckedOn = new Date().toISOString().slice(0, 10);
  await writeFile(file, JSON.stringify(data, null, 2) + '\n');
}
console.log(`${rows.length} public directory rows checked; ${changed} selected accounts changed. Editorial review date preserved. Run npm run generate after editing findings.`);
