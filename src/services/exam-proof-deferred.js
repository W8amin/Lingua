import {createExamChunkLoader} from './exam-chunk-loader.js';
import {examMetadata} from './exam-metadata.js';
import {weights,gradeExam} from './pilot-exam.js';

// Une note historique seule reste informative ; elle ne débloque jamais un module.
function validShape(r){
 return !!r&&typeof r.at==='string'&&Number.isFinite(Date.parse(r.at))&&typeof r.passed==='boolean'&&Number.isFinite(r.total)&&r.total>=0&&r.total<=100&&r.scores&&Object.keys(r.scores).length===6&&Object.entries(weights).every(([k,w])=>Number.isFinite(r.scores[k])&&r.scores[k]>=0&&r.scores[k]<=w)&&Math.abs(Object.values(r.scores).reduce((a,b)=>a+b,0)-r.total)<1e-8&&(r.proofVersion===undefined||r.proofVersion===1&&r.referenceVersion==='v1'&&Array.isArray(r.snapshot))&&r.passed===(r.total>=80&&Object.entries(weights).every(([k,w])=>r.scores[k]>=w*(k==='grammar'?.75:.6)));
}
// Rejoue exactement la correction historique avec le référentiel vérifié.
function replay(module,r){
 const rows=r.snapshot,ordered=Object.keys(weights).flatMap(k=>module.exam.filter(q=>q.section===k));
 if(!Array.isArray(rows)||rows.length!==ordered.length||rows.some((x,i)=>!x||x.prompt!==ordered[i].prompt||typeof x.response!=='string'))return false;
 const result=gradeExam(module.exam,Object.fromEntries(ordered.map((q,i)=>[q.id,rows[i].response])),module);
 return result.status==='graded'&&result.total===r.total&&result.passed===r.passed&&Object.keys(weights).every(k=>result.scores[k]===r.scores[k])&&result.details.every((d,i)=>{const x=rows[i];return (r.proofVersion===undefined?x.section===undefined||x.section===ordered[i].section:x.section===ordered[i].section)&&x.status===d.status&&x.fraction===d.fraction&&x.explanation===d.explanation&&JSON.stringify(x.answers)===JSON.stringify(d.answers);});
}
// Vérification isolée : aucune écriture ni attribution de récompense. Une erreur de
// chargement reste indéterminée et ne doit jamais provoquer une migration destructive.
export function createDeferredProofVerifier(){
 const load=createExamChunkLoader(),cache=new Map();
 return async function verify(id,serialized){
  if(!examMetadata(id)||typeof serialized!=='string')return 'invalid';
  let r;try{r=JSON.parse(serialized);if(!validShape(r))return 'invalid';}catch{return 'invalid';}
  if(r.snapshot===undefined)return 'informational';
  // La date a déjà été contrôlée ; seule la correction exacte détermine le rejeu.
  const {at,...correction}=r;const key=JSON.stringify([id,correction]);if(cache.has(key))return cache.get(key);
  let module;try{module=await load(id);}catch{return 'unavailable';}
  let status;try{status=replay(module,r)?(r.passed?'verified':'failed'):'invalid';}catch{return 'invalid';}
  // Cache borné par correction exacte, uniquement après chargement réussi.
  if(cache.size>=128)cache.delete(cache.keys().next().value);cache.set(key,status);return status;
 };
}
