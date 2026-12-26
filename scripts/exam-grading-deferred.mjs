import {createExamChunkLoader} from './exam-chunk-loader.mjs';
import {examMetadata,metadataPrerequisitesMet} from './exam-metadata.mjs';
import {gradeExam} from '../src/services/pilot-exam.js';

// Prototype isolé : les récompenses doivent provenir du stockage déjà vérifié.
// Aucun résultat fourni par l'interface ni référentiel fourni par l'appelant n'est accepté.
export function createDeferredOfficialGrader(){
 const load=createExamChunkLoader();
 return async function deferredOfficialGrade(id,earned,readAnswer){
  const meta=examMetadata(id);
  const rewards=new Set(earned);
  if(!meta||!metadataPrerequisitesMet(id,rewards))return null;
  // Capture les réponses avant toute attente réseau ; le futur appelant devra
  // contrôler la génération et la révision de la session avant de persister la note.
  const responses=Object.fromEntries(meta.questionIds.map(q=>[q,readAnswer(q)]));
  const module=await load(id);
  const result=gradeExam(module.exam,responses,module);
  if(result.status!=='graded')return null;
  const questions=new Map(module.exam.map(q=>[q.id,q]));
  const snapshot=result.details.map(d=>({section:questions.get(d.id).section,prompt:questions.get(d.id).prompt,response:responses[d.id],status:d.status,fraction:d.fraction,answers:d.answers,explanation:d.explanation}));
  return {result,snapshot,reward:meta.rewardKey};
 };
}
