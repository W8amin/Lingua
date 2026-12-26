import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createExamChunkLoader} from '../scripts/exam-chunk-loader.mjs';
import {examIndex} from '../scripts/generated/exam-index.js';
import {officialModules} from '../content/official-exams.js';
import {blocks} from '../content/cumulative-exams.js';
const refs={...officialModules,...Object.fromEntries(Object.values(blocks).map(b=>[b.id,b]))};
const ids=Object.keys(examIndex),id=ids[0];
for(const key of ids)test(`Intégrité ${key}`,async()=>{
 const ref=await createExamChunkLoader()(key);
 assert.deepEqual(ref,refs[key]);
 assert.equal(createHash('sha256').update(JSON.stringify(ref)).digest('hex'),examIndex[key].referenceSha256);
 assert(Object.isFrozen(ref.exam[0]));
});
test('Chargement ciblé et concurrence',async()=>{let calls=[];const load=createExamChunkLoader(async key=>{calls.push(key);return {default:refs[key]};});assert.deepEqual(calls,[]);const [a,b]=await Promise.all([load(id),load(id)]);assert.equal(a,b);assert.deepEqual(calls,[id]);});
test('Identifiants inconnus refusés',async()=>{const load=createExamChunkLoader(()=>assert.fail());for(const key of ['../official-exams','__proto__','constructor',null])await assert.rejects(load(key));});
test('Nouvelle tentative après erreur',async()=>{let n=0;const load=createExamChunkLoader(()=>{if(++n===1)throw Error('réseau');return {default:refs[id]};});await assert.rejects(load(id));assert.deepEqual(await load(id),refs[id]);assert.equal(n,2);});
test('Référence incohérente refusée',async()=>{const load=createExamChunkLoader(()=>({default:{...refs[id],exam:[]}}));await assert.rejects(load(id));});

test('Réponse modifiée refusée',async()=>{const ref=structuredClone(refs[id]);ref.exam[0].answers=['altération'];await assert.rejects(createExamChunkLoader(()=>({default:ref}))(id),/Empreinte/);});

test('Les octets vérifiés sont ceux de la copie figée avant le digest',async()=>{
 const source=structuredClone(refs[id]),actual=globalThis.crypto,descriptor=Object.getOwnPropertyDescriptor(globalThis,'crypto');
 try{
  Object.defineProperty(globalThis,'crypto',{configurable:true,value:{subtle:{async digest(...args){
   // Simule une mutation de la référence pendant l'attente de cryptographie.
   source.exam[0].answers=['altération après capture'];
   return actual.subtle.digest(...args);
  }}}});
  const result=await createExamChunkLoader(()=>({default:source}))(id);
  assert.deepEqual(result,refs[id]);assert.notDeepEqual(result,source);assert(Object.isFrozen(result.exam[0].answers));
 }finally{Object.defineProperty(globalThis,'crypto',descriptor);}
});
