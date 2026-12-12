"""Exercise failure recovery using real local Git repos; no SSH or network."""
import os,pathlib,shutil,subprocess,tempfile,unittest,sys
SCRIPT=pathlib.Path(__file__).resolve().parent.parent/'server/update.sh'
class ServerUpdate(unittest.TestCase):
 def test_failed_candidate_does_not_block_next_publication(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=pathlib.Path(tmp);bare=root/'origin.git';seed=root/'seed';base=root/'server';base.mkdir()
   realgit=shutil.which('git')
   def git(*args,cwd=None):
    return subprocess.check_output([realgit,*args],cwd=cwd,text=True,stderr=subprocess.DEVNULL).strip()
   git('init','--bare',str(bare));git('init','-b','main',str(seed))
   git('config','user.name','Test',cwd=seed);git('config','user.email','test@example.invalid',cwd=seed)
   for folder in ['library/industries','library/languages','library/tooling/data','library/tooling/scripts']:(seed/folder).mkdir(parents=True,exist_ok=True)
   for file in ['README.md','README.zh-CN.md','library/industries/keep.md','library/languages/keep.md']:(seed/file).write_text('original\n')
   (seed/'library/tooling/data/catalog.json').write_text('{}\n')
   for file in ['update.mjs','verify-publication.mjs']:(seed/'library/tooling/scripts'/file).write_text('process.exit(0);\n')
   refresh=seed/'library/tooling/scripts/refresh.mjs'
   code="import fs from 'node:fs';fs.writeFileSync('library/tooling/data/catalog.json','{\"refreshed\":true}\\n');"
   refresh.write_text(code+'process.exit(1);\n')
   git('add','.',cwd=seed);git('commit','-m','fixture',cwd=seed);git('remote','add','origin',str(bare),cwd=seed);git('push','origin','main',cwd=seed)
   git('symbolic-ref','HEAD','refs/heads/main',cwd=bare);git('clone',str(bare),str(base/'repository'))
   original=git('rev-parse','HEAD',cwd=base/'repository')
   # Only the repository-identity guard is mocked. Fetch/commit/push are real local Git.
   binpath=root/'bin';binpath.mkdir();wrapper=binpath/'git'
   wrapper.write_text('#!/bin/sh\nif [ "$1" = remote ] && [ "$2" = get-url ]; then\n echo git@github.com:viewbrand-ai/how-brands-do-social-media-marketing.git\nelse\n exec '+realgit+' "$@"\nfi\n');wrapper.chmod(0o755)
   if not shutil.which('flock'):
    lock=binpath/'flock';lock.write_text('#!'+sys.executable+'\nimport fcntl\nfcntl.flock(9,fcntl.LOCK_EX|fcntl.LOCK_NB)\n');lock.chmod(0o755)
   runfile=root/'run.sh';runfile.write_text(SCRIPT.read_text().replace('/srv/github-playbooks',str(base)))
   env={**os.environ,'PATH':str(binpath)+os.pathsep+os.environ['PATH'],'GIT_CONFIG_NOSYSTEM':'1'}
   first=subprocess.run(['bash',str(runfile)],env=env,capture_output=True,text=True)
   self.assertNotEqual(first.returncode,0,first.stdout+first.stderr)
   self.assertEqual(git('status','--porcelain',cwd=base/'repository'),'')
   self.assertEqual(git('rev-parse','HEAD',cwd=base/'repository'),original)
   failed=list(base.glob('candidate.*'));self.assertEqual(len(failed),1)
   self.assertIn('refreshed',(failed[0]/'library/tooling/data/catalog.json').read_text())
   refresh.write_text(code+'process.exit(0);\n');git('add','.',cwd=seed);git('commit','-m','fix fixture',cwd=seed);git('push','origin','main',cwd=seed)
   second=subprocess.run(['bash',str(runfile)],env=env,capture_output=True,text=True)
   self.assertEqual(second.returncode,0,second.stdout+second.stderr)
   self.assertEqual(list(base.glob('candidate.*')),failed)
   self.assertEqual(git('status','--porcelain',cwd=base/'repository'),'')
   self.assertEqual(git('rev-parse','HEAD',cwd=base/'repository'),git('rev-parse','main',cwd=bare))
   self.assertIn('refreshed',(base/'repository/library/tooling/data/catalog.json').read_text())
if __name__=='__main__':unittest.main()
