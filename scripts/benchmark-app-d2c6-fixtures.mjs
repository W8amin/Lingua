import assert from 'node:assert/strict';
import {officialGrade} from '../src/services/official-grading.js';
import {officialModules} from '../content/official-exams.js';
import {blocks} from '../content/cumulative-exams.js';
import {gradeExam} from '../src/services/pilot-exam.js';
import {valid} from '../src/services/storage.js';
export const profiles={new:0,regular:5,advanced:24,intensive:24};
// Génère les réussites avec le moteur officiel, dans l'ordre des prérequis.
export function fixture(profile){
 assert(Object.hasOwn(profiles,profile));
 const state={schema:1,answers:{},earned:[],successProofs:{}};
 const exams=['pt-BR','es','en','ja'].flatMap(lang=>[...Object.values(officialModules).filter(m=>m.language===lang),blocks[lang]]);
 for(const m of exams.slice(0,profiles[profile])){
  const responses=Object.fromEntries(m.exam.map(q=>[q.id,q.answers[0]]));
  const {result,snapshot,reward}=officialGrade(m.id,state.earned,q=>responses[q]);assert.equal(result.total,100);assert(result.passed);
  const attempt={at:'2025-01-01T00:00:00.000Z',total:result.total,passed:result.passed,scores:result.scores,snapshot,proofVersion:1,referenceVersion:'v1'};
  state.answers[JSON.stringify([m.id,'history','attempts'])]=JSON.stringify([attempt]);state.successProofs[m.id]=attempt;state.earned.push(reward);
 }
 // Ajoute des échecs réellement corrigés, sans créer de récompenses ni dépasser 100 entrées par examen.
 if(profile==='intensive'){
  let remaining=976;
  for(const m of exams){if(!remaining)break;const key=JSON.stringify([m.id,'history','attempts']),rows=JSON.parse(state.answers[key]);
   const responses=Object.fromEntries(m.exam.map(q=>[q.id,'zzzzwrong'])),grade=gradeExam(m.exam,responses,m);assert(!grade.passed);
   const snapshot=grade.details.map(d=>{const q=m.exam.find(q=>q.id===d.id);return {section:q.section,prompt:q.prompt,response:responses[q.id],status:d.status,fraction:d.fraction,answers:d.answers,explanation:d.explanation};});
   const n=Math.min(99,remaining);for(let i=0;i<n;i++)rows.unshift({at:new Date(1700000000000-i*1000).toISOString(),passed:false,total:grade.total,scores:grade.scores,snapshot,proofVersion:1,referenceVersion:'v1'});
   state.answers[key]=JSON.stringify(rows);remaining-=n;
  }assert.equal(remaining,0);
 }
 const value=JSON.stringify(state);assert(valid('lingua-pilot-v1',value));return value;
}
// Compte les preuves et tentatives sans dépendre de l'ordre des clés JSON.
export function counts(value){const s=JSON.parse(value);return {rewards:s.earned.length,proofs:Object.keys(s.successProofs??{}).length,attempts:Object.entries(s.answers).filter(([k])=>JSON.parse(k)[1]==='history').reduce((n,[,v])=>n+JSON.parse(v).length,0)};}
