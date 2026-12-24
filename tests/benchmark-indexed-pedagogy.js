import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {officialModules} from '../content/official-exams.js';
import {gradeExam} from '../src/services/pilot-exam.js';
import {createIndexedPedagogy} from '../src/services/indexed-pedagogy.js';
import {idbDouble} from './idb-double.js';
// Charge lourde réelle en structure et réponses, stockage simulé : mesure les requêtes logiques, pas les temps navigateur.
for(const n of [100,500,1000]){
 const answers={};let remaining=n;
 for(const [id,m] of Object.entries(officialModules)){
  if(!remaining)break;const responses=Object.fromEntries(m.exam.map(q=>[q.id,'zzzzwrong'])),r=gradeExam(m.exam,responses,m);assert.equal(r.status,'graded');assert(!r.passed);
  const snapshot=r.details.map(d=>{const q=m.exam.find(q=>q.id===d.id);return {section:q.section,prompt:q.prompt,response:responses[q.id],status:d.status,fraction:d.fraction,answers:d.answers,explanation:d.explanation}});
  const count=Math.min(100,remaining);answers[JSON.stringify([id,'history','attempts'])]=JSON.stringify(Array.from({length:count},(_,i)=>({at:new Date(1700000000000+i*1000).toISOString(),passed:r.passed,total:r.total,scores:r.scores,snapshot,proofVersion:1,referenceVersion:'v1'})));remaining-=count;
 }
 assert.equal(remaining,0);const original=JSON.stringify({schema:1,answers,earned:[]}),idb=idbDouble(),store=createIndexedPedagogy({getItem:k=>k==='lingua-pilot-v1'?original:null},idb,'/Lingua/');
 const t=performance.now();await store.initialize();const migrateMs=performance.now()-t;
 const before={...idb.reads};await store.setPractice('synthetic-518','practice','fixture','réponse');const pointReads=idb.reads.point-before.point,bulkReads=idb.reads.bulk-before.bulk;assert.equal(bulkReads,0);assert.equal(pointReads,4);
 const moduleBefore={...idb.reads};const result=await store.readModule('synthetic-518',{includeHistory:false});assert.equal(Object.values(result.answers)[0],'réponse');assert.equal(idb.reads.bulk,moduleBefore.bulk);const readPoints=idb.reads.point-moduleBefore.point;
 const data=JSON.parse((await store.snapshot()).data['lingua-pilot-v1']);for(const [k,v] of Object.entries(answers))assert.equal(data.answers[k],v);
 console.log(JSON.stringify({n,bytes:Buffer.byteLength(original),pointReads,bulkReads,readPoints,migrateMsSimulated:Math.round(migrateMs)}));
}
