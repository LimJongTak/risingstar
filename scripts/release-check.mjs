import {verify} from './gear-atlas.mjs';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const project='risingstar-43d12';
assert.equal(process.env.GCLOUD_PROJECT, project,'Wrong Firebase project');
assert.equal(process.env.VITE_TARGET,'live','Release requires VITE_TARGET=live');
const key=process.env.VITE_FIREBASE_API_KEY;
assert(key && /^AIza[0-9A-Za-z_-]{35}$/.test(key),'Invalid Firebase web API key format');
assert(existsSync('public/gear72.jpg'),'Add public/gear72.jpg before releasing');
const jpg=readFileSync('public/gear72.jpg');
assert.equal(jpg.readUInt16BE(0),0xffd8,'Expected JPEG atlas');
let valid=false;
for(let i=2;i+9<jpg.length;){
 const marker=jpg.readUInt16BE(i),size=jpg.readUInt16BE(i+2);
 if(marker===0xffc0||marker===0xffc2){
  const w=jpg.readUInt16BE(i+7),h=jpg.readUInt16BE(i+5);
  valid=w>=1024 && w*9===h*8;break;
 }
 if(size<2||marker===0xffda)break;
 i+=2+size;
}
assert(valid,'Expected an 8 by 9 equipment sheet');
verify(jpg);
const run=(...args)=>execFileSync('npm',args,{stdio:'inherit',shell:process.platform==='win32'});
run('test');run('run','build');
const js=readdirSync('dist/assets').filter(p=>p.endsWith('.js')).map(p=>readFileSync('dist/assets/'+p,'utf8')).join('');
assert(js.includes(project)&&js.includes(key),'Live configuration missing from output');
assert(readFileSync('dist/gear72.jpg').equals(jpg),'Atlas not copied');
console.log('Live build checked. No deployment performed by this script.');
