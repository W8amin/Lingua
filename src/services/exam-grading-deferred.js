import {createExamChunkLoader} from './exam-chunk-loader.js';
import {examMetadata,metadataPrerequisitesMet} from './exam-metadata.js';
import {gradeExam} from './pilot-exam.js';

// Le référentiel est immuable et contrôlé par le chargeur ; aucune note fournie par l'écran n'est utilisée.
function gradeReference(module,meta,responses){
 const result=gradeExam(module.exam,responses,module);
 if(result.status!=='graded')return null;
 const questions=new Map(module.exam.map(q=>[q.id,q]));
 const snapshot=result.details.map(d=>({section:questions.get(d.id).section,prompt:questions.get(d.id).prompt,response:responses[d.id],status:d.status,fraction:d.fraction,answers:d.answers,explanation:d.explanation}));
 return {result,snapshot,reward:meta.rewardKey};
}
const capture=(meta,readAnswer)=>Object.fromEntries(meta.questionIds.map(q=>[q,readAnswer(q)]));

// Charge avant la transaction ; la correction reste synchrone sur les réponses de la transaction.
const load=createExamChunkLoader(),prepared=new Map();
export async function prepareOfficialExam(id){
 const ref=await load(id);
 prepared.set(id,ref);
 return ref;
}
export function gradePreparedOfficialExam(id,earned,readAnswer){
 const meta=examMetadata(id),ref=prepared.get(id);
 if(!meta||!ref||!metadataPrerequisitesMet(id,new Set(earned)))return null;
 return gradeReference(ref,meta,capture(meta,readAnswer));
}

// API asynchrone utilisée par les outils : mêmes règles, capture avant toute attente.
export function createDeferredOfficialGrader(){
 const load=createExamChunkLoader();
 return async function deferredOfficialGrade(id,earned,readAnswer){
  const meta=examMetadata(id);
  if(!meta||!metadataPrerequisitesMet(id,new Set(earned)))return null;
  const responses=capture(meta,readAnswer);
  return gradeReference(await load(id),meta,responses);
 };
}
