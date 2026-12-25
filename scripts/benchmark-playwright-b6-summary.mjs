import {readFileSync,mkdirSync,writeFileSync,appendFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {suitesFor,compareRuns} from './benchmark-playwright-b6.mjs';
const targets=['browser','chromium','firefox','webkit'], workers=[2,3,4];
// Ne retenir que les résultats complets du même commit et de la même tentative.
export function aggregate({summaries,commit,runId,runAttempt,order}){
 const errors=[],jobs=[];
 for(const target of targets){
  const matches=summaries.filter(s=>s?.target===target),r=matches[0],expected=suitesFor(target);
  if(matches.length!==1||r.schema!==2||!r.valid||r.environment?.commit!==commit||r.environment?.runId!==runId||r.environment?.runAttempt!==runAttempt||JSON.stringify(r.order)!==JSON.stringify(order)||r.suites?.length!==expected.length){errors.push(target+': provenance ou rapport invalide');continue;}
  const times={2:0,3:0,4:0}; let valid=true;
  for(const [i,s] of expected.entries()){
   const a=r.suites[i],base=a?.runs?.[2];
   if(a?.name!==s.name||a.config!==s.config||JSON.stringify(a.projects)!==JSON.stringify(s.projects)||workers.some(w=>{const x=a?.runs?.[w];return !compareRuns(base,x)||!Number.isFinite(x.wallMs)||x.wallMs<=0||x.failed!==0||x.exitCode!==0||x.reported!==x.listed||x.passed+x.skipped!==x.listed||!Array.isArray(x.slots)||new Set(x.slots).size!==x.slots.length||x.slots.some(i=>!Number.isInteger(i)||i<0||i>=w)||(s.name==='production'?x.slots.length<2:x.slots.length!==w);})){errors.push(target+': suite invalide '+s.name);valid=false;break;}
   for(const w of workers)times[w]+=a.runs[w].wallMs;
  }
  if(valid)jobs.push({target,times,gains:Object.fromEntries([3,4].map(w=>[w,100*(1-times[w]/times[2])]))});
 }
 const valid=errors.length===0&&jobs.length===4;
 return {schema:2,commit,runId,runAttempt,order,valid,errors,jobs,criticalPath:valid?Object.fromEntries(workers.map(w=>[w,Math.max(...jobs.map(j=>j.times[w]))])):null,summaries};
}
export function markdown(r){
 const lines=['# V0.83.B.6 — Synthèse','','Commit : '+r.commit+' | Run : '+r.runId+' | Tentative : '+r.runAttempt,'','| Job | 2 workers | 3 workers | 4 workers | Gain 3 | Gain 4 |','|---|---:|---:|---:|---:|---:|'];
 for(const j of r.jobs)lines.push('| '+j.target+' | '+workers.map(w=>(j.times[w]/1000).toFixed(2)+' s').join(' | ')+' | '+[3,4].map(w=>j.gains[w].toFixed(1)+' %').join(' | ')+' |');
 lines.push('',r.valid?'Comparaison complète. Activation séparée après analyse.':'Synthèse invalide : aucune activation. Re-run all jobs si nécessaire.',...r.errors,'','Durées Playwright uniquement, hors installation et packaging.');return lines.join('\n')+'\n';
}
function main(){
 const [input,output]=process.argv.slice(2),commit=process.env.GITHUB_SHA,runId=process.env.GITHUB_RUN_ID,runAttempt=process.env.GITHUB_RUN_ATTEMPT;
 if(!input||!output||!commit||!runId||!/^\d+$/.test(runAttempt??''))throw Error('Paramètres GitHub manquants');
 const order=Number(runAttempt)%2===0?[4,3,2]:[2,3,4],summaries=[];
 for(const t of targets)try{summaries.push(JSON.parse(readFileSync(resolve(input,'benchmark-v083-b6-'+t+'-raw-'+runAttempt,'summary.json'),'utf8')));}catch(e){console.error(t+': '+e.message);}
 const r=aggregate({summaries,commit,runId,runAttempt,order});mkdirSync(output);const md=markdown(r);writeFileSync(resolve(output,'summary.json'),JSON.stringify(r,null,2));writeFileSync(resolve(output,'summary.md'),md);console.log(md);if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,md);return r.valid?0:1;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){try{process.exitCode=main();}catch(e){console.error(e.message);process.exitCode=1;}}
