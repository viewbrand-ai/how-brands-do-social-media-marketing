// Structural checks for unattended updates; no network access or AI generation.
import {readFile,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {renderCollection,browseAccounts} from './catalog.mjs';
import {localizeReadmes,localizationDiagnostics,languages} from './localize.mjs';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const read=p=>readFile(path.resolve(root,p),'utf8');
const catalog=JSON.parse(await read('library/tooling/data/catalog.json'));
const snapshot=JSON.parse(await read('library/tooling/data/snapshot.json'));
const base=renderCollection(snapshot,catalog),files=new Map([...base,...localizeReadmes(base)]);
const selected=browseAccounts(snapshot.accounts,catalog.accounts);
if(selected.length!==30||new Set(selected.map(a=>a.platform+':'+a.platformAccountId)).size!==30)throw Error('Featured selection differs from 30 unique brands');
const live=new Set(catalog.accounts.map(a=>a.platform+':'+a.platformAccountId));
for(const a of selected)if(!live.has(a.platform+':'+a.platformAccountId))throw Error('Featured public report missing: '+a.name);
let count=0;
for(const [file,body] of files){
 if(await read(file)!==body)throw Error('Generated page differs: '+file);
 for(const [,href] of body.matchAll(/\]\(([^)]+)\)/g)){
  if(/^(https?:|#)/.test(href))continue;
  const target=path.resolve(root,path.dirname(file),href.split('#')[0]);
  if(!target.startsWith(root))throw Error('Link escapes repository: '+file);
  await access(target);count++;
 }
}
const rows=s=>s.split('\n').filter(l=>l.startsWith('| ')).map(l=>l.slice(2,-2).split(' | '));
const source=rows(base.get('README.md'));
for(const l of languages.filter(l=>!['en','zh-CN'].includes(l.locale))){
 const body=files.get(l.file);
 if(!body||/\{[^}]+\}/.test(body))throw Error('Missing language page or unresolved placeholder: '+l.locale);
 const target=rows(body);
 if(source.length!==target.length)throw Error('Translated row count differs: '+l.locale);
 for(let i=0;i<source.length;i++){
  if(source[i].length!==target[i].length)throw Error('Translated column count differs: '+l.locale);
  if(['Brand','Account','---'].includes(source[i][0]))continue;
  for(const col of [0,2,3])if(source[i][col]!==target[i][col])throw Error('Translated brand or metric differs: '+l.locale);
 }
}
console.log(`${files.size} pages; ${count} local links; 30 featured brands and 10 languages validated.`);
if(localizationDiagnostics.length)console.warn(`${localizationDiagnostics.length} dynamic content translations need editorial review; English content retained.`);
