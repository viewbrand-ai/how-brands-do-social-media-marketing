import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {renderCollection,validateCatalog,browseAccounts} from '../scripts/catalog.mjs';
const data=JSON.parse(await readFile(new URL('../data/snapshot.json',import.meta.url),'utf8'));
test('full catalog retains every public identity in each language and preserves unknown metrics',()=>{
 const catalog={version:1,observedAt:'2026-12-01T00:00:00Z',accounts:[{key:'tiktok-1',name:'Test',platform:'tiktok',platformAccountId:'1',followers:null,averageLikes:null,strategy:{}}]};
 const files=renderCollection(data,catalog);
 for(const suffix of ['', '.zh-CN']){
  const page=files.get('library/industries/platforms/tiktok'+suffix+'.md');
  assert.ok(page.includes('/reports/tiktok/1/report'));assert.ok(page.includes('| — | — | — |'));
 }
 const bad=structuredClone(catalog);bad.accounts.push({...bad.accounts[0]});assert.throws(()=>validateCatalog(bad),/duplicate/);
});

test('the first table contains 30 distinct brands and metrics and merged report links',async()=>{
 const catalog=JSON.parse(await readFile(new URL('../data/catalog.json',import.meta.url),'utf8'));
 const rows=browseAccounts(data.accounts,catalog.accounts);
 assert.equal(rows.length,30);assert.equal(rows[0].name,'Duolingo');
 assert.equal(new Set(rows.map(a=>a.platform+':'+a.platformAccountId)).size,30);
 const changed=structuredClone(catalog);changed.accounts.reverse();for(const a of changed.accounts)a.followers=1;
 assert.deepEqual(browseAccounts(data.accounts,changed.accounts).map(a=>a.key),rows.map(a=>a.key));
 const files=renderCollection(data,catalog);
 for(const suffix of ['', '.zh-CN']){
  const page=files.get('README'+suffix+'.md');
  const first=page.split('| --- | --- | ---: | ---: | --- |')[1].split('\n\n')[0];
  assert.equal(first.split('\n').filter(l=>l.startsWith('| ')).length,30);
 }
});

test('editorial groups cover featured brands once by industry and link to generated pages',async()=>{
 const catalog=JSON.parse(await readFile(new URL('../data/catalog.json',import.meta.url),'utf8'));
 const editorial=JSON.parse(await readFile(new URL('../data/editorial.json',import.meta.url),'utf8'));
 const featured=browseAccounts(data.accounts,catalog.accounts);
 const members=editorial.sectors.flatMap(g=>g.members);
 assert.equal(members.length,featured.length);
 assert.equal(new Set(members).size,featured.length);
 for(const a of featured)assert.ok(members.includes(a.platform+':'+a.platformAccountId));
 for(const group of editorial.playbooks){
  assert.ok(group.members.length>0);
  for(const id of group.members)assert.ok(members.includes(id));
 }
 const files=renderCollection(data,catalog);
 for(const suffix of ['', '.zh-CN']){
  const home=files.get('README'+suffix+'.md');
  for(const [groups,folder] of [[editorial.sectors,'selected'],[editorial.playbooks,'playbooks']]){
   for(const g of groups){
    const target=`library/industries/${folder}/${g.key}${suffix}.md`;
    assert.ok(home.includes(']('+target+')'));
    const page=files.get(target);assert.ok(page?.includes('/report)'));
    assert.ok(page.includes('](../../../README'+suffix+'.md)'));
   }
  }
 }
});
