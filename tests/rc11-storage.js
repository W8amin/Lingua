import {fill} from './official-fixture.js';
import assert from 'node:assert/strict';
import {pilotStorage,pilotKey} from '../src/services/pilot-storage.js';
import {valid,parseBackup} from '../src/services/storage.js';
const map=new Map();let fail=false,writes=0;const raw={getItem:k=>map.get(k)??null,setItem:(k,v)=>{if(fail)throw Error('quota');writes++;map.set(k,v)}};
const a=pilotStorage(raw,'/Lingua'),b=pilotStorage(raw,'/Lingua');const m='en-A1-1',g=a.examGeneration(m),reward='official:en-A1-1:v1';
assert(a.beginExam(m));assert(a.set(m,'exam','en-audit-v1-fr','yes',g));const r=fill(a,m);const before=map.get(pilotKey('/Lingua'));const opts={generation:g,responses:{q:'yes'},reward,snapshot:[{prompt:'Question',response:'yes',status:'correct',answers:['yes'],explanation:'Example'}]};
fail=true;assert(!a.finishExam(m,r,opts));assert.equal(map.get(pilotKey('/Lingua')),before);assert(!a.examFinished(m));assert(!a.earned().has(reward));assert.equal(a.history(m).length,0);
fail=false;const n=writes;assert(a.finishExam(m,r,opts));assert.equal(writes,n+1);assert(a.earned().has(reward));assert(!b.set(m,'exam','en-audit-v1-fr','no',g));assert(!b.finishExam(m,r,opts));assert(a.resetExam(m,g));assert(!b.set(m,'exam','en-audit-v1-fr','stale',g));assert(!b.resetExam(m,g));assert(!a.set(m,'exam','en-audit-v1-fr','new',a.examGeneration(m)));assert.equal(a.history(m)[0].snapshot[0].status,'correct');assert(a.earned().has(reward));assert(!a.finishExam(m,r,{generation:a.examGeneration(m),responses:{q:'old'}}));assert(!a.finishExam(m,r,{required:['missing']}));
for(const key of ['bad','null','[]','[1,2,3]','["m","exam"]']){const v=JSON.stringify({schema:1,answers:{[key]:'x'},earned:[]});assert(!valid('lingua-pilot-v1',v));assert.throws(()=>parseBackup({app:'Lingua',schema:3,data:{'lingua-pilot-v1':v}}));}
assert(valid('lingua-pilot-v1',map.get(pilotKey('/Lingua'))));assert.equal(pilotStorage(raw,'/Lingua-dev').history(m).length,0);console.log('RC11.1: stale tabs, atomic quota failure, reward, immutable snapshot, malformed backup, isolation OK');
