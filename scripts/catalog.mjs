import {readFileSync} from 'node:fs';
const industries=JSON.parse(readFileSync(new URL('../data/industries.json',import.meta.url),'utf8'));
const industryOf=a=>industries.find(i=>(a.industries??[]).includes(i.id))??industries.at(-1);
import {escapeText as esc,reportUrl,renderAll} from './render.mjs';
const names={instagram:'Instagram',x:'X',youtube:'YouTube',facebook:'Facebook',tiktok:'TikTok',xiaohongshu:'小红书',bilibili:'Bilibili',douyin:'抖音'};
const q={
 'instagram-gopro':['How do daily picks, Friday collections, and awards keep customer work coming?','每天发用户拍的照片：GoPro 怎样用署名、奖励和栏目组织内容来源？'],
 'instagram-duolingo':['How does a language-learning brand turn lesson reminders into pop-culture jokes?','一个学语言的品牌，为什么满屏都是游戏、明星和梗？'],
 'x-figma':['How does Config become a sequence of launches, demos, and community showcases?','发布会结束后还能发什么？看 Figma 怎样串起功能演示、教程和社区作品。'],
 'x-buffer':['How does one research study become multiple useful feed posts?','一份研究怎样拆成信息流里就能读懂的多条内容？'],
 'instagram-canva':['How do templates become a participation challenge and a creator workflow?','模板怎样被包装成参与挑战和创作者工作流？'],
 'instagram-adobeexpress':['How does a tutorial connect a seasonal campaign to specific design steps?','一场季节营销活动，怎样拆成具体的设计操作？'],
 'instagram-grammarly':['How do email sign-offs and writing habits become audience conversation starters?','邮件落款和写作习惯，怎样成为让人愿意接话的话题？'],
 'x-notionhq':['How are new features explained through mobile work and familiar tools?','新功能怎样通过移动办公和熟悉工具解释清楚？'],
 'x-framer':['How are creator examples paired with product tips readers can try?','创作者作品与可直接尝试的产品技巧怎样搭配？'],
 'instagram-latermedia':['How are creator partnerships turned into weekly editorial roundups?','创作者商业合作怎样变成值得追的周度行业合集？'],
 'x-hootsuite':['How do customer conversations and blank calendars become educational topics?','客户对话和空白日历，怎样变成社媒团队的教程选题？'],
 'x-sproutsocial':['How do sports and music events become demonstrations of social listening?','体育和音乐事件怎样成为社媒聆听能力的展示？'],
 'x-semrush':['How are search research findings connected to practical writing workflows?','搜索研究结果怎样接到实用的内容写作步骤？'],
 'x-ahrefs':['How do release notes turn into a list of customer questions answered?','功能更新怎样写成客户真正要回答的问题？'],
 'instagram-lego':['How are F1 drivers and race weekends turned into a connected product story?','F1 车手和比赛周末，怎样串成产品内容故事？'],
 'instagram-redbull':['How do athlete moments carry the story with only a short caption?','运动员的一个瞬间，怎样配上短文案就构成故事？'],
 'instagram-airbnb':['How do a bookable stay and a local guide help readers imagine the trip?','一套房源与一份本地指南，怎样一起让人想象旅行？'],
 'instagram-patagonia':['How do athlete use and design decisions explain why gear details matter?','运动员使用场景和设计决策，怎样解释装备细节的价值？'],
 'x-github':['How are technical releases introduced as a decision or next action?','技术发布怎样变成读者要做的判断与下一步？'],
 'x-anthropicai':['How does a research premise give readers a reason to open an engineering article?','怎样用一个研究问题让读者想打开工程长文？'],
 'x-replit':['How do customer stories and weekly roundups serve different reading needs?','客户故事和每周更新合集分别满足什么阅读需求？'],
 'x-linear':['How does a feature announcement become a story about a document’s lifecycle?','一条功能公告怎样改写成文档从私密到分享的过程？']};
