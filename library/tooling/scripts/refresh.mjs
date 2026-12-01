// Refresh the full public directory and existing saved analyses, never generate AI.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const result=spawnSync('python3',[fileURLToPath(new URL('./sync-directory.py',import.meta.url))],{stdio:'inherit'});
if(result.error)throw result.error;
if(result.status!==0){process.exitCode=result.status??1;}
else{
 const generated=spawnSync(process.execPath,[fileURLToPath(new URL('./update.mjs',import.meta.url))],{stdio:'inherit'});
 if(generated.error)throw generated.error;
 process.exitCode=generated.status??1;
}
