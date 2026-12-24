import assert from 'node:assert/strict';
import {pilotStorage} from '../src/services/pilot-storage.js';
import {fill} from './official-fixture.js';
const map=new Map(),raw={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
const s=pilotStorage(raw,'/Lingua/'),m='en-A1-1',g='0',reward=`official:${m}:v1`;
assert(!s.award(reward));assert(s.beginExam(m));const fake={status:'graded',total:999,passed:true,scores:{}};assert(!s.finishExam(m,fake,{generation:g}));assert(!s.finishExam(m,{...fake,total:100},{generation:g}));
const r=fill(s,m);assert(!s.finishExam(m,{...r,total:99},{generation:g}));assert(!s.finishExam(m,{...r,scores:{}},{generation:g}));assert(!s.finishExam(m,r,{generation:g,reward:'official:ja-A1-1:v1'}));assert(s.finishExam(m,r,{generation:g,snapshot:[]}));assert(s.earned().has(reward));assert(s.history(m)[0].snapshot.length>0);assert(!s.finishExam(m,r,{generation:g}));
const locked='ja-A1-2';assert(!s.beginExam(locked));
const fail='es-A1-1';assert(s.beginExam(fail));const wrong=fill(s,fail,false);assert(!s.finishExam(fail,{...wrong,passed:true},{generation:g}));assert(s.finishExam(fail,wrong,{generation:g}));assert(!s.earned().has(`official:${fail}:v1`));console.log('Notation officielle : score, prérequis, récompense, historique et échec vérifiés.');
