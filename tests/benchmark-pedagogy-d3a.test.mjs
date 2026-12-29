import test from 'node:test';
import assert from 'node:assert/strict';
import {buildWorkloads,measure} from '../scripts/benchmark-pedagogy-d3a.mjs';

// Le benchmark mesure de vrais résultats, pas un corpus vide ni des scores fictifs.
test('D3A : corpus complet, matrice et résultats déterministes',async()=>{
 const {jobs,corpus}=await buildWorkloads();
 assert.equal(corpus.modules.length,20);
 assert.equal(corpus.exams.length,24);
 assert.equal(new Set(corpus.modules.map(id=>id.split('-A1-')[0])).size,4);
 assert(corpus.lessons>20&&corpus.practiceCases>100&&corpus.officialQuestions>24);
 assert.match(corpus.inputSha256,/^[a-f0-9]{64}$/);
 assert.deepEqual(jobs.map(j=>j.id),['module-load-validate','vocabulary-generation','practice-correction','exam-grading','official-grading-warm','proof-replay','proof-verification-warm','progression-navigation','lesson-text-preparation']);
 for(const job of jobs){
  assert(Number.isInteger(job.units)&&job.units>0);
  const a=await measure(job,2,1),b=await measure(job,1,1);
  assert.equal(a.resultSha256,b.resultSha256,job.id);
  assert.equal(a.samplesMs.length,2);
  assert(a.minMs<=a.medianMs&&a.medianMs<=a.maxMs);
 }
 const grading=jobs.find(j=>j.id==='exam-grading').run();
 for(let i=0;i<grading.length;i+=4){
  assert.equal(grading[i].total,100);assert.equal(grading[i].passed,true);
  assert.equal(grading[i+1].passed,false);assert.equal(grading[i+3].status,'incomplete');
 }
 assert((await jobs.find(j=>j.id==='proof-verification-warm').run()).every(status=>status==='verified'));
});

// Une divergence doit faire échouer le diagnostic, sans seuil de temps arbitraire.
test('D3A : détecte une dérive de résultats',async()=>{
 let counter=0;
 await assert.rejects(measure({id:'negative',units:1,unit:'cas',iterations:1,run:()=>++counter},1,1),{name:'AssertionError'});
});
