export const weights=Object.freeze({vocabulary:20,grammar:20,reading:20,writing:15,listening:10,speaking:15});
import {routeCorrection} from './correction-router.js';
export function validateExam(exam){if(!Array.isArray(exam)||new Set(exam.map(a=>a.id)).size!==exam.length)throw Error('Examen invalide');for(const s of Object.keys(weights)){const items=exam.filter(a=>a.section===s);if(!items.length||items.some(a=>['writing','speaking'].includes(s)?a.kind!=='open':a.kind==='open'))throw Error('Compétence invalide');}if(exam.some(a=>!Object.hasOwn(weights,a.section)))throw Error('Section inconnue');return exam;}
export function gradeExam(exam,responses,module={}){
 validateExam(exam);
 const missing=exam.filter(a=>typeof responses[a.id]!=='string'||!/[\p{L}\p{N}]/u.test(responses[a.id])).map(a=>a.id);
 if(missing.length)return {status:'incomplete',missing};
 const scores={},details=[];let evaluatedMax=0;
 for(const [section,weight] of Object.entries(weights)){
  const items=exam.filter(a=>a.section===section);
  if(items[0].kind==='open'){
   scores[section]=null;
   for(const a of items)details.push({id:a.id,...routeCorrection(a,responses[a.id],module,'exam'),status:'pending-review',reference:a.reference,response:responses[a.id]});
   continue;
  }
  let sum=0;
  for(const a of items){const r=routeCorrection(a,responses[a.id],module,'exam');sum+=Number(r.status==='correct');details.push({id:a.id,...r,answers:a.answers});}
  scores[section]=weight*sum/items.length;evaluatedMax+=weight;
 }
 const evaluatedTotal=Object.values(scores).reduce((a,b)=>a+(b??0),0);
 return {status:'pending-review',scores,evaluatedTotal,evaluatedMax,total:null,passed:null,details};
}
