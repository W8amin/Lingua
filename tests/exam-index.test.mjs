import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {officialModules} from '../content/official-exams.js';
import {blocks} from '../content/cumulative-exams.js';
import {entries} from '../content/enriched-manifest.js';
import {examIndex} from '../scripts/generated/exam-index.js';
import {examIndex as runtimeIndex} from '../src/services/exam-index.generated.js';
import {examMetadataIds,knownExamQuestion,knownExamReward} from '../src/services/exam-metadata.js';
import {buildExamIndex,renderExamIndex,outputPath,runtimeOutputPath} from '../scripts/build-exam-index.mjs';
import {examIds,questionKnown,valid,validExamState} from '../src/services/storage.js';
import {accessible,blockAccessible,completionKey} from '../src/services/pilot-progression.js';

const references=new Map([...Object.entries(officialModules),...Object.values(blocks).map(b=>[b.id,b])]);
const allRewards=Object.values(examIndex).map(r=>r.rewardKey);
const state=earned=>({earned:()=>new Set(earned)});
const inputs=()=>structuredClone({modules:officialModules,cumulative:blocks,catalog:entries});
const first='pt-BR-A1-1';

// Comparaison avec les chemins réellement utilisés par le stockage et la progression.
test('inventaire officiel et 1 080 identifiants inchangés',()=>{
 assert.equal(references.size,24);
 assert.equal(Object.keys(officialModules).length,20);
 assert.equal(Object.keys(blocks).length,4);
 assert.deepEqual(Object.keys(examIndex),[...examIds]);
 assert.equal(Object.values(examIndex).reduce((n,r)=>n+r.questionIds.length,0),1080);
 for(const [id,reference] of references){
  const row=examIndex[id];
  assert.deepEqual(row.questionIds,reference.exam.map(q=>q.id));
  assert.equal(row.language,reference.language);
  assert.equal(row.level,reference.level);
  assert.equal(row.kind,Object.hasOwn(officialModules,id)?'module':'block');
  for(const q of row.questionIds)assert.equal(questionKnown(id,q),true);
 }
});

test('parité des questions connues, y compris les identifiants partagés et inconnus',()=>{
 const questions=new Set([...references.values()].flatMap(r=>r.exam.map(q=>q.id)));
 questions.add('unknown');questions.add('__proto__');questions.add('constructor');
 for(const id of [...references.keys(),'unknown','__proto__','constructor']){
  const reference=references.get(id);
  for(const q of questions)
   assert.equal(reference?.exam.some(a=>a.id===q)??false,questionKnown(id,q),id+' / '+q);
 }
});

test('récompenses et prérequis identiques aux règles de progression actives',()=>{
 assert.equal(new Set(allRewards).size,24);
 for(const [id,row] of Object.entries(examIndex)){
  const actual=earned=>row.kind==='block'?blockAccessible(state(earned),row.language):accessible(state(earned),id);
  const indexed=earned=>row.requiredRewards.every(r=>earned.includes(r));
  assert.equal(row.rewardKey,row.kind==='block'?`official:block:${row.language}:A1:1:v1`:completionKey(id));
  // Vérifie chaque combinaison de prérequis, avec et sans récompenses non pertinentes.
  for(let mask=0;mask<2**row.requiredRewards.length;mask++){
   const earned=row.requiredRewards.filter((_,i)=>mask&(1<<i));
   for(const values of [earned,[...earned,...allRewards.filter(r=>!row.requiredRewards.includes(r))]])
    assert.equal(indexed(values),actual(values),id+' / '+values.join(','));
  }
 }
});

test('métadonnées minimales, tableau immuable et empreintes exactes',()=>{
 const keys=['kind','language','level','questionIds','rewardKey','requiredRewards','referenceSha256'].sort();
 assert(Object.isFrozen(examIndex));
 assert.equal(Object.getPrototypeOf(examIndex),null);
 assert.equal(examIndex.__proto__,undefined);
 assert.equal(examIndex.constructor,undefined);
 for(const [id,reference] of references){
  const row=examIndex[id];
  assert.deepEqual(Object.keys(row).sort(),keys);
  assert(Object.isFrozen(row)&&Object.isFrozen(row.questionIds)&&Object.isFrozen(row.requiredRewards));
  assert.equal(row.referenceSha256,createHash('sha256').update(JSON.stringify(reference)).digest('hex'));
 }
 // Le module généré ne dépend ni de la banque ni de Node au moment de son import.
 assert.doesNotMatch(readFileSync(outputPath,'utf8'),/^import\s/m);
});