const number=(v,zh=false)=>v==null?'—':zh?(v>=1e8?(v/1e8).toFixed(1)+'亿':v>=1e4?(v/1e4).toFixed(1)+'万':Math.round(v).toLocaleString('en')):new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(v);
const mdlink=(s,u)=>`[${esc(s)}](${u})`;
export function validateCatalog(c){
 if(c?.version!==1||!Array.isArray(c.accounts)||!c.accounts.length)throw Error('Empty catalog');
 const seen=new Set();
 for(const a of c.accounts){
  if(!/^[a-z][a-z0-9]*$/.test(a.platform)||!a.platformAccountId||seen.has(a.key))throw Error('Invalid or duplicate catalog identity');seen.add(a.key);
  for(const k of ['followers','averageLikes'])if(a[k]!==null&&(!Number.isFinite(a[k])||a[k]<0))throw Error('Invalid metric');
 }
 return c;
}
export function browseAccounts(cases,catalog,limit=100){
 const result=[...cases].slice(0,limit),seen=new Set(result.map(a=>a.platform+':'+a.platformAccountId));
 const groups=industries.filter(i=>i.key!=='unclassified').map(i=>catalog.filter(a=>industryOf(a).id===i.id&&a.strategy?.en&&a.strategy?.['zh-CN']).sort((a,b)=>(b.followers??-1)-(a.followers??-1)));
 while(result.length<limit){
  let added=false;
  for(const group of groups){
   let a;
   while(group.length){const next=group.shift();if(!seen.has(next.platform+':'+next.platformAccountId)){a=next;break;}}
   if(a){result.push(a);seen.add(a.platform+':'+a.platformAccountId);added=true;}
   if(result.length===limit)break;
  }
  if(!added)break;
 }
 return result;
}
export function renderCollection(data,catalog){
 const c=validateCatalog(catalog),files=renderAll(data),plats=[...new Set(c.accounts.map(a=>a.platform))].sort();
 const lookup=new Map(c.accounts.map(a=>[a.platform+':'+a.platformAccountId,a]));
 const sorted=[...c.accounts].sort((a,b)=>(b.followers??-1)-(a.followers??-1)||a.key.localeCompare(b.key));
 for(const lang of ['en','zh-CN']){
  const zh=lang==='zh-CN',suffix=zh?'.zh-CN':'',home=`README${suffix}.md`,report=zh?'完整报告':'Full report';
  const table=(rows,research=false)=>{
   const heads=zh?['账号','平台','粉丝','已收录帖均赞',research?'为什么看它？':'内容打法','深入查看']:['Account','Platform','Followers','Avg. likes / saved post',research?'Why explore this brand?':'Content approach','Explore'];
   return [`| ${heads.join(' | ')} |`,'| --- | --- | ---: | ---: | --- | --- |',...rows.map(a=>{
    const fact=lookup.get(a.platform+':'+a.platformAccountId)??a;
    const text=research?(q[a.key]?.[zh?1:0]??a.finding?.[lang]??fact.strategy?.[lang]):fact.strategy?.[lang];
    const description=text?esc(text):'—';
    return `| ${esc(a.name)} | ${names[a.platform]??esc(a.platform)} | ${number(fact.followers,zh)} | ${number(fact.averageLikes,zh)} | ${description} | ${mdlink(report,reportUrl(a,lang))} |`;
   })].join('\n');
  };
  const intro=zh?`${c.accounts.length.toLocaleString('en')} 个公开社媒账号，${plats.length} 个平台。查看品牌的粉丝规模、已收录帖表现与内容策略，找到值得继续拆解的同行和做法。`:`${c.accounts.length.toLocaleString('en')} public social accounts across ${plats.length} platforms. Compare audience size, saved-post performance, and content strategies to find brands and approaches worth studying.`;
  const industryGroups=industries.map(i=>({...i,rows:sorted.filter(a=>industryOf(a).id===i.id)})).filter(i=>i.rows.length).sort((a,b)=>a.key==='unclassified'?1:b.key==='unclassified'?-1:b.rows.length-a.rows.length);
  const industryLinks=industryGroups.map(i=>`${mdlink(i[lang],`industries/${i.key}${suffix}.md`)} (${i.rows.length})`).join(' · ');
  const platformLinks=plats.map(p=>mdlink(`${names[p]??p} (${c.accounts.filter(a=>a.platform===p).length})`,`platforms/${p}${suffix}.md`)).join(' · ');
  const fields=data.categories.map(cat=>mdlink(cat.name[lang],`categories/${cat.key}${suffix}.md`)).join(' · ');
  for(const cat of data.categories){
   const path=`categories/${cat.key}${suffix}.md`;
   const current=files.get(path);
   files.set(path,current.replace(/\| [^\n]+\n\| ---[^\n]*\n(?:\|[^\n]*\n)+/,table(data.accounts.filter(a=>a.category===cat.key),true)+'\n'));
  }
  const method=zh?'均赞按各账号已收录且有点赞数据的帖子计算，采集时期与帖子数量因账号而异。粉丝规模排序用于浏览；不同平台的表现请分别查看。报告策略摘要来自已保存分析，缺少摘要时显示 —。':'Average likes use saved posts with known like counts. Collection periods and post counts differ by account. Audience-size ordering is a browsing aid; compare performance within each platform. Strategy summaries come from saved analyses; missing summaries appear as —.';
  files.set(home,[
   '# How Brands Do Social Media Marketing',
   zh?'**同行在发什么，哪些做法值得你学？**':'**What are brands posting—and what can you learn from them?**',
   zh?'[English](README.md) · **简体中文**':'**English** · [简体中文](README.zh-CN.md)',intro,
   `${zh?'目录数据日期':'Directory checked'}：${c.observedAt.slice(0,10)} · ${zh?'逐帖核对的案例':'Source-reviewed case studies'}：${data.reviewedOn}`,
   `## ${zh?'按行业找同行':'Find brands in your industry'}`,industryLinks,
   `## ${zh?'100 个账号的内容打法':'Content approaches from 100 accounts'}`,table(browseAccounts(data.accounts,c.accounts),true),
   `## ${zh?'按粉丝规模浏览 30 个账号':'30 accounts to explore by audience size'}`,table(sorted.slice(0,30)),
   `## ${zh?'粉丝不到 10 万，也值得研究的账号':'Accounts under 100K followers to investigate'}`,
   ...['instagram','x','tiktok'].filter(p=>plats.includes(p)).flatMap(p=>{const rows=sorted.filter(a=>a.platform===p&&a.followers!==null&&a.followers<100000&&a.postCount>=30&&a.averageLikes!==null).sort((a,b)=>b.averageLikes-a.averageLikes).slice(0,5);return rows.length?[`### ${names[p]}`,table(rows)]:[];}),
   `## ${zh?'逐帖拆解的案例':'Source-reviewed case studies'}`,fields,
   '<details>\n<summary>'+(zh?'按平台浏览':'Browse by platform')+'</summary>\n\n'+platformLinks+'\n\n</details>',
   `## ${zh?'如何读这些数字':'Reading the numbers'}`,method,
   `## ${zh?'从目录到完整报告':'From the directory to the full report'}`,zh?'每个账号都链接到完整报告，可继续查看帖子、主题分布与表现图表。案例分类页另附原帖、发布日期与具体拆解。':'Every account links to its full report with posts, themes, and performance charts. Case-study pages also include original posts, publication dates, and specific observations.',
   `## ${zh?'推荐账号':'Suggest an account'}`,zh?'通过 Issue 提供账号链接与值得研究的问题。':'Open an issue with an account URL and a question worth investigating.',
   '<details>\n<summary>Update this collection / 更新资料库</summary>\n\n```sh\npython3 scripts/sync-directory.py\nnpm run generate\nnpm run check\nnpm test\n```\n\n'+(zh?'目录同步读取公开事实与已保存分析；案例问题与原帖在 data/snapshot.json 中维护。':'Directory sync reads public facts and saved analyses. Maintain case questions and original examples in data/snapshot.json.')+'\n\n</details>',
   'Curated by [ViewBrand](https://github.com/viewbrand-ai).'
  ].join('\n\n')+'\n');
  for(const i of industryGroups){
   files.set(`industries/${i.key}${suffix}.md`,[
    `# ${i[lang]} — Social Media Marketing Examples`,mdlink(zh?'返回行业目录':'Back to industries',`../${home}`),
    zh?`${i.rows.length} 个账号。比较粉丝规模、已收录帖均赞和报告中的具体内容做法。`:`${i.rows.length} accounts. Compare audience size, saved-post likes, and specific content approaches from the reports.`,table(i.rows),method
   ].join('\n\n')+'\n');
  }
  for(const p of plats){
   const rows=sorted.filter(a=>a.platform===p);
   files.set(`platforms/${p}${suffix}.md`,[`# ${names[p]??p} — Social Media Marketing Examples`,mdlink(zh?'返回首页':'Back to overview',`../${home}`),zh?`本页列出 ${rows.length} 个公开账号，按粉丝规模排列。`:`${rows.length} public accounts, ordered by audience size.`,table(rows),method].join('\n\n')+'\n');
  }
 }
 return files;
}
