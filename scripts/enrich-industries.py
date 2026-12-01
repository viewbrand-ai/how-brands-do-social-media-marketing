"""Read existing account industry tags; never generate analysis."""
import concurrent.futures,json,pathlib,urllib.request
ROOT=pathlib.Path(__file__).resolve().parent.parent
BASE='https://viewsocial.net'
def get(path):
 with urllib.request.urlopen(BASE+path,timeout=20) as r:return json.load(r)
def main():
 p=ROOT/'data/catalog.json';data=json.loads(p.read_text());index={};offset=0
 while True:
  page=get(f'/v2/public/accounts?limit=100&offset={offset}')
  for a in page['items']:index[(a['platform'],a['platform_account_id'])]=a['account_id']
  offset+=len(page['items'])
  if not page['items'] or offset>=page['total_count']:break
 def enrich(a):
  a=dict(a);a['industries']=[]
  uid=index.get((a['platform'],a['platformAccountId']))
  if uid:
   try:
    q=get(f'/v2/public/accounts/{uid}/ai?language=zh-CN');profile=q.get('ai_account') or {}
    if not q.get('stale'):a['industries']=profile.get('tag_industry') or []
   except Exception:pass
  return a
 out=[]
 with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
  for i,a in enumerate(pool.map(enrich,data['accounts']),1):
   out.append(a)
   if i%150==0:print(i,'industry records checked',flush=True)
 data['accounts']=out;p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n');print('Industries saved',flush=True)
if __name__=='__main__':main()
