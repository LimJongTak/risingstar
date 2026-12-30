import {createHash} from 'node:crypto';
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

// Approved 2688 x 3024 original. Reject re-encoded, wrong-order or incomplete sheets.
const expected='39b7b5cb15c0233e108c488a0ca41a8945e06be03b40648315331099b3b75511';
export function verify(bytes){
  assert.equal(createHash('sha256').update(bytes).digest('hex'),expected,'장비 72종 JPG 원본이 아닙니다. 재저장하지 않은 파일을 선택하세요.');
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const target='public/gear72.jpg';
  const bytes=readFileSync(process.argv[2] || target);
  verify(bytes);
  if(process.argv[2]){mkdirSync('public',{recursive:true});writeFileSync(target,bytes)}
  console.log('OK: gear72.jpg · 8 × 9');
}
