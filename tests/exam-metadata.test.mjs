import assert from 'node:assert/strict';
import {test} from 'node:test';
import {examMetadataIds,examMetadata,knownExamQuestion,knownExamReward,metadataPrerequisitesMet} from '../scripts/exam-metadata.mjs';
import {officialModules} from '../content/official-exams.js';
import {blocks} from '../content/cumulative-exams.js';
import {accessible,blockAccessible,completionKey} from '../src/services/pilot-progression.js';
import {examIds,questionKnown} from '../src/services/storage.js';
const references=[...Object.values(officialModules),...Object.values(blocks)];
test('Inventaire exact et immuable',()=>{
 assert.deepEqual([...examMetadataIds].sort(),[...examIds].sort());
 assert(Object.isFrozen(examMetadataIds));
});
for(const ref of references)test(`Parité des métadonnées : ${ref.id}`,()=>{
 const meta=examMetadata(ref.id),block=Object.values(blocks).includes(ref);
 assert.equal(meta.language,ref.language);assert.equal(meta.level,ref.level);
 assert.equal(meta.rewardKey,block?`official:block:${ref.language}:A1:1:v1`:completionKey(ref.id));
 assert(knownExamReward(meta.rewardKey));assert(Object.isFrozen(meta));
 for(const q of ref.exam)assert.equal(knownExamQuestion(ref.id,q.id),questionKnown(ref.id,q.id));
 assert.equal(knownExamQuestion(ref.id,'!unknown'),false);
 // Toutes les combinaisons des prérequis directs, avec une récompense étrangère.
 for(let mask=0;mask<2**meta.requiredRewards.length;mask++){
  const earned=new Set(meta.requiredRewards.filter((_,i)=>mask&(1<<i)));earned.add('unrelated');
  const store={earned:()=>earned};
  assert.equal(metadataPrerequisitesMet(ref.id,earned),block?blockAccessible(store,ref.language):accessible(store,ref.id));
 }
});
test('Identifiants inconnus et entrées malformées refusés',()=>{
 for(const id of ['__proto__','constructor','toString','unknown',null,{},1]){
  assert.equal(examMetadata(id),null);assert.equal(knownExamQuestion(id,'exam-v1'),false);assert.equal(metadataPrerequisitesMet(id,new Set()),false);
 }
 assert.equal(knownExamReward('official:unknown:v1'),false);
 assert.equal(metadataPrerequisitesMet(examMetadataIds[0],null),false);
});
