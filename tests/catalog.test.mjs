import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {renderCollection,validateCatalog} from '../scripts/catalog.mjs';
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
