import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readdirSync,readFileSync} from 'node:fs';
import {legacyExamReference} from '../src/services/exam-reference-legacy.js';
import {examMetadataIds,examMetadata,knownExamQuestion,knownExamReward,metadataPrerequisitesMet,blockExamId} from '../scripts/exam-metadata.mjs';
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
  assert.equal(metadataPrerequisitesMet(ref.id,earned),block?[1,2,3,4,5].every(n=>earned.has(completionKey(ref.language+'-A1-'+n))):accessible(store,ref.id));
 }
});
test('Identifiants inconnus et entrées malformées refusés',()=>{
 for(const id of ['__proto__','constructor','toString','unknown',null,{},1]){
  assert.equal(examMetadata(id),null);assert.equal(knownExamQuestion(id,'exam-v1'),false);assert.equal(metadataPrerequisitesMet(id,new Set()),false);
 }
 assert.equal(knownExamReward('official:unknown:v1'),false);
 assert.equal(metadataPrerequisitesMet(examMetadataIds[0],null),false);
});

test('Adaptateur historique exact, bilan identifié sans questions',()=>{
 for(const ref of references)assert.equal(legacyExamReference(ref.id),ref);
 for(const language of ['pt-BR','es','en','ja']){
  assert.equal(blockExamId(language),blocks[language].id);
  for(let mask=0;mask<32;mask++){
   const earned=new Set([1,2,3,4,5].filter((_,i)=>mask&(1<<i)).map(n=>completionKey(language+'-A1-'+n)));
   assert.equal(blockAccessible({earned:()=>earned},language),mask===31);
  }
  assert.equal(blockExamId(language,'A2'),null);
  assert.equal(blockExamId(language,'A1',2),null);
 }
 for(const id of ['__proto__','constructor','unknown',null,{}]){
  assert.equal(blockExamId(id),null);assert.equal(legacyExamReference(id),null);
 }
});
test('Les banques historiques ne sont importées que par leur adaptateur',()=>{
 const consumers=readdirSync('src',{recursive:true}).filter(p=>p.endsWith('.js')).filter(p=>/from\s*['"][^'"]*\/(?:official-exams|cumulative-exams)\.js['"]/.test(readFileSync('src/'+p,'utf8')));
 assert.deepEqual(consumers,['services/exam-reference-legacy.js']);
});

// Un import dynamique de l'adaptateur historique est autorisé, jamais un import statique depuis les écrans.
test('Graphe protégé : aucun import statique des banques ni des façades historiques',async()=>{
 const {resolve,dirname,relative}=await import('node:path');
 const forbidden=/\/(?:official-exams|cumulative-exams|exam-reference-legacy|official-grading|page-runtime-legacy|storage|runtime-storage|indexed-pedagogy|pilot-storage|pilot-progression)\.js$/;
 for(const entry of ['src/exam-entry.js','src/app.js','src/pilot.js']){
  const seen=new Set();
  function visit(file){
   if(seen.has(file))return;seen.add(file);assert(!forbidden.test(file),relative(process.cwd(),file));
   for(const m of readFileSync(file,'utf8').matchAll(/(?:^|\n)\s*(?:import|export)\b[^;\n]*?\bfrom\s*['"](\.[^'"]+)['"]/g))visit(resolve(dirname(file),m[1]));
  }
  visit(resolve(entry));assert(seen.size>10);
 }
});
