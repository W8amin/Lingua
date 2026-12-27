import {mutationValidator} from './pilot-mutation-context.js';
import {metadataPrerequisitesMet} from './exam-metadata.js';
import {gradePreparedOfficialExam} from './exam-grading-deferred.js';
import {namespace} from './storage-environment.js';
import {answerKey,examIds,questionKnown} from './storage-validation.js';
export const pilotKey=path=>namespace(path)+'lingua-pilot-v1';
/* Gère les réponses, tentatives et récompenses locales. */ export function createPilotStorageCore(raw,path,onError=()=>{},{requirePreparedExam=false}={},legacy){
 // Le contexte IndexedDB vérifie les corrections après le callback, avant toute écriture.
 const validate=mutationValidator(raw)??legacy?.valid??(()=>false);
 const officialGrade=legacy?.officialGrade??(()=>null);
 const key=pilotKey(path),empty=()=>({schema:1,answers:{},earned:[]});
 /* Lit les données enregistrées. */ function read(){const saved=raw.getItem(key);if(saved===null)return empty();if(!validate('lingua-pilot-v1',saved))throw Error('Sauvegarde incompatible');return JSON.parse(saved)}
 /* Protège la lecture contre les données invalides. */ function safe(){try{return read()}catch(e){onError(e);return empty()}}
 /* Relit puis enregistre une modification du stockage. */ function change(fn){try{const state=read();if(!fn(state))return false;const serialized=JSON.stringify(state);if(!validate('lingua-pilot-v1',serialized))return false;raw.setItem(key,serialized);return true}catch(e){onError(e);return false}}
 const id=(m,k,a)=>JSON.stringify([m,k,a]);
 const token=(s,m)=>s.answers[id(m,'exam-state','generation')]||'0';
 const finished=(s,m)=>s.answers[id(m,'exam-state','finished')]==='1';
 /* Identifie la tentative active, indépendamment de la langue. */
 const active=s=>s.answers[id('global','exam-session','active')]||'';
 return {examStatus:m=>safe().answers[id(m,'exam-session','status')]||'running',/* Suspend ou reprend sans libérer le verrou global. */ setExamStatus(m,generation,status){return change(s=>{if(active(s)!==m||token(s,m)!==generation||!['running','paused'].includes(status))return false;s.answers[id(m,'exam-session','status')]=status;return true})},activeExam:()=>{try{return active(read())}catch(e){onError(e);return "!corrupt"}},beginExam(m){return change(s=>{if(!metadataPrerequisitesMet(m,new Set(s.earned)))return false;if(!examIds.has(m)||finished(s,m)||(active(s)&&active(s)!==m))return false;// Efface les anciens brouillons hors session avant un nouveau départ.
if(!active(s)){for(const k of Object.keys(s.answers)){const [mod,kind,a]=answerKey(k);if(mod===m&&(kind==='exam'||kind==='exam-session'||(kind==='exam-state'&&a!=='generation')))delete s.answers[k]}}
s.answers[id('global','exam-session','active')]=m;return true})},abandonExam(m,generation){return change(s=>{if(active(s)!==m||token(s,m)!==generation)return false;const next=String(Number(token(s,m))+1);for(const k of Object.keys(s.answers)){const parts=answerKey(k);if(parts[0]===m&&['exam','exam-state','exam-session'].includes(parts[1]))delete s.answers[k]}s.answers[id(m,'exam-state','generation')]=next;delete s.answers[id('global','exam-session','active')];return true})},examGeneration:m=>token(safe(),m),examFinished:m=>safe().answers[id(m,'exam-state','finished')]==='1',/* Efface les réponses de la tentative et renouvelle sa génération. */ resetExam(m,generation){return change(s=>{if(!examIds.has(m)||s.answers[id(m,'exam-session','status')]==='paused'||(active(s)&&active(s)!==m)||token(s,m)!==generation)return false;const next=String(Number(token(s,m))+1);for(const k of Object.keys(s.answers)){const parts=answerKey(k);if(parts[0]===m&&['exam','exam-state','exam-session'].includes(parts[1]))delete s.answers[k]}s.answers[id(m,'exam-state','generation')]=next;return true})},/* Enregistre la tentative terminée et sa récompense éventuelle. */ finishExam(m,r,options={}){if(r.status!=='graded'||!Number.isFinite(r.total)||typeof r.passed!=='boolean')return false;return change(s=>{const flag=id(m,'exam-state','finished');if(s.answers[id(m,'exam-session','status')]==='paused'||active(s)!==m||!examIds.has(m)||finished(s,m)||token(s,m)!==options.generation)return false;// Les prérequis, le score, la correction et la récompense proviennent du référentiel.
// En mode protégé, aucun repli sur la banque historique si le fragment n’a pas été vérifié.
const official=(requirePreparedExam||!legacy?gradePreparedOfficialExam:officialGrade)(m,s.earned,a=>s.answers[id(m,'exam',a)]);if(!official)return false;
const {result,snapshot,reward}=official;
if(r.total!==result.total||r.passed!==result.passed||Object.keys(result.scores).some(k=>r.scores?.[k]!==result.scores[k])||(options.reward!==undefined&&options.reward!==reward))return false;
const k=id(m,'history','attempts'),rows=JSON.parse(s.answers[k]||'[]');if(!Array.isArray(rows))return false;
const attempt={at:new Date().toISOString(),total:result.total,passed:result.passed,scores:result.scores,proofVersion:1,referenceVersion:'v1',snapshot};
// Préserve la première réussite vérifiable avant toute rotation de l’historique.
s.successProofs??={};const proof=rows.find(a=>a.passed&&Array.isArray(a.snapshot))||(attempt.passed?attempt:null);if(proof)s.successProofs[m]??=proof;rows.push(attempt);s.answers[k]=JSON.stringify(rows.slice(-100));s.answers[flag]='1';delete s.answers[id(m,'exam-session','status')];delete s.answers[id('global','exam-session','active')];if(result.passed&&!s.earned.includes(reward))s.earned.push(reward);return true})},get:(m,k,a)=>safe().answers[id(m,k,a)]??'',set(m,k,a,v,generation){return change(s=>{if(['exam','exam-state','exam-session'].includes(k)&&active(s)&&active(s)!==m)return false;if(k==='exam'&&s.answers[id(m,'exam-session','status')]==='paused')return false;if(k==='exam-state'&&(active(s)!==m||s.answers[id(m,'exam-session','status')]==='paused'||token(s,m)!==generation||!['step','focus'].includes(a)||(a==='step'&&!/^[0-5]$/.test(String(v)))))return false;if(k==='exam-session')return false;// Les réponses officielles appartiennent exclusivement à la génération active.
if(k==='history'||(k==='exam'&&(active(s)!==m||finished(s,m)||token(s,m)!==generation||!questionKnown(m,a))))return false;s.answers[id(m,k,a)]=String(v);return true})},/* Lit les tentatives enregistrées et filtre les entrées invalides. */ history(m){try{const x=JSON.parse(safe().answers[id(m,'history','attempts')]||'[]');return Array.isArray(x)?x.filter(a=>a&&Number.isFinite(a.total)&&a.total>=0&&a.total<=100&&typeof a.at==='string'&&typeof a.passed==='boolean'&&a.scores&&typeof a.scores==='object'):[]}catch{return []}},/* Seule la finalisation officielle peut créer une tentative. */ recordAttempt(){return false},earned:()=>new Set(safe().earned),/* Attribue une récompense sans doublon. */ award(k){if(typeof k!=='string'||k.startsWith('official:'))return false;return change(s=>{if(s.earned.includes(k))return false;s.earned.push(k);return true})}};
}

// Vue de lecture : évite le JSON.parse et la revalidation de tout l'historique à chaque champ.
// Le fournisseur est l'adaptateur runtime, qui a déjà contrôlé l'état à l'hydratation.
export function pilotReader(getState,onError=()=>{}){
 const empty=()=>({schema:1,answers:{},earned:[]}),id=(m,k,a)=>JSON.stringify([m,k,a]);
 const read=()=>getState()||empty();
 function safe(){try{return read()}catch(e){onError(e);return empty()}}
 const get=(m,k,a)=>safe().answers[id(m,k,a)]??'';
 return {get,earned:()=>new Set(safe().earned),examStatus:m=>get(m,'exam-session','status')||'running',examGeneration:m=>get(m,'exam-state','generation')||'0',examFinished:m=>get(m,'exam-state','finished')==='1',activeExam(){try{return read().answers[id('global','exam-session','active')]||''}catch(e){onError(e);return '!corrupt'}},history(m){try{return JSON.parse(get(m,'history','attempts')||'[]')}catch{return []}}};
}
