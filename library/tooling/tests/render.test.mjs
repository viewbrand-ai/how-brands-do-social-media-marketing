import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {escapeText, renderAll, validate, reportUrl} from '../scripts/render.mjs';
const data = JSON.parse(await readFile(new URL('../data/snapshot.json', import.meta.url), 'utf8'));

test('cell text cannot inject a table row, HTML or link', () => {
  const text = escapeText('A | B\n<script> [click](bad)');
  assert.ok(!text.includes('\n')); assert.ok(!text.includes('<script>'));
  assert.ok(text.includes('\\|')); assert.ok(text.includes('\\[click'));
});
test('native IDs, unique identities and original evidence are required before writing', () => {
  let bad = structuredClone(data); bad.accounts[0].platformAccountId = '6a9bcb48-82ce-4b5b-8458-ec9183b9b0dc';
  assert.throws(() => validate(bad), /native/);
  bad = structuredClone(data); bad.accounts.push({...bad.accounts[0], key: 'duplicate'});
  assert.throws(() => validate(bad), /identity/);
  bad = structuredClone(data); bad.accounts[0].sources[0].url = 'https://www.instagram.com.evil.test/p/test/';
  assert.throws(() => validate(bad), /source URL/);
  bad = structuredClone(data); bad.accounts[0].sources = [];
  assert.throws(() => validate(bad), /examples required/);
});
test('all selected accounts appear in both languages and their category', () => {
  const files = renderAll(data);
  assert.equal(files.size, 2 + data.categories.length * 2);
  for (const a of data.accounts) {
    for (const lang of ['en', 'zh-CN']) {
      const suffix = lang === 'en' ? '' : '.zh-CN';
      for (const file of [`README${suffix}.md`, `categories/${a.category}${suffix}.md`]) {
        assert.ok(files.get(file).includes(reportUrl(a, lang)), `${a.key} missing in ${file}`);
        assert.ok(files.get(file).includes(a.sources[0].url));
      }
    }
  }
});
test('generation is byte-identical for an unchanged snapshot', () => {
  assert.deepEqual([...renderAll(data)], [...renderAll(structuredClone(data))]);
});
