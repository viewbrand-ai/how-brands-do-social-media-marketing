// Deterministic rendering. This module never reads the network, disk or clock.
// escapeText is adapted from Yihui's MIT-licensed renderer; see NOTICE.
export function escapeText(value) {
  return String(value).replace(/\s+/gu, ' ')
    .replace(/[\p{Cc}\u202A-\u202E\u2066-\u2069]/gu, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/[\\`*_[\]|~$]/g, c => `\\${c}`).trim();
}

const SITE = 'https://viewsocial.net';
const keyPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const copy = {
  en: {
    title: 'How Brands Do Social Media Marketing',
    tagline: 'Real social media marketing examples, content strategies, and original posts.',
    intro: 'Explore how brands do social media marketing through recurring series, product education, creator collaborations, and research-led posts. Browse brands by industry and platform, compare original examples, and open full account reports.',
    featured: 'Start with a pattern', browse: 'Browse by field', all: 'Explore the accounts',
    examples: 'Original examples', report: 'Full report', back: 'Back to all accounts',
    headers: ['Account', 'Platform', 'Field', 'What to learn', 'Explore'],
    published: 'Posted', observed: 'Examples reviewed',
    deeper: 'Explore an account in depth',
    deeperText: 'Open a full report to explore the account’s posts, content themes, and performance charts.',
    suggest: 'Suggest an account',
    suggestText: 'Open an issue with the account URL and a specific content pattern worth studying. Original post examples are welcome.',
    maintain: 'Update this collection',
    maintainText: 'Edit the bilingual findings and source examples in `data/snapshot.json`, then regenerate the Markdown. Node.js 20 or later; no dependencies required.',
    refreshText: '`npm run refresh` optionally rechecks saved account facts against the public directory. Edit findings and examples in the snapshot. Network commands use system curl when HTTP(S)_PROXY is configured.',
    footer: 'Curated by [ViewBrand](https://github.com/viewbrand-ai).',
  },
  'zh-CN': {
    title: 'How Brands Do Social Media Marketing',
    tagline: '品牌如何做社媒营销：真实案例、内容策略与原帖。',
    intro: '研究品牌如何做社媒营销：固定栏目、产品教程、创作者合作与研究型内容。按领域和平台浏览真实账号，对照原帖例子，深入查看完整账号报告。',
    featured: '先看几种做法', browse: '按领域浏览', all: '浏览账号',
    examples: '原帖例子', report: '完整报告', back: '返回全部账号',
    headers: ['账号', '平台', '领域', '可以学什么', '进一步查看'],
    published: '发布于', observed: '例子核对日期',
    deeper: '深入研究一个账号',
    deeperText: '打开完整报告，浏览账号帖子、内容主题与表现图表。',
    suggest: '推荐账号',
    suggestText: '欢迎通过 Issue 提供账号链接，以及一个值得研究的具体内容做法；附上原帖例子更好。',
    maintain: '更新资料库',
    maintainText: '在 `data/snapshot.json` 中编辑中英文发现与原帖例子，再生成 Markdown。需要 Node.js 20 或以上，无需安装依赖。',
    refreshText: '`npm run refresh` 可选：通过公开目录核对已保存的账号事实。发现与原帖例子在快照中编辑。配置 HTTP(S)_PROXY 时，联网命令使用系统 curl。',
    footer: '由 [ViewBrand](https://github.com/viewbrand-ai) 整理。',
  },
};

export function reportUrl(account, lang = 'en') {
  const prefix = lang === 'en' ? '/en' : '';
  return `${SITE}${prefix}/reports/${encodeURIComponent(account.platform)}/${encodeURIComponent(account.platformAccountId)}/report`;
}
const home = lang => lang === 'en' ? 'README.md' : 'README.zh-CN.md';
const categoryFile = (key, lang) => `${key}${lang === 'en' ? '' : '.zh-CN'}.md`;
const link = (label, url) => `[${escapeText(label)}](${url})`;

function requireText(value, path) {
  if (typeof value !== 'string' || !value.trim()) throw Error(`${path}: expected nonempty text`);
}
function labels(value, path) {
  for (const lang of Object.keys(copy)) requireText(value?.[lang], `${path}.${lang}`);
}
function sourceUrl(raw, account) {
  let u;
  try { u = new URL(raw); } catch { throw Error('Invalid source URL'); }
  const host = account.platform === 'x' ? 'x.com' : 'www.instagram.com';
  const path = account.platform === 'x'
    ? /^\/[A-Za-z0-9_]+\/status\/\d+$/
    : /^\/(p|reel)\/[A-Za-z0-9_-]+\/$/;
  if (u.protocol !== 'https:' || u.host !== host || u.username || u.password || u.search || u.hash || !path.test(u.pathname)) throw Error('Invalid source URL');
}
export function validate(data) {
  if (data?.version !== 1) throw Error('Unsupported snapshot version');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.reviewedOn)) throw Error('Invalid review date');
  if (!Array.isArray(data.accounts) || data.accounts.length === 0) throw Error('Empty account export');
  if (!Array.isArray(data.categories) || !data.categories.length) throw Error('Missing categories');
  const categories = new Set();
  for (const c of data.categories) {
    if (!keyPattern.test(c.key) || categories.has(c.key)) throw Error('Invalid or duplicate category');
    labels(c.name, 'category.name'); labels(c.description, 'category.description'); categories.add(c.key);
  }
  const identities = new Set(), keys = new Set();
  for (const a of data.accounts) {
    if (!keyPattern.test(a.key) || keys.has(a.key)) throw Error('Invalid or duplicate account key');
    keys.add(a.key);
    if (!['x', 'instagram'].includes(a.platform)) throw Error('Unsupported platform');
    if (!/^\d+$/.test(a.platformAccountId)) throw Error('Expected native numeric platform ID');
    const id = `${a.platform}:${a.platformAccountId}`;
    if (identities.has(id)) throw Error('Duplicate account identity');
    identities.add(id);
    requireText(a.name, 'account.name');
    if (!/^[A-Za-z0-9_.]+$/.test(a.username)) throw Error('Invalid account username');
    if (!categories.has(a.category)) throw Error('Unknown category');
    labels(a.finding, 'finding'); labels(a.takeaway, 'takeaway');
    if (!Array.isArray(a.sources) || a.sources.length < 2) throw Error('Two original examples required');
    const urls = new Set();
    for (const s of a.sources) {
      sourceUrl(s.url, a);
      if (urls.has(s.url)) throw Error('Duplicate source');
      urls.add(s.url);
      labels(s.label, 'source.label'); requireText(s.excerpt, 'source.excerpt');
      if (!Number.isFinite(Date.parse(s.publishedAt))) throw Error('Missing source publication date');
    }
  }
  if (data.categories.some(c => !data.accounts.some(a => a.category === c.key))) throw Error('Empty category');
  return data;
}

function languageSwitch(lang, en, zh) {
  return lang === 'en' ? `**English** · [简体中文](${zh})` : `[English](${en}) · **简体中文**`;
}
function evidence(a, lang) {
  return a.sources.map((s, i) => link(String(i + 1), s.url)).join(' · ');
}
function table(data, accounts, lang, prefix = '') {
  const t = copy[lang];
  const head = `| ${t.headers.join(' | ')} |\n| --- | --- | --- | --- | --- |`;
  return [head, ...accounts.map(a => {
    const c = data.categories.find(c => c.key === a.category);
    const profile = a.platform === 'x' ? `https://x.com/${a.username}` : `https://www.instagram.com/${a.username}/`;
    return `| ${link(a.name, profile)} | ${a.platform === 'x' ? 'X' : 'Instagram'} | ${link(c.name[lang], `${prefix}${categoryFile(c.key, lang)}`)} | ${escapeText(a.finding[lang])} | ${link(t.report, reportUrl(a, lang))} · ${t.examples} ${evidence(a, lang)} |`;
  })].join('\n');
}
function detail(a, lang) {
  const t = copy[lang];
  return [`### ${escapeText(a.name)}`, a.finding[lang], a.takeaway[lang],
    ...a.sources.map(s => `- ${link(s.label[lang], s.url)} · ${t.published} ${s.publishedAt.slice(0, 10)}`),
    link(t.report, reportUrl(a, lang))].join('\n\n');
}
export function renderAll(input) {
  const data = validate(input), files = new Map();
  for (const lang of Object.keys(copy)) {
    const t = copy[lang];
    const featured = data.accounts.filter(a => a.featured);
    const featuredText = featured.map(a => `- **${escapeText(a.name)}** — ${escapeText(a.finding[lang])} ${link(t.report, reportUrl(a, lang))}`).join('\n');
    const browse = data.categories.map(c => `- ${link(c.name[lang], `categories/${categoryFile(c.key, lang)}`)} (${data.accounts.filter(a => a.category === c.key).length}) — ${escapeText(c.description[lang])}`).join('\n');
    const commands = '```sh\nnpm run generate\nnpm run check\nnpm test\nnpm run verify:links\n```';
    files.set(home(lang), [
      `# ${t.title}`, `**${t.tagline}**`, languageSwitch(lang, 'README.md', 'README.zh-CN.md'),
      t.intro, `${t.observed}: ${data.reviewedOn}`,
      `## ${t.featured}`, featuredText,
      `## ${t.browse}`, browse,
      `## ${t.all}`, table(data, data.accounts, lang, 'categories/'),
      `## ${t.deeper}`, `${t.deeperText} ${link('ViewSocial →', SITE + (lang === 'en' ? '/en' : '/') + '?utm_source=github&utm_medium=readme&utm_campaign=how-brands-do-social-media-marketing')}`,
      `## ${t.suggest}`, t.suggestText,
      `## ${t.maintain}`, t.maintainText, commands, t.refreshText,
      t.footer,
    ].join('\n\n') + '\n');
    for (const c of data.categories) {
      const accounts = data.accounts.filter(a => a.category === c.key);
      files.set(`categories/${categoryFile(c.key, lang)}`, [
        `# ${c.name[lang]}`, c.description[lang],
        languageSwitch(lang, categoryFile(c.key, 'en'), categoryFile(c.key, 'zh-CN')),
        link(t.back, `../${home(lang)}`), `${t.observed}: ${data.reviewedOn}`,
        table(data, accounts, lang), ...accounts.map(a => detail(a, lang)), t.footer,
      ].join('\n\n') + '\n');
    }
  }
  return files;
}
