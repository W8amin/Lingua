import {officialModules} from '../../content/official-exams.js';
import {blocks} from '../../content/cumulative-exams.js';
import {accessible,blockAccessible,completionKey} from './pilot-progression.js';
import {gradeExam} from './pilot-exam.js';
// Recalcule la note depuis les réponses persistées et le référentiel officiel, jamais depuis le résultat fourni par l'interface.
export function officialGrade(id,earned,readAnswer){
 const block=Object.values(blocks).find(m=>m.id===id);
 const module=block??(Object.hasOwn(officialModules,id)?officialModules[id]:null);
 const store={earned:()=>new Set(earned)};
 if(!module||!(block?blockAccessible(store,module.language):accessible(store,id)))return null;
 const responses=Object.fromEntries(module.exam.map(q=>[q.id,readAnswer(q.id)]));
 const result=gradeExam(module.exam,responses,module);
 if(result.status!=='graded')return null;
 const snapshot=result.details.map(d=>({section:module.exam.find(q=>q.id===d.id).section,prompt:module.exam.find(q=>q.id===d.id).prompt,response:responses[d.id],status:d.status,fraction:d.fraction,answers:d.answers,explanation:d.explanation}));
 return {result,snapshot,reward:block?`official:block:${module.language}:A1:1:v1`:completionKey(id)};
}
