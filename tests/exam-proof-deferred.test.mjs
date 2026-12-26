import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDeferredProofVerifier} from '../scripts/exam-proof-deferred.mjs';
import {officialGrade} from '../src/services/official-grading.js';
import {validHistory} from '../src/services/storage.js';
import {examMetadataIds,examMetadata} from '../scripts/exam-metadata.mjs';
import {officialModules} from '../content/official-exams.js';
import {blocks} from '../content/cumulative-exams.js';
const refs={...officialModules,...Object.fromEntries(Object.values(blocks).map(b=>[b.id,b]))};
const verify=createDeferredProofVerifier();
for(const id of examMetadataIds)test(`Preuves historiques ${id}`,async()=>{
 for(const correct of [true,false]){
  const ref=refs[id],answers=Object.fromEntries(ref.exam.map(q=>[q.id,correct?q.answers[0]:'zzzzwrong']));
  const {result,snapshot}=officialGrade(id,examMetadata(id).requiredRewards,q=>answers[q]);
  const row={at:'2026-01-01T00:00:00Z',passed:result.passed,total:result.total,scores:result.scores,snapshot,proofVersion:1,referenceVersion:'v1'};
  assert(validHistory(JSON.stringify([row]),id));
  assert.equal(await verify(id,JSON.stringify(row)),row.passed?'verified':'failed');
  const legacy=structuredClone(row);delete legacy.proofVersion;delete legacy.referenceVersion;legacy.snapshot.forEach(x=>delete x.section);
  assert(validHistory(JSON.stringify([legacy]),id));assert.equal(await verify(id,JSON.stringify(legacy)),row.passed?'verified':'failed');
  delete legacy.snapshot;assert.equal(await verify(id,JSON.stringify(legacy)),'informational');
  for(const field of ['prompt','response','explanation','fraction','answers','section']){
   const bad=structuredClone(row);bad.snapshot[0][field]=null;
   assert.equal(validHistory(JSON.stringify([bad]),id),false);assert.equal(await verify(id,JSON.stringify(bad)),'invalid');
  }
  assert.equal(await verify(id,JSON.stringify(row)),row.passed?'verified':'failed');
 }
});
test('Entrées invalides',async()=>{for(const id of ['__proto__','constructor','../x',null])assert.equal(await verify(id,'{}'),'invalid');for(const s of ['null','{','{}',null])assert.equal(await verify(examMetadataIds[0],s),'invalid');});
test('Référentiel temporairement indisponible : aucune validation mémorisée',async()=>{
 const id=examMetadataIds[0],ref=refs[id],answers=Object.fromEntries(ref.exam.map(q=>[q.id,q.answers[0]]));
 const {result,snapshot}=officialGrade(id,examMetadata(id).requiredRewards,q=>answers[q]);
 const row=JSON.stringify({at:'2026-01-01T00:00:00Z',passed:result.passed,total:result.total,scores:result.scores,snapshot,proofVersion:1,referenceVersion:'v1'});
 const check=createDeferredProofVerifier(),descriptor=Object.getOwnPropertyDescriptor(globalThis,'crypto');
 try{Object.defineProperty(globalThis,'crypto',{configurable:true,value:{subtle:{digest:async()=>{throw Error('indisponible');}}}});assert.equal(await check(id,row),'unavailable');}finally{Object.defineProperty(globalThis,'crypto',descriptor);}
 assert.equal(await check(id,row),result.passed?'verified':'failed');
});

test('Dates distinctes : correction en cache, sans accepter une date ou une preuve altérée',async()=>{
 const id=examMetadataIds[0],ref=refs[id],answers=Object.fromEntries(ref.exam.map(q=>[q.id,q.answers[0]]));
 const {result,snapshot}=officialGrade(id,examMetadata(id).requiredRewards,q=>answers[q]);
 const row={at:'2026-01-01T00:00:00Z',passed:result.passed,total:result.total,scores:result.scores,snapshot,proofVersion:1,referenceVersion:'v1'};
 const check=createDeferredProofVerifier(),expected=row.passed?'verified':'failed';
 const rows=Array.from({length:100},(_,i)=>({...row,at:new Date(1700000000000+i*1000).toISOString()}));
 assert(validHistory(JSON.stringify(rows),id));
 for(const item of rows)assert.equal(await check(id,JSON.stringify(item)),expected);
 for(const item of [{...row,at:'date invalide'},{...row,referenceVersion:'v2'},{...row,snapshot:[{...row.snapshot[0],response:'réponse altérée'},...row.snapshot.slice(1)]}]){
  assert.equal(validHistory(JSON.stringify([item]),id),false);
  assert.equal(await check(id,JSON.stringify(item)),'invalid');
 }
 assert.equal(await check(id,JSON.stringify({...row,at:'2026-02-01T00:00:00Z'})),expected);
});
