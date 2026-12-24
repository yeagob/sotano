// Bind the frozen shader studies to the viewer only. Never edit the reference directory.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const stage = '.local/viewer-lab';
fs.mkdirSync(stage,{recursive:true});
for (const name of ['actor','sculpt','motes','surface']) {
  const file = fs.readFileSync('docs/art/light-01l/reference/lab/'+name+'.js','utf8');
  fs.writeFileSync(stage+'/'+name+'.js', file.replaceAll("'../src/", "'../../src/"));
}
const revision = execFileSync('git',['log','-1','--format=%h · %cs'],{encoding:'utf8'}).trim();
fs.writeFileSync(stage+'/version.json',JSON.stringify({revision:process.env.VIEWER_REVISION||revision}));
