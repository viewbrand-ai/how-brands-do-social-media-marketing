import path from 'node:path';
import {readFileSync} from 'node:fs';
const industries=JSON.parse(readFileSync(new URL('../data/industries.json',import.meta.url),'utf8'));
const editorial=JSON.parse(readFileSync(new URL('../data/editorial.json',import.meta.url),'utf8'));
const identity=a=>a.platform+':'+a.platformAccountId;
const sectorOf=a=>editorial.sectors.find(g=>g.members.includes(identity(a)));
const industryOf=a=>industries.find(i=>(a.industries??[]).includes(i.id))??industries.at(-1);
import {escapeText as esc,reportUrl,renderAll} from './render.mjs';
const names={instagram:'Instagram',x:'X',youtube:'YouTube',facebook:'Facebook',tiktok:'TikTok',xiaohongshu:'小红书',bilibili:'Bilibili',douyin:'抖音'};
const q={
 'instagram-5821462185':["Sell the camera through the people using it: how does Apple turn creator work and behind-the-scenes stories into iPhone content?", "不先讲相机参数：Apple 怎样用创作者作品和拍摄幕后，让人看见 iPhone 能拍什么？"],
 'instagram-462752227':["From owner photos to custom paint: how does Porsche make the same car feel personal?", "同一款车，怎么一直有新故事？Porsche 把车主投稿、摄影作品和定制车色串成内容。"],
 'instagram-3109786630':["Beyond a famous founder: how does Rare Beauty connect makeup tutorials, creator trials, and mental health?", "明星创始人之外，Rare Beauty 怎样把妆容教程、达人试用和心理健康议题放进同一个品牌故事？"],
 'instagram-43813467012':["How does Nothing make transparent hardware and Glyph lights recognizable in a short feature demo?", "手机都长得差不多？Nothing 怎样把透明机身和 Glyph 灯效，拍成一眼能认出的产品内容？"],
 'instagram-307988454':["The shot first, the gear second: how does DJI connect spectacular user footage with tips and behind-the-scenes clips?", "先被画面震住，再想知道怎么拍：DJI 怎样把用户大片、运镜教程和幕后连起来？"],
 'instagram-3434487056':["What can I shoot with it? Insta360 answers with creator footage, then connects the inspiration to product offers.", "买了到底能拍什么？Insta360 用创作者实拍展示玩法，再把兴趣接到新品与促销。"],
 'instagram-199722566':["How many stories can one clog tell? Crocs brings LEGO, Toy Story, and Pokémon into its product launches.", "一双洞洞鞋能玩多少 IP？Crocs 怎样把 LEGO、玩具总动员和宝可梦联名变成上新话题？"],
 'instagram-266689531':["Dunk it, debate it, remix it: how does OREO turn cookie habits and limited flavors into conversations?", "饼干也能天天有话聊？OREO 把蘸奶习惯、口味站队和限量联名做成互动话题。"],
 'instagram-26000969':["From memes to free-drink codes: how does Dunkin’ connect playful posts with app offers and store visits?", "梗图之后，给你一个到店理由：Dunkin’ 怎样把联名周边、免费饮品码和 App 活动串起来？"],
 'tiktok-6536068161471517696':["Before the clothing drop, meet the athlete: how does Gymshark pair fitness creators’ motivational edits with new collections?", "先让你想练，再让你看装备：Gymshark 怎样把健身创作者的励志剪辑接到联名上新？"],
 'tiktok-6717391402571039749':["More than a new drink: how does Starbucks build posts around relatable moments, seasonal cups, and member previews?", "不只发一杯新品：Starbucks 怎样用日常梗、节日杯和会员抢先购，让上新有话题可聊？"],
 'instagram-193154362':["One ambassador, many posts: how does Calvin Klein extend celebrity shoots with styling, backstage moments, and seasonal edits?", "代言人大片发完就结束了？Calvin Klein 怎样继续拆出造型、幕后和季节专题？"],

 'tiktok-6749056172269421573':['How does Ryanair turn baggage fees and cramped seats into running jokes?','行李费、腿部空间都能被吐槽：Ryanair 怎么把这些变成自己的梗？'],
 'x-59553554':['How does Wendy’s weave product offers into memes, games, and live streams?','卖汉堡之外，Wendy’s 为什么还做游戏、直播和满屏的梗？'],
 'x-921836597569503233':['How does canned water become horror comedy and limited-edition merch?','卖的是水，为什么 Liquid Death 却在拍恐怖喜剧、卖联名周边？'],
 'tiktok-208464585232822272':['How does Nike make athlete stories carry its products?','先讲运动员，再讲鞋：Nike 怎样让产品进入人物故事？'],
 'x-16573941':['How does one Netflix release become countdowns, cast moments, clips, and memes?','同一部新剧，Netflix 怎么接着发倒计时、演员幕后、片段和梗图？'],
 'x-17230018':['How do music questions and recurring shows keep Spotify’s feed participatory?','一首歌能聊多少话题？Spotify 怎样把听众变成评论区的参与者？'],
 'instagram-270387220':['How does oat milk become self-deprecating comedy, recipes, and pop-up experiences?','一盒燕麦奶能讲什么？Oatly 怎样把自嘲、配方和快闪做成内容？'],
 'tiktok-6646487634225135622':['How do Chipotle’s menu drops and seasonal events lead into app and store visits?','新品、节日和梗，Chipotle 怎样把内容接到 App 和门店活动？'],
 'instagram-gopro':['How do daily picks, Friday collections, and awards keep customer work coming?','每天发用户拍的照片：GoPro 怎样用署名、奖励和栏目组织内容来源？'],
 'instagram-duolingo':['How does a language-learning brand turn lesson reminders into pop-culture jokes?','一个学语言的品牌，为什么满屏都是游戏、明星和梗？'],
 'x-figma':['How does Config become a sequence of launches, demos, and community showcases?','发布会结束后还能发什么？看 Figma 怎样串起功能演示、教程和社区作品。'],
 'x-buffer':['How does one research study become multiple useful feed posts?','一份研究怎样拆成信息流里就能读懂的多条内容？'],
 'instagram-canva':["Can a template launch become a game? Canva asks followers to pick a Hot Wheels design—and make their own.", "发布模板也能变成比赛？Canva 用 Hot Wheels 设计对决，邀请用户投票、自己动手。"],
 'instagram-adobeexpress':["From a year-end campaign to a Reels ad: how does Adobe Express turn marketing tasks into swipe-through tutorials?", "年底活动怎么做、Reels 广告怎么拍？Adobe Express 把商家的难题做成滑动就能学的教程。"],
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
 'instagram-airbnb':["Before selling the stay, sell the trip: how does Airbnb pair homes with local guides to make a destination feel real?", "先让人想去，再让人想住：Airbnb 怎样用房源和本地指南勾起旅行欲望？"],
 'instagram-patagonia':['How do athlete use and design decisions explain why gear details matter?','运动员使用场景和设计决策，怎样解释装备细节的价值？'],
 'x-github':['How are technical releases introduced as a decision or next action?','技术发布怎样变成读者要做的判断与下一步？'],
 'x-anthropicai':["Why open a long engineering article? Anthropic leads with a research question that gives the reader a reason to care.", "工程长文也能让人想点开？看 Anthropic 怎样先抛出一个值得追问的研究问题。"],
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
export function browseAccounts(cases,catalog){
 const featuredAdditions=["instagram-5821462185", "instagram-462752227", "instagram-3109786630", "instagram-43813467012", "instagram-307988454", "instagram-3434487056", "instagram-199722566", "instagram-266689531", "instagram-26000969", "tiktok-6536068161471517696", "tiktok-6717391402571039749", "instagram-193154362"];
 const extra=['tiktok-6749056172269421573','x-59553554','x-921836597569503233','tiktok-208464585232822272','x-16573941','x-17230018','instagram-270387220','tiktok-6646487634225135622'];
 const additions=[...extra,...featuredAdditions].map(k=>catalog.find(a=>a.key===k)).filter(Boolean);
 const front=['instagram-duolingo',extra[0],extra[1],extra[3],'instagram-gopro','instagram-lego','instagram-redbull',...extra.slice(4),'x-figma','instagram-patagonia','instagram-canva','instagram-adobeexpress','instagram-airbnb','x-anthropicai',...featuredAdditions,extra[2]];
 const all=[...cases,...additions],byKey=new Map(all.map(a=>[a.key,a]));
 return front.map(k=>byKey.get(k)).filter(Boolean);
}
export function renderCollection(data,catalog){
 const c=validateCatalog(catalog),files=renderAll(data),plats=[...new Set(c.accounts.map(a=>a.platform))].sort();
 const lookup=new Map(c.accounts.map(a=>[a.platform+':'+a.platformAccountId,a]));
 const sorted=[...c.accounts].sort((a,b)=>(b.followers??-1)-(a.followers??-1)||a.key.localeCompare(b.key));
 for(const lang of ['en','zh-CN']){
  const zh=lang==='zh-CN',suffix=zh?'.zh-CN':'',home=`README${suffix}.md`,report=zh?'免费查看报告':'View free report';
  const table=(rows,research=false)=>{
   if(research)return [zh?'| 品牌 | 行业 | 粉丝 | 每帖均赞 | 为什么看它？ |':'| Brand | Industry | Followers | Avg. likes / post | Why explore it? |','| --- | --- | ---: | ---: | --- |',...rows.map(a=>{
    const fact=lookup.get(a.platform+':'+a.platformAccountId)??a;
    const question=q[a.key]?.[zh?1:0]??a.finding?.[lang]??fact.strategy?.[lang]??'—';
    return `| ${esc(a.name)} | ${esc((sectorOf(fact)??industryOf(fact))[lang])} | ${number(fact.followers,zh)} | ${number(fact.averageLikes,zh)} | ${esc(question)} → ${mdlink(report,reportUrl(a,lang))} |`;
   })].join('\n');
   const heads=zh?['账号','行业','粉丝','每帖均赞',research?'为什么看它？':'内容打法','深入查看']:['Account','Industry','Followers','Avg. likes / post',research?'Why explore this brand?':'Content approach','Explore'];
   return [`| ${heads.join(' | ')} |`,'| --- | --- | ---: | ---: | --- | --- |',...rows.map(a=>{
    const fact=lookup.get(a.platform+':'+a.platformAccountId)??a;
    const text=research?(q[a.key]?.[zh?1:0]??a.finding?.[lang]??fact.strategy?.[lang]):fact.strategy?.[lang];
    const description=text?esc(text):'—';
    return `| ${esc(a.name)} | ${esc((sectorOf(fact)??industryOf(fact))[lang])} | ${number(fact.followers,zh)} | ${number(fact.averageLikes,zh)} | ${description} | ${mdlink(report,reportUrl(a,lang))} |`;
   })].join('\n');
  };
  const featured=browseAccounts(data.accounts,c.accounts);
  const curatedLinks=(groups,folder)=>groups.map(g=>`${mdlink(g[lang],`industries/${folder}/${g.key}${suffix}.md`)} (${featured.filter(a=>g.members.includes(identity(a))).length})`).join(' · ');
  for(const [groups,folder] of [[editorial.sectors,'selected'],[editorial.playbooks,'playbooks']]){
   for(const g of groups){
    const rows=featured.filter(a=>g.members.includes(identity(a)));
    if(!rows.length)continue;
    files.set(`industries/${folder}/${g.key}${suffix}.md`,[
     `# ${g[lang]} — ${zh?'品牌社媒营销案例':'Brand Social Media Marketing Examples'}`,
     mdlink(zh?'返回精选品牌':'Back to featured brands',`../../${home}`),
     g.description[lang]||'',table(rows,true)
    ].filter(Boolean).join('\n\n')+'\n');
   }
  }
  const intro=zh?`Duolingo、Ryanair 等品牌，如何做到每帖均赞过万？拆解他们的内容策略、爆款选题与互动打法，把成功案例变成你的营销灵感。收录 ${c.accounts.length.toLocaleString('en')} 个社媒账号，覆盖 ${plats.length} 个平台，更新于 ${c.observedAt.slice(0,10)}。`:`How do brands like Duolingo and Ryanair average over 10,000 likes per post? Explore their content strategies, breakout posts, and engagement tactics to find ideas for your own marketing. ${c.accounts.length.toLocaleString('en')} social accounts across ${plats.length} platforms, updated ${c.observedAt.slice(0,10)}.`;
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
   zh?'# 品牌如何做社媒营销':'# How Brands Do Social Media Marketing',
   zh?'[English](README.md) · **简体中文**':'**English** · [简体中文](README.zh-CN.md)',intro,
   zh?'**[免费查看品牌营销报告](https://viewsocial.net/reports?utm_source=github&utm_medium=readme)** · [爆款帖子与选题](https://viewsocial.net/posts) · [内容策略拆解](https://viewsocial.net/reports/x/3181020308/report) · [品牌营销报告](https://viewsocial.net/reports)':'**[Explore free brand marketing reports](https://viewsocial.net/en/reports?utm_source=github&utm_medium=readme)** · [Breakout posts & content ideas](https://viewsocial.net/en/posts) · [Content strategy breakdown](https://viewsocial.net/en/reports/x/3181020308/report) · [Brand marketing reports](https://viewsocial.net/en/reports)',
   `**${zh?'按行业看精选':'Featured industries'}**：${curatedLinks(editorial.sectors,'selected')}`,
   `**${zh?'按内容打法看':'Explore content tactics'}**：${curatedLinks(editorial.playbooks,'playbooks')}`,
   `## ${browseAccounts(data.accounts,c.accounts).length} ${zh?'个值得拆解的品牌':'brands worth a closer look'}`,table(browseAccounts(data.accounts,c.accounts),true),
   '<details>\n<summary>'+(zh?'浏览全部账号的行业目录':'Browse all accounts by industry')+'</summary>\n\n'+industryLinks+'\n\n</details>',
   `## ${zh?'按粉丝规模浏览 30 个账号':'30 accounts to explore by audience size'}`,table(sorted.slice(0,30)),
   `## ${zh?'粉丝不到 10 万，也值得研究的账号':'Accounts under 100K followers to investigate'}`,
   ...['instagram','x','tiktok'].filter(p=>plats.includes(p)).flatMap(p=>{const rows=sorted.filter(a=>a.platform===p&&a.followers!==null&&a.followers<100000&&a.postCount>=30&&a.averageLikes!==null).sort((a,b)=>b.averageLikes-a.averageLikes).slice(0,5);return rows.length?[`### ${names[p]}`,table(rows)]:[];}),
   `## ${zh?'逐帖拆解的案例':'Source-reviewed case studies'}`,fields,
   '<details>\n<summary>'+(zh?'按平台浏览':'Browse by platform')+'</summary>\n\n'+platformLinks+'\n\n</details>',
   `## ${zh?'如何读这些数字':'Reading the numbers'}`,method,
   `## ${zh?'从目录到完整报告':'From the directory to the full report'}`,zh?'每个账号都链接到完整报告，可继续查看帖子、主题分布与表现图表。案例分类页另附原帖、发布日期与具体拆解。':'Every account links to its full report with posts, themes, and performance charts. Case-study pages also include original posts, publication dates, and specific observations.',
   `## ${zh?'推荐账号':'Suggest an account'}`,zh?'通过 Issue 提供账号链接与值得研究的问题。':'Open an issue with an account URL and a question worth investigating.',
   '<details>\n<summary>Update this collection / 更新资料库</summary>\n\n```sh\nnpm run refresh\nnpm run check\n```\n\n'+(zh?'目录同步读取公开事实与已保存分析；案例问题与原帖在 data/snapshot.json 中维护。':'Directory sync reads public facts and saved analyses. Maintain case questions and original examples in data/snapshot.json.')+'\n\n</details>',
   'Curated by [ViewBrand](https://github.com/viewbrand-ai).'
  ].join('\n\n')+'\n');
  for(const i of industryGroups){
   files.set(`industries/${i.key}${suffix}.md`,[
    `# ${i[lang]} — Social Media Marketing Examples`,mdlink(zh?'返回行业目录':'Back to industries',`../${home}`),
    zh?`${i.rows.length} 个账号。比较粉丝规模、每帖均赞和报告中的具体内容做法。`:`${i.rows.length} accounts. Compare audience size, saved-post likes, and specific content approaches from the reports.`,table(i.rows),method
   ].join('\n\n')+'\n');
  }
  for(const p of plats){
   const rows=sorted.filter(a=>a.platform===p);
   files.set(`platforms/${p}${suffix}.md`,[`# ${names[p]??p} — Social Media Marketing Examples`,mdlink(zh?'返回首页':'Back to overview',`../${home}`),zh?`本页列出 ${rows.length} 个公开账号，按粉丝规模排列。`:`${rows.length} public accounts, ordered by audience size.`,table(rows),method].join('\n\n')+'\n');
  }
 }
 const relocated=new Map();
 const move=p=>p.startsWith('categories/')?'library/industries/cases/'+p.slice(11):p.startsWith('platforms/')?'library/industries/platforms/'+p.slice(10):p.startsWith('industries/')?'library/'+p:p;
 for(const [old,content] of files){
  const target=move(old);
  const updated=content.replace(/\]\(([^)]+)\)/g,(match,href)=>{
   if(href.startsWith('https://'))return match;
   const resolved=path.posix.normalize(path.posix.join(path.posix.dirname(old),href));
   return ']('+path.posix.relative(path.posix.dirname(target),move(resolved))+')';
  }).replaceAll('python3 scripts/sync-directory.py','python3 library/tooling/scripts/sync-directory.py').replaceAll('data/snapshot.json','library/tooling/data/snapshot.json');
  relocated.set(target,updated.replaceAll('npm run','npm --prefix library/tooling run').replaceAll('npm test','npm --prefix library/tooling test'));
 }
 return relocated;
}
