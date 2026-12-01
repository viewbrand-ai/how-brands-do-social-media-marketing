import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {localizeReadmes,localizationDiagnostics,languages,languageNavigation} from '../scripts/localize.mjs';
const source=await readFile(new URL('../../../README.md',import.meta.url),'utf8');
const files=()=>new Map([['README.md',source]]);
const tableRows=text=>text.split('\n').filter(line=>line.startsWith('| ')).map(line=>line.slice(2,-2).split(' | '));
const prefix={es:'es','pt-BR':'pt-br',fr:'fr',de:'de',ja:'ja',ru:'ru',hi:'hi',id:'id'};

test('all eight added languages cover current source without placeholders or fallback',()=>{
 const localized=localizeReadmes(files());
 assert.equal(localized.size,8);assert.deepEqual(localizationDiagnostics,[]);
 for(const [file,text] of localized){
  const locale=file.match(/README\.(.+)\.md$/)[1];
  assert.ok(text.startsWith('# '));assert.ok(!text.includes('# How Brands'));
  assert.doesNotMatch(text,/\{[^{}]+\}/);
  for(const l of languages)assert.ok(text.includes(l.label));
  const reportLinks=[...text.matchAll(/https:\/\/viewsocial\.net\/([^/]+)\/reports\/(instagram|x|tiktok)\/([\d]+)\/report/g)];
  assert.ok(reportLinks.length>=30);
  for(const link of reportLinks)assert.equal(link[1],prefix[locale]);
  assert.ok(text.includes('utm_source=github&utm_medium=readme'));
 }
});

test('translations retain table shape, account order, metrics, and native report IDs',()=>{
 const original=tableRows(source),ids=[...source.matchAll(/\/reports\/(instagram|x|tiktok)\/(\d+)\/report/g)].map(m=>m[1]+':'+m[2]);
 for(const text of localizeReadmes(files()).values()){
  const rows=tableRows(text);assert.equal(rows.length,original.length);
  rows.forEach((cells,i)=>{
   assert.equal(cells.length,original[i].length);
   if(['Brand','Account'].includes(original[i][0]))return;
   for(const column of [0,2,3])assert.equal(cells[column],original[i][column]);
  });
  assert.deepEqual([...text.matchAll(/\/reports\/(instagram|x|tiktok)\/(\d+)\/report/g)].map(m=>m[1]+':'+m[2]),ids);
 }
});

test('dates and account counts update without modifying translations',()=>{
 const changed=source.replace('758 social accounts across 6 platforms, updated 2026-12-01.','999 social accounts across 7 platforms, updated 2027-01-02.');
 for(const text of localizeReadmes(new Map([['README.md',changed]])).values()){
  assert.ok(text.includes('999'));assert.ok(text.includes('2027-01-02'));assert.ok(!text.includes('2026-12-01'));
 }
});

test('unknown fixed copy fails explicitly and new saved strategies produce diagnostics',()=>{
 assert.throws(()=>localizeReadmes(new Map([['README.md',source.replace('# How Brands Succeed at Social Media Marketing','# Unreviewed heading')]])),/Missing es translation: Unreviewed heading/);
 const sample='| New Brand | Education | 10K | 100 | A newly saved strategy needing translation. | [View report](https://viewsocial.net/en/reports/instagram/123/report) |';
 const localized=localizeReadmes(new Map([['README.md',source+'\n'+sample+'\n']]));
 assert.equal(localizationDiagnostics.length,8);
 for(const text of localized.values())assert.ok(text.includes('A newly saved strategy needing translation.'));
});

test('language navigation respects root and nested file locations',()=>{
 assert.ok(languageNavigation('README.md','en').includes('(library/languages/README.ja.md)'));
 assert.ok(languageNavigation('library/languages/README.ja.md','ja').includes('(../../README.md)'));
 assert.ok(languageNavigation('library/languages/README.ja.md','ja').includes('**日本語**'));
});
