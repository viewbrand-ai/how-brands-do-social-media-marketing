import {readFileSync} from 'node:fs';
import path from 'node:path';

export const languages=[['en','English','README.md'],['zh-CN','简体中文','README.zh-CN.md'],['es','Español'],['pt-BR','Português (Brasil)'],['fr','Français'],['de','Deutsch'],['ja','日本語'],['ru','Русский'],['hi','हिन्दी'],['id','Bahasa Indonesia']].map(([locale,label,file])=>({locale,label,file:file??`library/languages/README.${locale}.md`}));
const prefixes={es:'es','pt-BR':'pt-br',fr:'fr',de:'de',ja:'ja',ru:'ru',hi:'hi',id:'id'};
export function languageNavigation(file,currentLocale){
 return languages.map(l=>l.locale===currentLocale?`**${l.label}**`:`[${l.label}](${path.posix.relative(path.posix.dirname(file),l.file)})`).join(' · ');
}
const catalog=()=>JSON.parse(readFileSync(new URL('../data/translations.json',import.meta.url),'utf8'));
export const localizationDiagnostics=[];
const introPattern=/^How do brands like Duolingo and Ryanair average over 10,000 likes per post\? Explore their content strategies, breakout posts, and engagement tactics to find ideas for your own marketing\. ([\d,]+) social accounts across (\d+) platforms, updated (\d{4}-\d{2}-\d{2})\.$/;
const introKey='How do brands like Duolingo and Ryanair average over 10,000 likes per post? Explore their content strategies, breakout posts, and engagement tactics to find ideas for your own marketing. {accounts} social accounts across {platforms} platforms, updated {date}.';

// Every unit is an exact source text. Numeric values, account names, and URLs stay outside translation.
function render(source,locale,file,translate){
 let code=false;
 const rewriteUrl=href=>{
  if(href.startsWith('https://viewbrand.net/en'))return href.replace('https://viewbrand.net/en',`https://viewbrand.net/${prefixes[locale]}`);
  if(/^(https?:|#)/.test(href))return href;
  return path.posix.relative(path.posix.dirname(file),href);
 };
 const decorated=(text,{dynamic=false}={})=>{
  if(!text.trim())return text;
  const leading=text.match(/^\s*/)[0],trailing=text.match(/\s*$/)[0];let core=text.trim();
  if(/^[\d\s().,·：:*→]+$/.test(core))return text;
  let before='',after='';
  const heading=core.match(/^(#{1,6} )/);if(heading){before=heading[0];core=core.slice(before.length);}
  if(core.startsWith('**')&&core.endsWith('**：')){before+='**';after='**：';core=core.slice(2,-3);}
  else if(core.startsWith('**')&&core.endsWith('**')){before+='**';after='**';core=core.slice(2,-2);}
  if(core.endsWith(' →')){core=core.slice(0,-2);after=' →'+after;}
  const count=core.match(/^(\d+) (brands worth a closer look|accounts to explore by audience size)$/);
  if(count)return leading+before+translate('{count} '+count[2],false).replaceAll('{count}',count[1])+after+trailing;
  const intro=core.match(introPattern);
  if(intro)return leading+translate(introKey,false).replaceAll('{accounts}',intro[1]).replaceAll('{platforms}',intro[2]).replaceAll('{date}',intro[3])+trailing;
  return leading+before+translate(core,dynamic)+after+trailing;
 };
 const inline=(text,options={})=>{
  let last=0,out='';
  for(const m of text.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)){
   out+=decorated(text.slice(last,m.index),options);
   const labelOptions=/^library\/industries\/(?:platforms\/)?[a-z]+\.md$/.test(m[2])?{dynamic:true}:options;
   const count=m[1].match(/^(.*?) (\(\d+\))$/);
   const label=count?decorated(count[1],labelOptions)+' '+count[2]:decorated(m[1],labelOptions);
   out+=`[${label}](${rewriteUrl(m[2])})`;last=m.index+m[0].length;
  }
  return out+decorated(text.slice(last),options);
 };
 return source.split('\n').map(line=>{
  if(line.startsWith('```')){code=!code;return line;}
  if(code||!line||line==='<details>'||line==='</details>')return line;
  if(line.includes('**English**')&&line.includes('README.zh-CN.md'))return languageNavigation(file,locale);
  if(line.startsWith('<summary>'))return '<summary>'+translate(line.slice(9,-10),false)+'</summary>';
  if(line.startsWith('| ')){
   const cells=line.slice(2,-2).split(' | ');
   if(cells.every(c=>/^[-: ]+$/.test(c)))return line;
   const header=['Brand','Account'].includes(cells[0]);
   return '| '+cells.map((cell,i)=>{
    if(header)return decorated(cell);
    if(i===0||i===2||i===3)return cell;
    if(i===1)return decorated(cell,{dynamic:true});
    if(i===4&&cells.length===6)return cell==='—'?cell:decorated(cell,{dynamic:true});
    return inline(cell);
   }).join(' | ')+' |';
  }
  return inline(line);
 }).join('\n');
}

export function collectTranslationUnits(source){
 const staticUnits=new Set(),dynamicUnits=new Set();
 render(source,'es','library/languages/README.es.md',(unit,dynamic)=>{(dynamic?dynamicUnits:staticUnits).add(unit);return unit;});
 return {static:[...staticUnits],dynamic:[...dynamicUnits]};
}

export function localizeReadmes(files){
 const source=files.get('README.md');if(!source)throw Error('Missing English README for localization');
 const dictionary=catalog();localizationDiagnostics.length=0;
 const out=new Map();
 for(const language of languages.filter(l=>prefixes[l.locale])){
  const translated=render(source,language.locale,language.file,(unit,dynamic)=>{
   if(unit==='—')return unit;
   const value=dictionary.strings[unit]?.[language.locale];
   if(typeof value==='string'&&value.trim())return value;
   if(dynamic){localizationDiagnostics.push({locale:language.locale,source:unit});return unit;}
   throw Error(`Missing ${language.locale} translation: ${unit}`);
  });
  out.set(language.file,translated);
 }
 return out;
}
