import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {renderCollection,validateCatalog,browseAccounts} from '../scripts/catalog.mjs';
const data=JSON.parse(await readFile(new URL('../data/snapshot.json',import.meta.url),'utf8'));
test('full catalog retains every public identity in each language and preserves unknown metrics',()=>{
 const catalog={version:1,observedAt:'2026-12-01T00:00:00Z',accounts:[{key:'tiktok-1',name:'Test',platform:'tiktok',platformAccountId:'1',followers:null,averageLikes:null,strategy:{}}]};
 const files=renderCollection(data,catalog);
 for(const suffix of ['', '.zh-CN']){
  const page=files.get('platforms/tiktok'+suffix+'.md');
  assert.ok(page.includes('/reports/tiktok/1/report'));assert.ok(page.includes('| — | — | — |'));
 }
 const bad=structuredClone(catalog);bad.accounts.push({...bad.accounts[0]});assert.throws(()=>validateCatalog(bad),/duplicate/);
});

test('the first table expands to 100 distinct accounts while retaining reviewed cases',async()=>{
 const catalog=JSON.parse(await readFile(new URL('../data/catalog.json',import.meta.url),'utf8'));
 const rows=browseAccounts(data.accounts,catalog.accounts);
 assert.equal(rows.length,100);
 assert.equal(new Set(rows.map(a=>a.platform+':'+a.platformAccountId)).size,100);
 assert.deepEqual(rows.slice(0,data.accounts.length),data.accounts);
 const files=renderCollection(data,catalog);
 for(const lang of ['', '.zh-CN']){
  const page=files.get('README'+lang+'.md');
  assert.ok(!page.includes('## What do you want to investigate?'));
  assert.ok(!page.includes('## 你想研究什么？'));
  const tables=page.split('| --- | --- | ---: | ---: | --- | --- |');
  assert.equal(tables[1].split('\n\n')[0].split('\n').filter(l=>l.startsWith('| ')).length,100);
 }
});
