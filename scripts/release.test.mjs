import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
const live={GCLOUD_PROJECT:'risingstar-43d12',VITE_TARGET:'live',VITE_FIREBASE_API_KEY:'AIza'+'a'.repeat(35)};
for(const [name,patch,message,badImage] of [
 ['missing project',{GCLOUD_PROJECT:''},'Wrong Firebase project'],
 ['wrong project',{GCLOUD_PROJECT:'demo-risingstar'},'Wrong Firebase project'],
 ['emulator',{VITE_TARGET:'demo'},'VITE_TARGET=live'],
 ['bad key',{VITE_FIREBASE_API_KEY:'demo'},'Invalid Firebase web'],
 ['no image',{},'Add public/gear72.jpg'],
 ['wrong image',{},'Expected JPEG atlas',true],
])test(name,t=>{
 const cwd=mkdtempSync(join(tmpdir(),'club-check-'));
 t.after(()=>rmSync(cwd,{recursive:true,force:true}));
 if(badImage){mkdirSync(join(cwd,'public'));writeFileSync(join(cwd,'public/gear72.jpg'),'html')}
 const r=spawnSync(process.execPath,[resolve('scripts/release-check.mjs')],{cwd,encoding:'utf8',env:{...process.env,...live,...patch}});
 assert.equal(r.status,1);assert.ok(r.stderr.includes(message),r.stderr);
});
