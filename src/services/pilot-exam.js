export const weights=Object.freeze({vocabulary:20,grammar:20,reading:20,writing:15,listening:10,speaking:15});
import {routeCorrection} from './correction-router.js';
/* Vérifie la structure des questions d’examen. */ export function validateExam(exam){if(!Array.isArray(exam)||new Set(exam.map(a=>a.id)).size!==exam.length)throw Error('Examen invalide');for(const s of Object.keys(weights)){const items=exam.filter(a=>a.section===s);if(!items.length||items.some(a=>!['text','listen'].includes(a.kind)&&!(['writing','speaking'].includes(s)&&a.kind==='open')))throw Error('Compétence invalide');}if(exam.some(a=>!Object.hasOwn(weights,a.section)))throw Error('Section inconnue');return exam;}
/* Calcule les notes pondérées et applique les seuils de réussite. */ export function gradeExam(exam,responses,module={}){
 validateExam(exam);
 const missing=exam.filter(a=>typeof responses[a.id]!=='string'||!/[\p{L}\p{N}]/u.test(responses[a.id])).map(a=>a.id);
 if(missing.length)return {status:'incomplete',missing};
 const scores={},details=[];let evaluatedMax=0;
 for(const [section,weight] of Object.entries(weights)){
  const items=exam.filter(a=>a.section===section);
  if(items.some(a=>a.kind==='open')){
   scores[section]=null;
   for(const a of items)details.push({id:a.id,...routeCorrection(a,responses[a.id],module,'exam'),status:'pending-review',reference:a.reference,response:responses[a.id]});
   continue;
  }
  let sum=0;
  for(const a of items){const r=routeCorrection(a,responses[a.id],module,'exam');sum+=r.status==='partial'?r.fraction:Number(r.status==='correct');details.push({id:a.id,...r,answers:a.answers});}
  scores[section]=weight*sum/items.length;evaluatedMax+=weight;
 }
 const evaluatedTotal=Object.values(scores).reduce((a,b)=>a+(b??0),0);
 const complete=evaluatedMax===100; const passed=complete?evaluatedTotal>=80&&Object.entries(weights).every(([s,w])=>scores[s]>=w*(s==='grammar'?0.75:0.6)):null;
 return {status:complete?'graded':'pending-review',scores,evaluatedTotal,evaluatedMax,total:complete?evaluatedTotal:null,passed,details};
}

/* Identifie les compétences à retravailler. */ export function revisionSkills(scores){const rows=Object.entries(weights).filter(([s])=>Number.isFinite(scores[s]));const low=rows.filter(([s,w])=>scores[s]<w*(s==='grammar'?.75:.6));return (low.length?low:rows.sort(([a,wa],[b,wb])=>(wb-scores[b])-(wa-scores[a])).slice(0,2)).map(([s])=>s);}
