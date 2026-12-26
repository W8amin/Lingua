import assert from 'node:assert/strict';
import {createRuntimeStorage} from '../src/services/runtime-storage.js';
import {pilotStorage,pilotReader} from '../src/services/pilot-storage.js';
import {idbDouble} from './idb-double.js';
import {localStorageDouble} from './local-storage-double.js';
import {officialModules} from '../content/official-exams.js';
import {blocks} from '../content/cumulative-exams.js';
import {gradeExam} from '../src/services/pilot-exam.js';
import {prepareOfficialExam} from '../src/services/exam-grading-deferred.js';
const runtime=createRuntimeStorage(localStorageDouble(),idbDouble(),'/Lingua-dev/',{request:async(n,o,fn)=>fn({name:n})});
await runtime.initialize();
const view=pilotReader(()=>runtime.readPilot()),access=tx=>pilotStorage(tx,'/Lingua/',undefined,{requirePreparedExam:true});let count=0;
// Chaque examen emprunte l'adaptateur des écrans : ouverture, réponse ciblée, notation et commit.
for(const lang of ['pt-BR','es','en','ja']){
 const modules=[...Object.values(officialModules).filter(m=>m.id.startsWith(lang+'-A1-')),blocks[lang]];
 for(const m of modules){
  const ref=await prepareOfficialExam(m.id);assert.deepEqual(ref,m);
  assert(await runtime.withPilotWrite(tx=>access(tx).beginExam(m.id)));
  const g=view.examGeneration(m.id),first=m.exam[0];
  await runtime.saveExamDraft(m.id,'exam',first.id,first.answers[0],g);
  assert.equal(view.get(m.id,'exam',first.id),first.answers[0]);
  const result=await runtime.withPilotWrite(tx=>{const p=access(tx),responses=Object.fromEntries(m.exam.map(q=>[q.id,q.answers[0]]));for(const q of m.exam.slice(1))assert(p.set(m.id,'exam',q.id,responses[q.id],g));const grade=gradeExam(ref.exam,responses,ref);assert.equal(grade.total,100);assert(p.finishExam(m.id,grade,{generation:g}));assert(!p.finishExam(m.id,grade,{generation:g}));return true;});
  assert(result);assert(view.earned().has(m===blocks[lang]?'official:block:'+lang+':A1:1:v1':'official:'+m.id+':v1'));assert.equal(view.history(m.id).length,1);count++;
 }
}
assert.equal(count,24);const saved=await runtime.snapshotFresh();assert.equal(view.earned().size,24);assert.equal(Object.keys(JSON.parse(saved['lingua-pilot-v1']).successProofs).length,24);await runtime.reset();await runtime.restore(saved);assert.deepEqual(JSON.parse((await runtime.snapshotFresh())['lingua-pilot-v1']),JSON.parse(saved['lingua-pilot-v1']));
console.log('Runtime develop (double Node) : 24/24 examens à 100, réponse ciblée par examen, 24 preuves et récompenses uniques, restauration exacte.');