test('génération déterministe et index sur disque à jour',()=>{
 const fresh=buildExamIndex();
 assert.deepEqual(fresh,examIndex);
 assert.equal(renderExamIndex(fresh),readFileSync(outputPath,'utf8'));
 assert.equal(readFileSync(runtimeOutputPath,'utf8'),readFileSync(outputPath,'utf8'));
 assert.deepEqual(runtimeIndex,examIndex);
 assert.equal(renderExamIndex(fresh),renderExamIndex(buildExamIndex()));
});

test('une correction modifiée change l’empreinte même si les identifiants restent inchangés',()=>{
 const changed=inputs();
 changed.modules[first].exam[0].answers=['réponse de test différente'];
 const fresh=buildExamIndex(changed);
 assert.deepEqual(fresh[first].questionIds,examIndex[first].questionIds);
 assert.notEqual(fresh[first].referenceSha256,examIndex[first].referenceSha256);
 assert.notEqual(renderExamIndex(fresh),readFileSync(outputPath,'utf8'));
});

for(const [name,mutate] of [
 ['module absent',s=>delete s.modules[first]],
 ['module supplémentaire',s=>s.modules['pt-BR-A1-6']=s.modules[first]],
 ['identité divergente',s=>s.modules[first].id='es-A1-1'],
 ['langue divergente',s=>s.modules[first].language='es'],
 ['niveau divergent',s=>s.modules[first].level='B1'],
 ['question dupliquée',s=>s.modules[first].exam.push(s.modules[first].exam[0])],
 ['question sans identifiant',s=>delete s.modules[first].exam[0].id],
 ['identifiant blanc',s=>s.modules[first].exam[0].id=' '],
 ['examen vide',s=>s.modules[first].exam=[]],
 ['bilan absent',s=>delete s.cumulative['pt-BR']],
 ['bilan supplémentaire',s=>s.cumulative.fr=s.cumulative['pt-BR']],
 ['identité de bilan divergente',s=>s.cumulative['pt-BR'].id=first],
 ['question dupliquée dans un bilan',s=>s.cumulative['pt-BR'].exam[1].id=s.cumulative['pt-BR'].exam[0].id],
 ['manifeste dupliqué',s=>s.catalog.push(s.catalog[0])],
 ['prérequis incohérent',s=>s.catalog.find(e=>e.id==='pt-BR-A1-2').prerequisite='es-A1-1']
])test('refus : '+name,()=>{
 const source=inputs();mutate(source);
 assert.throws(()=>buildExamIndex(source));
});

// Les entrées invalides sont refusées par le véritable chemin de validation du stockage.
test('parité des brouillons et des récompenses historiques pour les 24 examens',()=>{
 assert.deepEqual(examMetadataIds,[...references.keys()]);
 assert.equal(questionKnown,knownExamQuestion);
 const key=(...parts)=>JSON.stringify(parts);
 const save=(answers,earned=[],legacyRewards=[])=>JSON.stringify({schema:1,answers,earned,legacyRewards});
 for(const [id,reference] of references){
  const block=Object.hasOwn(officialModules,id)===false;
  const reward=block?`official:block:${reference.language}:A1:1:v1`:completionKey(id);
  assert(knownExamReward(reward));
  assert(valid('lingua-pilot-v1',save({},[],[reward])));
  // Un identifiant de récompense connu n'est jamais une preuve de réussite.
  assert(!valid('lingua-pilot-v1',save({},[reward])));
  for(const q of reference.exam){
   const answers={[key(id,'exam',q.id)]:'brouillon',[key(id,'exam-state','focus')]:q.id};
   assert(validExamState(answers),id+' / '+q.id);
   assert(valid('lingua-pilot-v1',save(answers)),id+' / '+q.id);
  }
  for(const q of ['unknown','__proto__','constructor']){
   assert(!validExamState({[key(id,'exam',q)]:'brouillon'}));
   assert(!validExamState({[key(id,'exam-state','focus')]:q}));
  }
 }
 for(const reward of ['official:unknown:v1','official:constructor:v1','official:block:xx:A1:1:v1']){
  assert(!knownExamReward(reward));
  assert(!valid('lingua-pilot-v1',save({},[reward])));
  assert(!valid('lingua-pilot-v1',save({},[],[reward])));
 }
 assert(!validExamState({[key('global','exam-session','active')]:'unknown'}));
});
