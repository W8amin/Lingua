import {fill} from './official-fixture.js';
import assert from 'node:assert/strict';
import {pilotStorage} from '../src/services/pilot-storage.js';
const map=new Map(),raw={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
const s=pilotStorage(raw,'/Lingua/'),m='pt-BR-A1-1',other='ja-A1-1';
assert(s.beginExam(m));assert(!s.beginExam(other));assert(!s.set(other,'exam','exam-v1','x'));assert(s.set(m,'exam','exam-v1','oi','0'));assert(s.set(m,'exam-state','step','3','0'));
const t=pilotStorage(raw,'/Lingua/');assert.equal(t.activeExam(),m);assert.equal(t.get(m,'exam-state','step'),'3');assert.equal(t.get(m,'exam','exam-v1'),'oi');assert(!t.abandonExam(m,'9'));assert(t.abandonExam(m,'0'));assert.equal(t.activeExam(),'');assert.equal(t.get(m,'exam','exam-v1'),'');assert(!t.set(m,'exam','exam-v1','stale','0'));assert(t.beginExam(other));assert(t.finishExam(other,fill(t,other),{generation:'0'}));assert.equal(t.activeExam(),'');assert.equal(t.history(other).length,1);console.log('Session examen : exclusivité, reprise, abandon, génération et fin OK');
const u=pilotStorage(raw,'/Lingua/');assert(u.beginExam(m));const g=u.examGeneration(m);assert(u.set(m,'exam','exam-v1','salut',g));assert(u.setExamStatus(m,g,'paused'));assert.equal(t.examStatus(m),'paused');assert(!t.beginExam(other));assert(!t.set(m,'exam','exam-v1','bad',g));assert(t.setExamStatus(m,g,'running'));assert.equal(t.get(m,'exam','exam-v1'),'salut');assert(t.abandonExam(m,g));assert(!u.setExamStatus(m,g,'running'));console.log('Suspension : verrou conservé, écriture bloquée, reprise et génération OK');
