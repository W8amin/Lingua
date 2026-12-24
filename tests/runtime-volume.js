import assert from 'node:assert/strict';
import {officialModules} from '../content/official-exams.js';
import {gradeExam} from '../src/services/pilot-exam.js';
import {pilotStorage,pilotReader} from '../src/services/pilot-storage.js';
import {createRuntimeStorage} from '../src/services/runtime-storage.js';
import {idbDouble} from './idb-double.js';
import {localStorageDouble} from './local-storage-double.js';
// Import lourd simulé : 1 000 tentatives valides de référence et 7 clés critiques + préférences.
const answers={};let remaining=1000;
for(const [id,m] of Object.entries(officialModules)){
 if(!remaining)break;const responses=Object.fromEntries(m.exam.map(q=>[q.id,'zzzzwrong'])),r=gradeExam(m.exam,responses,m);assert.equal(r.status,'graded');assert(!r.passed);
 const snapshot=r.details.map(d=>{const q=m.exam.find(q=>q.id===d.id);return {section:q.section,prompt:q.prompt,response:responses[q.id],status:d.status,fraction:d.fraction,answers:d.answers,explanation:d.explanation}});
 const count=Math.min(100,remaining);answers[JSON.stringify([id,'history','attempts'])]=JSON.stringify(Array.from({length:count},(_,i)=>({at:new Date(1700000000000+i*1000).toISOString(),passed:r.passed,total:r.total,scores:r.scores,snapshot,proofVersion:1,referenceVersion:'v1'})));remaining-=count;
}
assert.equal(remaining,0);const data={'lingua-pilot-v1':JSON.stringify({schema:1,answers,earned:[]}),'lingua-review-v1':'{"schema":1,"items":{}}','lingua39progress':'{}','lingua23completed':'2','lingua28secrets':'[]','linguaCollectReview':'{}','lingua24study':'{}','lingua38appearance':'{"color":"blue"}'};
const idb=idbDouble(),runtime=createRuntimeStorage(localStorageDouble(),idb,'/Lingua-dev/',{request:async(n,o,fn)=>fn({name:n})});await runtime.initialize();await runtime.restore(data);const mid='pt-BR-A1-1';const view=pilotReader(()=>runtime.readPilot());assert.equal(view.history(mid).length,100);
const before=idb.reads.bulk;await runtime.savePractice(mid,'practice','large','olá');await runtime.recordReview(mid,{id:'fixture',section:'vocabulary',kind:'closed'},'incorrect');await runtime.setItemAsync('lingua38appearance','{"color":"green"}');assert.equal(idb.reads.bulk,before);
assert(await runtime.withPilotWrite(tx=>pilotStorage(tx,'/Lingua/').beginExam(mid)));const officialBefore=idb.reads.bulk,q=officialModules[mid].exam[0];await runtime.saveExamDraft(mid,'exam',q.id,'rascunho','0');assert.equal(idb.reads.bulk,officialBefore);assert.equal(view.get(mid,'exam',q.id),'rascunho');
const exported=await runtime.snapshotFresh();const exportedPilot=JSON.parse(exported['lingua-pilot-v1']);for(const [k,v] of Object.entries(answers))assert.equal(exportedPilot.answers[k],v);assert.equal(exported.lingua38appearance,'{"color":"green"}');
console.log(JSON.stringify({attempts:1000,bytes:Buffer.byteLength(data['lingua-pilot-v1']),bulkReadsPracticeReviewPreference:0,bulkReadsExamDraft:0,restoredHistories:Object.keys(answers).length,environment:'double Node, aucun quota natif certifié'}));
