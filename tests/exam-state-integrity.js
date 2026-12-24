import assert from 'node:assert/strict';
import {pilotStorage} from '../src/services/pilot-storage.js';
import {valid} from '../src/services/storage.js';
import {fill} from './official-fixture.js';
const m='pt-BR-A1-1',q='exam-v1',key=(...a)=>JSON.stringify(a);let saved=null;
const s=pilotStorage({getItem:()=>saved,setItem:(k,v)=>{saved=v}},'/Lingua');
// Les anciens brouillons ne doivent pas devenir des réponses officielles.
assert(!s.set(m,'exam',q,'oi','0'));assert(!s.recordAttempt(m,{status:'graded',total:100,passed:true}));assert(!s.set(m,'history','attempts','[]'));
saved=JSON.stringify({schema:1,answers:{[key(m,'exam',q)]:'ancien'},earned:[]});assert(s.beginExam(m));assert.equal(s.get(m,'exam',q),'');assert(!s.set(m,'exam',q,'oi'));assert(!s.set(m,'exam','unknown','oi','0'));assert(s.set(m,'exam',q,'oi','0'));assert(s.beginExam(m));assert.equal(s.get(m,'exam',q),'oi');assert(s.abandonExam(m,'0'));assert(s.beginExam(m));assert(!s.set(m,'exam',q,'oi','0'));assert(s.finishExam(m,fill(s,m),{generation:'1'}));assert.equal(s.history(m).length,1);
const check=(answers,earned=[])=>valid('lingua-pilot-v1',JSON.stringify({schema:1,answers,earned}));
assert(!check({[key('unknown','exam-state','finished')]:'1'}));assert(!check({[key(m,'exam-state','finished')]:'yes'}));assert(!check({[key(m,'exam','unknown')]:'x'}));assert(!check({[key(m,'history','attempts')]:'[{"at":"bad","total":100,"passed":true,"scores":{}}]'}));assert(!check({},['official:unknown:v1']));assert(!check({},['x','x']));assert(valid('lingua-pilot-v1',saved));
console.log('RC2.C.2.B : brouillons, génération, historique, identifiants et états invalides contrôlés.');
