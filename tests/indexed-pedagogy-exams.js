import assert from 'node:assert/strict';
import {createIndexedPedagogy} from '../src/services/indexed-pedagogy.js';
import {pilotStorage} from '../src/services/pilot-storage.js';
import {idbDouble} from './idb-double.js';
import {officialModules} from '../content/official-exams.js';
import {blocks} from '../content/cumulative-exams.js';
import {gradeExam} from '../src/services/pilot-exam.js';
const db=createIndexedPedagogy({getItem:()=>null},idbDouble(),'/Lingua/');await db.initialize();
const accessor=tx=>pilotStorage(tx,'/Lingua/');let count=0;
for(const lang of ['pt-BR','es','en','ja']){
 const modules=[...Object.values(officialModules).filter(m=>m.id.startsWith(lang+'-A1-')),blocks[lang]];
 for(const m of modules){
  const completed=await db.mutate(tx=>{const p=accessor(tx);assert(p.beginExam(m.id));const g=p.examGeneration(m.id),responses=Object.fromEntries(m.exam.map(q=>[q.id,q.answers[0]]));for(const [q,v] of Object.entries(responses))assert(p.set(m.id,'exam',q,v,g));const grade=gradeExam(m.exam,responses,m);assert.equal(grade.total,100);assert(p.finishExam(m.id,grade,{generation:g}));assert(!p.finishExam(m.id,grade,{generation:g}));return true;});assert(completed.result);const detail=await db.readModule(m.id);assert(detail.proof);assert.equal(Object.keys(detail.history).length,1);count++;
 }
}
assert.equal(count,24);const saved=await db.snapshot();assert.equal(JSON.parse(saved.data['lingua-pilot-v1']).earned.length,24);await db.reset();await db.restore(saved.data);assert.deepEqual(JSON.parse((await db.snapshot()).data['lingua-pilot-v1']),JSON.parse(saved.data['lingua-pilot-v1']));
console.log('D.1 transactions simulées : 24 examens de référence réussis, 24 preuves et récompenses uniques, restauration exacte.');
