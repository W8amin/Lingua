import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDeferredOfficialGrader} from '../scripts/exam-grading-deferred.mjs';
import {examMetadataIds,examMetadata} from '../scripts/exam-metadata.mjs';
import {officialGrade} from '../src/services/official-grading.js';
import {officialModules} from '../content/official-exams.js';
import {blocks} from '../content/cumulative-exams.js';
const refs={...officialModules,...Object.fromEntries(Object.values(blocks).map(b=>[b.id,b]))};
const grade=createDeferredOfficialGrader();
for(const id of examMetadataIds)test(`Parité intégrale ${id}`,async()=>{
 const meta=examMetadata(id),ref=refs[id],earned=meta.requiredRewards;
 for(const mode of ['correct','wrong','mixed','missing']){
  const answers=Object.fromEntries(ref.exam.map((q,i)=>[q.id,mode==='missing'&&i===0?undefined:mode==='wrong'||mode==='mixed'&&i%3===0?'zzzzwrong':q.answers[0]]));
  const read=q=>answers[q];
  assert.deepEqual(await grade(id,earned,read),officialGrade(id,earned,read),mode);
 }
 for(const reward of earned){const subset=earned.filter(r=>r!==reward);assert.equal(await grade(id,subset,()=>assert.fail('lecture interdite')),null);}
});
test('Identifiants inconnus',async()=>{for(const id of ['__proto__','constructor','../x',null])assert.equal(await grade(id,[],()=>assert.fail()),null);});
test('Capture avant attente asynchrone',async()=>{const id='en-A1-1',answers=Object.fromEntries(refs[id].exam.map(q=>[q.id,q.answers[0]]));const expected=officialGrade(id,[],q=>answers[q]);const pending=createDeferredOfficialGrader()(id,[],q=>answers[q]);for(const q of Object.keys(answers))answers[q]='wrong';assert.deepEqual(await pending,expected);});
