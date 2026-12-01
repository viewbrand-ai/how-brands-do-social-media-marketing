import importlib.util,pathlib,unittest
spec=importlib.util.spec_from_file_location('sync',pathlib.Path(__file__).resolve().parent.parent/'scripts/sync-directory.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class SummaryContract(unittest.TestCase):
 def test_current_projection_without_status(self):
  q={'stale':False,'ai_account':{'strategy':'Saved strategy','last_success_at':'2026-12-01T00:00:00Z'}}
  self.assertEqual(m.saved_strategy(q),'Saved strategy')
  q['stale']=True;self.assertIsNone(m.saved_strategy(q))
 def test_pending_and_failed_are_not_published(self):
  for status in ['running','failed']:
   self.assertIsNone(m.saved_strategy({'ai_account':{'strategy':'Old','last_success_at':'2026-12-01','status':status}}))
if __name__=='__main__':unittest.main()
