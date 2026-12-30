import test from 'node:test'
import assert from 'node:assert/strict'
import {start,apply,teams} from './game'
const s=start(0,'감독'),cmd={type:'train',id:0,rev:0,funds:9999}
test('clubs',()=>{assert.equal(teams.length,10);teams.forEach((_,i)=>assert.equal(start(i,'감독').players.length,17));assert.throws(()=>start(10,'감독'));assert.throws(()=>start(1,''))})
test('training and stale request',()=>{const n=apply(s,cmd);assert.equal(n.funds,1450);assert.equal(n.players[0].xp,1);assert.equal(s.players[0].xp,0);assert.throws(()=>apply(n,cmd))})
test('limits',()=>{assert.throws(()=>apply({...s,actions:0},cmd));assert.throws(()=>apply({...s,funds:0},cmd));assert.throws(()=>apply(s,{...cmd,id:-1}))})
test('match',()=>{const n=apply({...s,actions:0},{type:'play',rev:0},()=>0);assert.equal(n.day,2);assert.equal(n.draws,1);assert.equal(n.funds,1590);assert.equal(n.actions,3)})
test('no reset or arbitrary writes',()=>{for(const type of ['start','credit'])assert.throws(()=>apply(s,{type,rev:0}))})
test('level up',()=>{const n=structuredClone(s);n.players[0].xp=4;assert.equal(apply(n,cmd).players[0].ovr,56)})