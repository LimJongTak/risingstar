// Read-only operator audit. Uses the active gcloud account; never prints credentials.
import {execFileSync} from 'node:child_process';
const project='risingstar-43d12';
const run=(...args)=>execFileSync('gcloud',[...args,'--project='+project,'--format=json'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
function check(label,fn){
 try { const ok=fn(); console.log(ok?'PASS':'REVIEW',label); if(!ok)process.exitCode=1; }
 catch { console.error('UNKNOWN',label,'— check gcloud authentication, APIs and read permissions'); process.exitCode=1; }
}
const db=()=>JSON.parse(run('firestore','databases','describe','--database=(default)'));
check('Firestore default DB in Seoul',()=>db().locationId==='asia-northeast3');
check('Firestore deletion protection',()=>db().deleteProtectionState==='DELETE_PROTECTION_ENABLED');
check('Daily backup schedule',()=>JSON.parse(run('firestore','backups','schedules','list','--database=(default)')).some(s=>s.dailyRecurrence!=null));
check('Ready backup in last 48 hours',()=>JSON.parse(run('firestore','backups','list','--location=asia-northeast3')).some(s=>s.database===`projects/${project}/databases/(default)`&&s.state==='READY'&&Date.parse(s.snapshotTime)>=Date.now()-48*3600000));
check('Enabled alert policy with a notification channel',()=>JSON.parse(run('monitoring','policies','list')).some(p=>p.enabled&&p.notificationChannels?.length));
