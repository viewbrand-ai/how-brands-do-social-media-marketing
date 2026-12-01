"""Read public account facts and saved report summaries. No AI generation."""
import concurrent.futures,datetime,json,pathlib,urllib.request
ROOT=pathlib.Path(__file__).resolve().parent.parent
BASE='https://viewsocial.net'
def get(path):
 for attempt in range(3):
  try:
   with urllib.request.urlopen(BASE+path,timeout=25) as r:return json.load(r)
  except Exception:
   if attempt==2:raise
def saved_strategy(q):
 ai=q.get('ai_account') or {}
 if not q.get('stale') and ai.get('status') in (None,'completed') and ai.get('last_success_at') and isinstance(ai.get('strategy'),str):
  return ai['strategy'] or None
 return None
def sync():
 rows=[];offset=0
 while True:
  p=get(f'/v2/public/accounts?limit=100&offset={offset}')
  rows+=p['items'];offset+=len(p['items'])
  if offset>=p['total_count']:break
  if not p['items']:raise ValueError('Incomplete public directory')
 if len({(r['platform'],r['platform_account_id']) for r in rows})!=len(rows):raise ValueError('Duplicate identity')
 cache_path=ROOT/'data/catalog.json';cache={a['key']:a for a in json.loads(cache_path.read_text())['accounts']} if cache_path.exists() else {}
 def account(x):
  key=x['platform']+'-'+x['platform_account_id'];old=cache.get(key,{});strategies={};industries=[]
  for lang in ['en','zh-CN']:
   try:
    q=get(f"/v2/public/accounts/{x['account_id']}/ai?language={lang}");strategies[lang]=saved_strategy(q)
    if lang=='zh-CN' and not q.get('stale'):industries=(q.get('ai_account') or {}).get('tag_industry') or []
   except Exception:
    strategies[lang]=(old.get('strategy') or {}).get(lang)
    if lang=='zh-CN':industries=old.get('industries') or []
  def number(v):return float(v) if v is not None else None
  likes=number(x.get('likes_sum'));known=x.get('likes_known_count',0)
  return dict(key=key,platform=x['platform'],platformAccountId=x['platform_account_id'],name=x['name'] or x['username'],username=x['username'],followers=number(x.get('followers_count')),postCount=x['post_count'],averageLikes=likes/known if known and likes is not None else None,strategy=strategies,industries=industries)
 accounts=[]
 with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
  for i,a in enumerate(pool.map(account,rows),1):
   accounts.append(a)
   if i%100==0:print(f'{i}/{len(rows)} accounts read',flush=True)
 data=dict(version=1,observedAt=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(),source=BASE+'/v2/public/accounts',accounts=accounts)
 # Record every successful refresh, even when public account values are unchanged.
 pending=cache_path.with_suffix('.json.tmp')
 pending.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
 pending.replace(cache_path)
 print('Saved',len(accounts),'public accounts',flush=True)
if __name__=='__main__':sync()
