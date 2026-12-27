import {legacyExamReference} from './exam-reference-legacy.js';
import {examMetadata,metadataPrerequisitesMet} from './exam-metadata.js';
import {gradeExam} from './pilot-exam.js';
// Recalcule la note depuis les réponses persistées et le référentiel officiel, jamais depuis le résultat fourni par l'interface.
export function officialGrade(id,earned,readAnswer){
 const meta=examMetadata(id),module=legacyExamReference(id);
 if(!module||!meta||!metadataPrerequisitesMet(id,new Set(earned)))return null;
 const responses=Object.fromEntries(module.exam.map(q=>[q.id,readAnswer(q.id)]));
 const result=gradeExam(module.exam,responses,module);
 if(result.status!=='graded')return null;
 const snapshot=result.details.map(d=>({section:module.exam.find(q=>q.id===d.id).section,prompt:module.exam.find(q=>q.id===d.id).prompt,response:responses[d.id],status:d.status,fraction:d.fraction,answers:d.answers,explanation:d.explanation}));
 return {result,snapshot,reward:meta.rewardKey};
}
